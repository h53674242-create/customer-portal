import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient, getUserFromRequest } from '@/lib/supabase-server';
import { notifyCloneEvent } from '@/lib/slack-notify';

// Video Clone API configuration
const VIDEO_API_URL = process.env.VIDEO_API_URL || 'http://88.198.39.45';
const VIDEO_API_KEY = process.env.VIDEO_API_KEY || '';

// Timeout configuration (30 seconds)
const TIMEOUT_MS = 30000;

/**
 * Fetch with timeout support using AbortController
 */
async function fetchWithTimeout(url: string, options: RequestInit, timeoutMs = TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Fetch with retry logic and exponential backoff
 * - 3 attempts by default
 * - Exponential backoff: 1s, 2s, 4s (capped at 10s)
 * - Does not retry on timeout (AbortError)
 */
async function fetchWithRetry(url: string, options: RequestInit, maxRetries = 3): Promise<Response> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fetchWithTimeout(url, options);
    } catch (error) {
      lastError = error as Error;

      // Don't retry on abort (timeout) - fail immediately
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error(`Request timeout after ${TIMEOUT_MS}ms`);
      }

      // Log retry attempt
      console.warn(`Fetch attempt ${attempt + 1}/${maxRetries} failed:`, {
        url,
        error: lastError.message,
      });

      // Wait before retrying (exponential backoff)
      if (attempt < maxRetries - 1) {
        const delay = Math.min(1000 * Math.pow(2, attempt), 10000);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError;
}

interface CloneJobRequest {
  video_url: string;
  modify?: string;
  audio?: 'keep' | 'generate' | 'none';
  overlay?: string;
  person_ref?: string;
  duration?: number;
  model?: 'full' | 'fast';
  resolution?: '480p' | '720p';
  ratio?: string;
  webhook_url?: string;
}

