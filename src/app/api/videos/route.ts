import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient, getUserFromRequest } from '@/lib/supabase-server';

const VIDEO_API_URL = process.env.VIDEO_API_URL || 'http://88.198.39.45';
const VIDEO_API_KEY = process.env.VIDEO_API_KEY || '';
const SYNC_TIMEOUT_MS = 4000;
const SYNC_MAX_JOBS = 10;

interface CloneJobRow {
  id: string;
  status: string;
  video_url: string | null;
  metadata: Record<string, unknown> | null;
}

/**
 * For any job still in a non-terminal state, poll the upstream Video Clone API
 * and update our DB. This keeps History self-healing even when the webhook
 * callback is misconfigured or fails silently.
 */
async function syncProcessingJobs(
  supabase: Awaited<ReturnType<typeof createRouteHandlerClient>>,
  userId: string,
  jobs: CloneJobRow[]
): Promise<CloneJobRow[]> {
  if (!VIDEO_API_KEY) return jobs;

  const stale = jobs
    .filter((j) => j.status !== 'completed' && j.status !== 'failed')
    .filter((j) => {
      const meta = (j.metadata || {}) as Record<string, unknown>;
      return typeof meta.external_job_id === 'string';
    })
    .slice(0, SYNC_MAX_JOBS);

  if (stale.length === 0) return jobs;

  const results = await Promise.allSettled(
    stale.map(async (job) => {
      const meta = (job.metadata || {}) as Record<string, unknown>;
      const externalId = meta.external_job_id as string;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), SYNC_TIMEOUT_MS);
      try {
        const res = await fetch(`${VIDEO_API_URL}/api/v1/jobs/${externalId}`, {
          headers: { 'X-API-Key': VIDEO_API_KEY },
          signal: controller.signal,
        });
        if (!res.ok) return { job, upstream: null };
        const data = await res.json();
        return { job, upstream: data };
      } catch {
        return { job, upstream: null };
      } finally {
        clearTimeout(timeoutId);
      }
    })
  );

  const updated = new Map<string, Partial<CloneJobRow>>();

  for (const r of results) {
    if (r.status !== 'fulfilled' || !r.value.upstream) continue;
    const { job, upstream } = r.value;
    const meta = (job.metadata || {}) as Record<string, unknown>;
    const externalId = meta.external_job_id as string;
    const upstreamStatus = String(upstream.status || '');

    // Merge fresh progress into metadata regardless of terminal state
    const mergedMeta = {
      ...meta,
      upstream_status: upstreamStatus,
      upstream_step: upstream.step ?? null,
      upstream_progress_pct: upstream.progress_pct ?? null,
      upstream_step_number: upstream.step_number ?? null,
      upstream_total_steps: upstream.total_steps ?? null,
      upstream_synced_at: new Date().toISOString(),
    };

    if (upstreamStatus === 'completed') {
      // Store the authenticated proxy URL, not the raw upstream URL
      const videoUrl = `/api/videos/${job.id}/download`;
      await supabase
        .from('clone_jobs')
        .update({
          status: 'completed',
          video_url: videoUrl,
          completed_at: new Date().toISOString(),
          metadata: mergedMeta,
        })
        .eq('id', job.id)
        .eq('user_id', userId);
      updated.set(job.id, { status: 'completed', video_url: videoUrl, metadata: mergedMeta });
    } else if (upstreamStatus === 'failed' || upstreamStatus === 'error') {
      await supabase
        .from('clone_jobs')
        .update({
          status: 'failed',
          metadata: { ...mergedMeta, error: upstream.error || 'Clone job failed' },
        })
        .eq('id', job.id)
        .eq('user_id', userId);
      updated.set(job.id, {
        status: 'failed',
        metadata: { ...mergedMeta, error: upstream.error || 'Clone job failed' },
      });
    } else {
      // Still running/queued — just update metadata so UI can show progress
      await supabase
        .from('clone_jobs')
        .update({ metadata: mergedMeta })
        .eq('id', job.id)
        .eq('user_id', userId);
      updated.set(job.id, { metadata: mergedMeta });
    }
  }

  if (updated.size === 0) return jobs;

  return jobs.map((j) => (updated.has(j.id) ? { ...j, ...updated.get(j.id)! } : j));
}

// GET - List user's videos/clone jobs (with upstream sync for stale rows)
export async function GET(request: NextRequest) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');
  const limit = parseInt(searchParams.get('limit') || '50');
  const offset = parseInt(searchParams.get('offset') || '0');
  const skipSync = searchParams.get('sync') === 'false';

  const supabase = await createRouteHandlerClient(request);

  let query = supabase
    .from('clone_jobs')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (status) {
    query = query.eq('status', status);
  }

  const { data: jobs, error } = await query;

  if (error) {
    console.error('Error fetching videos:', error);
    return NextResponse.json({ error: 'Failed to fetch videos' }, { status: 500 });
  }

  let finalJobs = (jobs || []) as CloneJobRow[];
  if (!skipSync) {
    try {
      finalJobs = await syncProcessingJobs(supabase, user.id, finalJobs);
    } catch (err) {
      console.warn('Upstream sync failed, returning unsynced rows:', err);
    }
  }

  // Rewrite video_url from the raw upstream URL (which requires X-API-Key
  // and 404s the browser) to our authenticated proxy route. Also add
  // download_url for explicit attachment downloads.
  const rewritten = finalJobs.map((j) => {
    if (j.status === 'completed') {
      return {
        ...j,
        video_url: `/api/videos/${j.id}/download`,
        download_url: `/api/videos/${j.id}/download?download=1`,
      };
    }
    return j;
  });

  return NextResponse.json({ videos: rewritten });
}

// DELETE - Delete a video/clone job
export async function DELETE(request: NextRequest) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const jobId = searchParams.get('id');

  if (!jobId) {
    return NextResponse.json({ error: 'Video ID required' }, { status: 400 });
  }

  const supabase = await createRouteHandlerClient(request);

  const { error } = await supabase
    .from('clone_jobs')
    .delete()
    .eq('id', jobId)
    .eq('user_id', user.id);

  if (error) {
    console.error('Error deleting video:', error);
    return NextResponse.json({ error: 'Failed to delete video' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
