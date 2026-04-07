import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient, getUserFromRequest } from '@/lib/supabase-server';

// Video Clone API configuration
const VIDEO_API_URL = process.env.VIDEO_API_URL || 'http://88.198.39.45';
const VIDEO_API_KEY = process.env.VIDEO_API_KEY || '';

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

    // Submit to Video Clone API
    const apiResponse = await fetch(`${VIDEO_API_URL}/api/v1/clone`, {
      method: 'POST',
      headers: {
        'X-API-Key': VIDEO_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(cloneRequest),
    });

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

    // Poll Video Clone API for status
    const statusResponse = await fetch(`${VIDEO_API_URL}/api/v1/jobs/${externalId}`, {
      headers: {
        'X-API-Key': VIDEO_API_KEY,
      },
    });

    if (!statusResponse.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch job status' },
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
      progress: statusData.progress || 0,
      step: statusData.current_step || statusData.step,
    };

    // If completed, include video URL
    if (statusData.status === 'completed') {
      response.videoUrl = `${VIDEO_API_URL}/api/v1/jobs/${externalId}/video`;

      // Update our database
      if (jobId) {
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
