import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, getUser } from '@/lib/supabase-server';

// OpenClaw API configuration (will be swapped to dedicated API later)
const OPENCLAW_API_URL = process.env.OPENCLAW_API_URL || 'https://api.openclaw.ai/v1';
const OPENCLAW_API_KEY = process.env.OPENCLAW_API_KEY;

// Dedicated Video API (coming soon)
const VIDEO_API_URL = process.env.VIDEO_API_URL;
const VIDEO_API_KEY = process.env.VIDEO_API_KEY;

interface CloneRequest {
  url: string;
  prompt?: string;
  style?: string;
  gender?: string;
}

export async function POST(request: NextRequest) {
  try {
    // Verify user is authenticated
    const user = await getUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Parse form data
    const formData = await request.formData();
    const url = formData.get('url') as string;
    const prompt = formData.get('prompt') as string | null;
    const style = formData.get('style') as string || 'realistic';
    const gender = formData.get('gender') as string || 'female';
    const referenceImage = formData.get('referenceImage') as File | null;

    if (!url) {
      return NextResponse.json(
        { error: 'URL is required' },
        { status: 400 }
      );
    }

    // Validate URL format
    const tiktokRegex = /^https?:\/\/(www\.)?(tiktok\.com|vm\.tiktok\.com)/;
    const instagramRegex = /^https?:\/\/(www\.)?instagram\.com/;
    if (!tiktokRegex.test(url) && !instagramRegex.test(url)) {
      return NextResponse.json(
        { error: 'Invalid URL. Only TikTok and Instagram URLs are supported.' },
        { status: 400 }
      );
    }

    // Log the clone request
    const supabase = await createServerSupabaseClient();

    // Store the clone job in database
    const { data: job, error: dbError } = await supabase
      .from('clone_jobs')
      .insert({
        user_id: user.id,
        source_url: url,
        prompt: prompt,
        style: style,
        gender: gender,
        status: 'processing',
      })
      .select()
      .single();

    if (dbError) {
      console.error('Database error:', dbError);
      // Continue even if DB insert fails - we can retry later
    }

    // Determine which API to use
    const useNewApi = VIDEO_API_URL && VIDEO_API_KEY;

    let result;

    if (useNewApi) {
      // Use the new dedicated Video API
      result = await callVideoApi({
        url,
        prompt: prompt || undefined,
        style,
        gender,
      });
    } else {
      // Fall back to OpenClaw
      result = await callOpenClaw({
        url,
        prompt: prompt || undefined,
        style,
        gender,
      });
    }

    // Update job status
    if (job) {
      await supabase
        .from('clone_jobs')
        .update({
          status: 'completed',
          video_url: result.videoUrl,
          completed_at: new Date().toISOString(),
        })
        .eq('id', job.id);
    }

    return NextResponse.json({
      success: true,
      jobId: job?.id,
      videoUrl: result.videoUrl,
      thumbnailUrl: result.thumbnailUrl,
      duration: result.duration,
    });

  } catch (error) {
    console.error('Clone error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to clone video' },
      { status: 500 }
    );
  }
}

async function callOpenClaw(params: CloneRequest) {
  // TODO: Integrate with actual OpenClaw API
  // For now, simulate a successful response after delay

  // In production, this would be:
  // const response = await fetch(`${OPENCLAW_API_URL}/clone`, {
  //   method: 'POST',
  //   headers: {
  //     'Authorization': `Bearer ${OPENCLAW_API_KEY}`,
  //     'Content-Type': 'application/json',
  //   },
  //   body: JSON.stringify({
  //     url: params.url,
  //     prompt: params.prompt,
  //     options: {
  //       style: params.style,
  //       gender: params.gender,
  //     },
  //   }),
  // });

  // Simulate processing time
  await new Promise(resolve => setTimeout(resolve, 3000));

  // Return mock response
  return {
    videoUrl: `https://storage.growthmaxxing.com/videos/${Date.now()}.mp4`,
    thumbnailUrl: `https://storage.growthmaxxing.com/thumbs/${Date.now()}.jpg`,
    duration: '0:15',
  };
}

async function callVideoApi(params: CloneRequest) {
  // TODO: Implement when dedicated API is ready
  // This will handle high-concurrency video processing

  if (!VIDEO_API_URL || !VIDEO_API_KEY) {
    throw new Error('Video API not configured');
  }

  const response = await fetch(`${VIDEO_API_URL}/clone`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${VIDEO_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      sourceUrl: params.url,
      customization: {
        prompt: params.prompt,
        style: params.style,
        gender: params.gender,
      },
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Video API error');
  }

  return response.json();
}

// GET endpoint to check job status
export async function GET(request: NextRequest) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const jobId = searchParams.get('jobId');

  if (!jobId) {
    return NextResponse.json({ error: 'Job ID required' }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  const { data: job, error } = await supabase
    .from('clone_jobs')
    .select('*')
    .eq('id', jobId)
    .eq('user_id', user.id)
    .single();

  if (error || !job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }

  return NextResponse.json({ job });
}
