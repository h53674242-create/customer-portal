import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
import { notifyCloneEvent } from '@/lib/slack-notify';

// Force Node.js runtime — the crypto.timingSafeEqual path and raw body
// handling below assume Node, not Edge.
export const runtime = 'nodejs';
// Disable static optimization — this is always dynamic.
export const dynamic = 'force-dynamic';

const WEBHOOK_SECRET = process.env.VIDEO_CLONE_WEBHOOK_SECRET || '';
const VIDEO_API_URL = process.env.VIDEO_API_URL || 'http://88.198.39.45';

interface WebhookPayload {
  job_id: string;
  status: 'completed' | 'failed';
  event_id: string;
  sent_at: number;

  // Completed only
  sedeo_mode_used?: string;
  fallback_used?: string | null;
  cache_hit?: boolean;
  generation_time_s?: number;
  total_time_s?: number;
  degraded_features?: string[];
  download_path?: string;

  // Failed only
  error?: string;
  step?: string | null;
  step_number?: number | null;
  cancelled?: boolean;
  worker_crashed?: boolean;
}

/**
 * Service-role Supabase client — the incoming webhook has no user cookie,
 * so we must bypass RLS to update the clone_jobs row. NEVER ship the
 * service role key to the browser; it lives only in server env.
 */
function serviceRoleClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('Supabase service-role env not configured');
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Constant-time HMAC-SHA256 verification of the raw request body.
 *
 * CRITICAL: verify against the raw bytes, not a re-serialized JSON object.
 * JSON.stringify(parsed) will change whitespace / key order and break the
 * signature.
 */
function verifySignature(rawBody: string, headerSig: string): boolean {
  if (!WEBHOOK_SECRET || !headerSig) return false;

  const expected = crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  // Length check prevents timingSafeEqual from throwing on mismatched sizes.
  if (expected.length !== headerSig.length) return false;

  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected, 'utf8'),
      Buffer.from(headerSig, 'utf8'),
    );
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  // --- 1. Read raw body (required for signature verification) -------------
  const rawBody = await request.text();

  // --- 2. Verify signature -------------------------------------------------
  const sig = request.headers.get('x-signature') || '';
  if (!verifySignature(rawBody, sig)) {
    console.warn('[webhook] signature verification failed', {
      hasSecret: !!WEBHOOK_SECRET,
      sigPrefix: sig.slice(0, 8),
    });
    return NextResponse.json({ error: 'invalid signature' }, { status: 401 });
  }

  // --- 3. Parse payload ----------------------------------------------------
  let payload: WebhookPayload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 });
  }

  const eventId = payload.event_id || request.headers.get('x-event-id') || '';
  if (!eventId) {
    return NextResponse.json({ error: 'missing event_id' }, { status: 400 });
  }

  // --- 4. Dedupe on event_id ----------------------------------------------
  const supabase = serviceRoleClient();
  const { error: insertErr } = await supabase
    .from('webhook_events')
    .insert({
      event_id: eventId,
      source: 'video_clone',
      job_id: payload.job_id,
      status: payload.status,
    });

  if (insertErr) {
    // 23505 = unique_violation → we've already processed this event.
    // Return 200 so the worker stops retrying.
    if (insertErr.code === '23505') {
      return NextResponse.json({ ok: true, deduped: true });
    }
    console.error('[webhook] dedupe insert failed:', insertErr);
    // Don't 5xx — that makes the worker retry and flood us. Swallow
    // the dedupe failure and continue processing.
  }

  // --- 5. Update clone_jobs row -------------------------------------------
  // We stored the external job id in metadata.external_job_id at submit time.
  // Supabase JSON match: eq('metadata->>external_job_id', payload.job_id)
  const isCompleted = payload.status === 'completed';
  // We rewrite to the authenticated proxy URL below once we know the
  // internal clone_jobs.id. The raw upstream URL requires X-API-Key and
  // cannot be loaded by a browser.
  let videoUrl: string | null = null;
  void VIDEO_API_URL; // retained import for future direct-fetch features

  const updatePatch: Record<string, unknown> = {
    status: isCompleted ? 'completed' : 'failed',
  };
  if (isCompleted) {
    updatePatch.completed_at = new Date().toISOString();
  }

  // Merge webhook facts into metadata (without clobbering submit-time fields
  // like external_job_id, model, resolution, overlay).
  const { data: existing } = await supabase
    .from('clone_jobs')
    .select('id, metadata')
    .eq('metadata->>external_job_id', payload.job_id)
    .maybeSingle();

  if (!existing) {
    console.warn('[webhook] no clone_jobs row for job_id', payload.job_id);
    // Still 200 — we processed the event; the row was likely deleted.
    return NextResponse.json({ ok: true, matched: false });
  }

  const mergedMetadata = {
    ...(existing.metadata || {}),
    webhook: {
      event_id: eventId,
      sent_at: payload.sent_at,
      received_at: Math.floor(Date.now() / 1000),
      sedeo_mode_used: payload.sedeo_mode_used,
      fallback_used: payload.fallback_used,
      cache_hit: payload.cache_hit,
      generation_time_s: payload.generation_time_s,
      total_time_s: payload.total_time_s,
      degraded_features: payload.degraded_features,
      step: payload.step,
      step_number: payload.step_number,
      cancelled: payload.cancelled,
      worker_crashed: payload.worker_crashed,
      error: payload.error,
    },
  };
  updatePatch.metadata = mergedMetadata;

  // Now that we know the internal id, wire the proxy video URL
  if (isCompleted) {
    videoUrl = `/api/videos/${existing.id}/download`;
    updatePatch.video_url = videoUrl;
  }

  const { error: updateErr } = await supabase
    .from('clone_jobs')
    .update(updatePatch)
    .eq('id', existing.id);

  if (updateErr) {
    console.error('[webhook] clone_jobs update failed:', updateErr);
    // Return 500 so the worker retries — the event wasn't fully handled.
    return NextResponse.json({ error: 'update failed' }, { status: 500 });
  }

  // Look up the user email for the Slack notification. Not fatal if missing.
  let userEmail: string | null = null;
  try {
    const { data: jobRow } = await supabase
      .from('clone_jobs')
      .select('user_id, source_url')
      .eq('id', existing.id)
      .maybeSingle();
    if (jobRow?.user_id) {
      const { data: authUser } = await supabase.auth.admin.getUserById(jobRow.user_id);
      userEmail = authUser?.user?.email || null;
    }
    notifyCloneEvent({
      event: isCompleted ? 'completed' : 'failed',
      sourceUrl: jobRow?.source_url || undefined,
      externalJobId: payload.job_id,
      userEmail,
      videoUrl: videoUrl || undefined,
      totalTimeS: payload.total_time_s,
      error: payload.error,
      step: payload.step,
    });
  } catch (notifyErr) {
    console.warn('[webhook] slack notify failed (non-fatal):', notifyErr);
  }

  return NextResponse.json({
    ok: true,
    job_id: payload.job_id,
    status: payload.status,
    degraded_features: payload.degraded_features || [],
  });
}

// Block all other methods.
export async function GET() {
  return NextResponse.json({ error: 'method not allowed' }, { status: 405 });
}