// POST - Submit a new clone job
export async function POST(request: NextRequest) {
  try {
    // Check Video API configuration
    if (!VIDEO_API_KEY) {
      console.error('VIDEO_API_KEY not configured');
      return NextResponse.json(
        { error: 'Video API not configured. Please contact support.' },
        { status: 500 }
      );
    }

    // Verify user is authenticated
    const user = await getUserFromRequest(request);
    console.log('Clone API - User check:', user ? `authenticated as ${user.email}` : 'not authenticated');
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized - please log in again' }, { status: 401 });
    }

    // Parse form data
    const formData = await request.formData();
    const url = formData.get('url') as string;
    const prompt = formData.get('prompt') as string | null;
    const overlay = formData.get('overlay') as string | null;
    const model = (formData.get('model') as string) || 'full';
    const resolution = (formData.get('resolution') as string) || '720p';

    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    // Validate URL format (API supports TikTok, Instagram, YouTube, Twitter, Facebook)
    const supportedPlatforms = /^https?:\/\/(www\.)?(tiktok\.com|vm\.tiktok\.com|instagram\.com|youtube\.com|youtu\.be|twitter\.com|x\.com|facebook\.com|fb\.watch)/;
    if (!supportedPlatforms.test(url)) {
      return NextResponse.json(
        { error: 'Invalid URL. Supported: TikTok, Instagram, YouTube, Twitter, Facebook' },
        { status: 400 }
      );
    }

    // Build request for Video Clone API
    const cloneRequest: CloneJobRequest = {
      video_url: url,
      model: model as 'full' | 'fast',
      resolution: resolution as '480p' | '720p',
      audio: 'keep',
    };

    // Add optional modifications
    if (prompt) {
      cloneRequest.modify = prompt;
    }
    if (overlay) {
      cloneRequest.overlay = overlay;
    }

    // Register webhook callback so the Video API pushes terminal state
    // to us instead of us polling. Falls through harmlessly if the URL
    // env var isn't set (API keeps working, client just has to poll).
    //
    // We try several env vars in priority order because Netlify/Vercel
    // handle NEXT_PUBLIC_* differently:
    //  - APP_URL                 → preferred, server-only, always injected
    //  - NEXT_PUBLIC_APP_URL     → legacy, may not be set in all deploy contexts
    //  - URL                     → Netlify auto-populated public deploy URL
    //  - DEPLOY_PRIME_URL        → Netlify auto-populated preview URL
    const appUrl =
      process.env.APP_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      process.env.URL ||
      process.env.DEPLOY_PRIME_URL ||
      '';

    if (appUrl && /^https:\/\//.test(appUrl)) {
      cloneRequest.webhook_url = `${appUrl.replace(/\/+$/, '')}/api/webhooks/video-clone`;
      console.log('[clone] webhook_url registered:', cloneRequest.webhook_url);
    } else {
      console.warn('[clone] no HTTPS app URL in env, webhook will be skipped. Tried:', {
        APP_URL: !!process.env.APP_URL,
        NEXT_PUBLIC_APP_URL: !!process.env.NEXT_PUBLIC_APP_URL,
        URL: !!process.env.URL,
        DEPLOY_PRIME_URL: !!process.env.DEPLOY_PRIME_URL,
      });
    }

    // Submit to Video Clone API with retry logic
    let apiResponse: Response;
    try {
      apiResponse = await fetchWithRetry(`${VIDEO_API_URL}/api/v1/clone`, {
        method: 'POST',
        headers: {
          'X-API-Key': VIDEO_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(cloneRequest),
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Network error';
      console.error('Video API network error:', {
        url: `${VIDEO_API_URL}/api/v1/clone`,
        error: errorMessage,
      });

      // Distinguish between timeout and other network errors
      if (errorMessage.includes('timeout')) {
        return NextResponse.json(
          { error: 'Video API request timed out. Please try again.' },
          { status: 504 }
        );
      }

      return NextResponse.json(
        { error: `Network error: ${errorMessage}` },
        { status: 503 }
      );
    }

    if (!apiResponse.ok) {
      const errorText = await apiResponse.text();
      console.error('Video API error:', {
        status: apiResponse.status,
        statusText: apiResponse.statusText,
        url: `${VIDEO_API_URL}/api/v1/clone`,
        body: errorText
      });

      let errorMessage = 'Failed to submit clone job';
      try {
        const errorData = JSON.parse(errorText);
        errorMessage = errorData.detail || errorData.message || errorMessage;
      } catch {
        if (apiResponse.status === 404) {
          errorMessage = 'Video API endpoint not found. Check API configuration.';
        } else if (apiResponse.status === 429) {
          errorMessage = 'Too many requests. Please wait and try again.';
        } else if (apiResponse.status >= 500) {
          errorMessage = 'Video API server error. Please try again later.';
        }
      }

      return NextResponse.json(
        { error: errorMessage },
        { status: apiResponse.status }
      );
    }

    const apiResult = await apiResponse.json();
    const externalJobId = apiResult.job_id;

    // Store in our database
    const supabase = await createRouteHandlerClient(request);
    const { data: job, error: dbError } = await supabase
      .from('clone_jobs')
      .insert({
        user_id: user.id,
        source_url: url,
        prompt: prompt,
        status: 'processing',
        metadata: {
          external_job_id: externalJobId,
          model,
          resolution,
          overlay,
        },
      })
      .select()
      .single();

    if (dbError) {
      console.error('Database error:', dbError);
      // Continue - job is submitted to API even if DB fails
    }

    // Fire-and-forget Slack notification — clone started
    notifyCloneEvent({
      event: 'started',
      sourceUrl: url,
      externalJobId,
      userEmail: user.email,
      model,
      resolution,
    });

    return NextResponse.json({
      success: true,
      jobId: job?.id || externalJobId,
      externalJobId,
      status: 'processing',
    });

  } catch (error) {
    console.error('Clone error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to clone video' },
      { status: 500 }
    );
  }
}

// GET - Check job status
export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get('jobId');
    const externalJobId = searchParams.get('externalJobId');

    if (!jobId && !externalJobId) {
      return NextResponse.json({ error: 'Job ID required' }, { status: 400 });
    }

    let externalId = externalJobId;

    // If we have our internal job ID, look up the external ID
    if (jobId && !externalJobId) {
      const supabase = await createRouteHandlerClient(request);
      const { data: job } = await supabase
        .from('clone_jobs')
        .select('metadata')
        .eq('id', jobId)
        .eq('user_id', user.id)
        .single();

      if (job?.metadata?.external_job_id) {
        externalId = job.metadata.external_job_id;
      }
    }

    if (!externalId) {
      return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    // Poll Video Clone API for status with timeout
    let statusResponse: Response;
    try {
      statusResponse = await fetchWithTimeout(`${VIDEO_API_URL}/api/v1/jobs/${externalId}`, {
        headers: {
          'X-API-Key': VIDEO_API_KEY,
        },
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Network error';
      console.error('Status polling error:', {
        url: `${VIDEO_API_URL}/api/v1/jobs/${externalId}`,
        error: errorMessage,
      });

      // Distinguish between timeout and other network errors
      if (errorMessage.includes('timeout')) {
        return NextResponse.json(
          { error: 'Status check timed out. Please try again.' },
          { status: 504 }
        );
      }

      return NextResponse.json(
        { error: `Network error: ${errorMessage}` },
        { status: 503 }
      );
    }

    if (!statusResponse.ok) {
      console.error('Status API error:', {
        status: statusResponse.status,
        statusText: statusResponse.statusText,
        jobId: externalId,
      });

      let errorMessage = 'Failed to fetch job status';
      if (statusResponse.status === 404) {
        errorMessage = 'Job not found on video server';
      } else if (statusResponse.status >= 500) {
        errorMessage = 'Video API server error';
      }

      return NextResponse.json(
        { error: errorMessage },
        { status: statusResponse.status }
      );
    }

    const statusData = await statusResponse.json();

    // Map API status to our format
    const response: {
      status: string;
      progress?: number;
      step?: string;
      videoUrl?: string;
      error?: string;
    } = {
      status: statusData.status,
      // Upstream Video Clone API returns `progress_pct` (0-100), not `progress`.
      // Falling back to `progress` for older API versions just in case.
      progress: statusData.progress_pct ?? statusData.progress ?? 0,
      step: statusData.current_step || statusData.step,
    };

    // If completed, include video URL.
    // Return our authenticated proxy URL (not the raw upstream URL which
    // requires X-API-Key and will 401 in the browser). DB stores the proxy
    // URL too so subsequent fetches just work.
    if (statusData.status === 'completed') {
      // We can only build the proxy URL if we have an internal jobId
      // (the /api/videos/:id/download route keys off the internal id).
      if (jobId) {
        response.videoUrl = `/api/videos/${jobId}/download`;
        const supabase = await createRouteHandlerClient(request);
        await supabase
          .from('clone_jobs')
          .update({
            status: 'completed',
            video_url: response.videoUrl,
            completed_at: new Date().toISOString(),
          })
          .eq('id', jobId)
          .eq('user_id', user.id);
      } else {
        // Caller only passed externalJobId (no internal row). Look it up.
        const supabase = await createRouteHandlerClient(request);
        const { data: row } = await supabase
          .from('clone_jobs')
          .select('id')
          .eq('metadata->>external_job_id', externalId)
          .eq('user_id', user.id)
          .maybeSingle();
        if (row?.id) {
          response.videoUrl = `/api/videos/${row.id}/download`;
          await supabase
            .from('clone_jobs')
            .update({
              status: 'completed',
              video_url: response.videoUrl,
              completed_at: new Date().toISOString(),
            })
            .eq('id', row.id)
            .eq('user_id', user.id);
        } else {
          // No internal row found; fall back to raw URL (will require API key)
          response.videoUrl = `${VIDEO_API_URL}/api/v1/jobs/${externalId}/video`;
        }
      }
    }

    // If failed, include error
    if (statusData.status === 'failed') {
      response.error = statusData.error || 'Clone job failed';

      if (jobId) {
        const supabase = await createRouteHandlerClient(request);
        await supabase
          .from('clone_jobs')
          .update({
            status: 'failed',
            metadata: { ...statusData, error: response.error },
          })
          .eq('id', jobId)
          .eq('user_id', user.id);
      }
    }

    return NextResponse.json(response);

  } catch (error) {
    console.error('Status check error:', error);
    return NextResponse.json(
      { error: 'Failed to check job status' },
      { status: 500 }
    );
  }
}
