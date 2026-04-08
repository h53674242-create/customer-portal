import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient, getUserFromRequest } from '@/lib/supabase-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VIDEO_API_URL = process.env.VIDEO_API_URL || 'http://88.198.39.45';
const VIDEO_API_KEY = process.env.VIDEO_API_KEY || '';

/**
 * Authenticated proxy for clone job videos.
 *
 * The upstream endpoint (/api/v1/jobs/<id>/video) requires an X-API-Key
 * header which we obviously can't ship to the browser. This route:
 *  1. Verifies the user owns the job (clone_jobs.user_id match)
 *  2. Streams the video through from upstream with the API key attached
 *  3. Forwards Range headers for scrubbing / seekable playback
 *  4. Preserves content-type, content-length, accept-ranges, etag
 *
 * URL shape: GET /api/videos/:id/download
 *   where :id is the clone_jobs.id (our internal UUID, not the external
 *   Atlas Cloud job id).
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  if (!VIDEO_API_KEY) {
    return NextResponse.json(
      { error: 'Video API not configured' },
      { status: 500 },
    );
  }

  // --- Auth: verify caller owns this job -----------------------------------
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = await createRouteHandlerClient(request);
  const { data: job, error: dbErr } = await supabase
    .from('clone_jobs')
    .select('id, status, metadata, video_url')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (dbErr) {
    console.error('[video-download] db error:', dbErr);
    return NextResponse.json({ error: 'Lookup failed' }, { status: 500 });
  }
  if (!job) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  if (job.status !== 'completed') {
    return NextResponse.json(
      { error: `Job status is ${job.status}, video not ready` },
      { status: 409 },
    );
  }

  const meta = (job.metadata || {}) as Record<string, unknown>;
  const externalJobId =
    typeof meta.external_job_id === 'string' ? (meta.external_job_id as string) : null;
  if (!externalJobId) {
    return NextResponse.json(
      { error: 'Job has no external_job_id' },
      { status: 500 },
    );
  }

  // --- Proxy the stream from upstream --------------------------------------
  const upstreamUrl = `${VIDEO_API_URL}/api/v1/jobs/${externalJobId}/video`;
  const upstreamHeaders: Record<string, string> = {
    'X-API-Key': VIDEO_API_KEY,
  };

  // Forward Range header so <video> scrubbing works (206 responses)
  const range = request.headers.get('range');
  if (range) upstreamHeaders['Range'] = range;

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl, {
      headers: upstreamHeaders,
      // Don't cache — video files can be large and we want fresh auth
      cache: 'no-store',
    });
  } catch (err) {
    console.error('[video-download] upstream fetch failed:', err);
    return NextResponse.json(
      { error: 'Upstream fetch failed' },
      { status: 502 },
    );
  }

  if (!upstream.ok && upstream.status !== 206) {
    const body = await upstream.text().catch(() => '');
    console.error('[video-download] upstream non-2xx:', {
      status: upstream.status,
      body: body.slice(0, 300),
    });
    return NextResponse.json(
      { error: `Upstream returned ${upstream.status}` },
      { status: upstream.status === 404 ? 404 : 502 },
    );
  }

  // --- Build response with forwarded headers --------------------------------
  const headers = new Headers();
  const passthrough = [
    'content-type',
    'content-length',
    'content-range',
    'accept-ranges',
    'etag',
    'last-modified',
  ];
  for (const h of passthrough) {
    const v = upstream.headers.get(h);
    if (v) headers.set(h, v);
  }
  if (!headers.has('content-type')) {
    headers.set('content-type', 'video/mp4');
  }
  if (!headers.has('accept-ranges')) {
    headers.set('accept-ranges', 'bytes');
  }
  // Inline playback by default; use ?download=1 to force attachment
  const { searchParams } = new URL(request.url);
  if (searchParams.get('download') === '1') {
    headers.set(
      'content-disposition',
      `attachment; filename="clone-${externalJobId.slice(0, 8)}.mp4"`,
    );
  } else {
    headers.set('content-disposition', 'inline');
  }
  headers.set('cache-control', 'private, max-age=3600');

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers,
  });
}
