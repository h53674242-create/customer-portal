import { NextRequest, NextResponse } from 'next/server';
import {
  ScrapeCreatorsClient,
  ScrapeCreatorsError,
  extractHashtags,
  getThumbnailUrl,
  getAvatarUrl,
} from '@/lib/scrapecreators';

// Simple in-memory rate limiter for unauthenticated access
// Limits requests per IP address
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 10; // 10 requests per minute per IP

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record || now > record.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }

  if (record.count >= RATE_LIMIT_MAX_REQUESTS) {
    return true;
  }

  record.count++;
  return false;
}

// Clean up old entries periodically (simple garbage collection)
setInterval(() => {
  const now = Date.now();
  Array.from(rateLimitMap.entries()).forEach(([ip, record]) => {
    if (now > record.resetTime) {
      rateLimitMap.delete(ip);
    }
  });
}, 60 * 1000); // Clean up every minute

/**
 * TikTok URL validation regex
 * Supports:
 * - https://www.tiktok.com/@username/video/1234567890
 * - https://tiktok.com/@username/video/1234567890
 * - https://vm.tiktok.com/ABC123/
 * - https://vt.tiktok.com/ABC123/
 */
const TIKTOK_URL_REGEX = /^https?:\/\/(www\.)?(tiktok\.com\/@[\w.-]+\/video\/\d+|vm\.tiktok\.com\/\w+|vt\.tiktok\.com\/\w+)/i;

function isTikTokUrl(url: string): boolean {
  return TIKTOK_URL_REGEX.test(url);
}

interface DownloadResponse {
  success: true;
  video_url: string | null;
  download_url: string | null;
  thumbnail_url: string;
  metadata: {
    id: string;
    caption: string;
    duration: number;
    creator: {
      username: string;
      display_name: string;
      avatar_url: string | null;
    };
    stats: {
      views: number;
      likes: number;
      comments: number;
      shares: number;
    };
    hashtags: string[];
    posted_at: string;
  };
}

interface ErrorResponse {
  success: false;
  error: string;
}

/**
 * POST /api/download
 *
 * Fetch TikTok video details including download URLs
 *
 * Request body:
 * {
 *   "url": "https://www.tiktok.com/@user/video/1234567890"
 * }
 *
 * Response:
 * {
 *   "success": true,
 *   "video_url": "https://...",       // play_addr URL
 *   "download_url": "https://...",    // download_addr URL (watermark-free)
 *   "thumbnail_url": "https://...",   // cover URL
 *   "metadata": { ... }
 * }
 */
export async function POST(request: NextRequest): Promise<NextResponse<DownloadResponse | ErrorResponse>> {
  try {
    // Get client IP for rate limiting
    const forwarded = request.headers.get('x-forwarded-for');
    const ip = forwarded ? forwarded.split(',')[0].trim() : 'unknown';

    // Check rate limit
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { success: false, error: 'Rate limit exceeded. Please wait a moment and try again.' },
        { status: 429 }
      );
    }

    // Parse request body
    let body: { url?: string };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid JSON body' },
        { status: 400 }
      );
    }

    const { url } = body;

    // Validate URL is provided
    if (!url || typeof url !== 'string') {
      return NextResponse.json(
        { success: false, error: 'URL is required' },
        { status: 400 }
      );
    }

    // Validate URL is a TikTok URL
    if (!isTikTokUrl(url)) {
      return NextResponse.json(
        { success: false, error: 'Invalid TikTok URL. Please provide a valid TikTok video URL.' },
        { status: 400 }
      );
    }

    // Check API key configuration
    const apiKey = process.env.SCRAPECREATORS_API_KEY;
    if (!apiKey) {
      console.error('SCRAPECREATORS_API_KEY not configured');
      return NextResponse.json(
        { success: false, error: 'Service not configured. Please contact support.' },
        { status: 500 }
      );
    }

    // Create ScrapeCreators client and fetch video details
    const scraper = new ScrapeCreatorsClient(apiKey);
    const details = await scraper.getVideoDetails(url);

    // Validate response
    if (!details.success || !details.aweme_detail) {
      return NextResponse.json(
        { success: false, error: 'Failed to fetch video details. The video may be unavailable or private.' },
        { status: 404 }
      );
    }

    const video = details.aweme_detail;

    // Extract URLs
    const videoUrl = video.video?.play_addr?.url_list?.[0] || null;
    const downloadUrl = video.video?.download_addr?.url_list?.[0] || null;
    const thumbnailUrl = getThumbnailUrl(video);

    // Extract hashtags
    const hashtags = extractHashtags(video);

    // Build response
    const response: DownloadResponse = {
      success: true,
      video_url: videoUrl,
      download_url: downloadUrl,
      thumbnail_url: thumbnailUrl,
      metadata: {
        id: video.aweme_id,
        caption: video.desc || '',
        duration: Math.round((video.duration || video.video?.duration || 0) / 1000), // Convert ms to seconds
        creator: {
          username: video.author.unique_id,
          display_name: video.author.nickname,
          avatar_url: getAvatarUrl(video),
        },
        stats: {
          views: video.statistics?.play_count || 0,
          likes: video.statistics?.digg_count || 0,
          comments: video.statistics?.comment_count || 0,
          shares: video.statistics?.share_count || 0,
        },
        hashtags,
        posted_at: new Date(video.create_time * 1000).toISOString(),
      },
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('Download API error:', error);

    // Handle ScrapeCreators specific errors
    if (error instanceof ScrapeCreatorsError) {
      if (error.statusCode === 401) {
        return NextResponse.json(
          { success: false, error: 'API authentication failed. Please contact support.' },
          { status: 500 }
        );
      }
      if (error.statusCode === 402) {
        return NextResponse.json(
          { success: false, error: 'Service temporarily unavailable. Please try again later.' },
          { status: 503 }
        );
      }
      if (error.statusCode === 404) {
        return NextResponse.json(
          { success: false, error: 'Video not found. The video may have been deleted or is unavailable.' },
          { status: 404 }
        );
      }
      if (error.statusCode === 429) {
        return NextResponse.json(
          { success: false, error: 'Too many requests. Please try again later.' },
          { status: 429 }
        );
      }
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to fetch video details' },
        { status: error.statusCode }
      );
    }

    // Generic error handling
    return NextResponse.json(
      { success: false, error: 'An unexpected error occurred. Please try again.' },
      { status: 500 }
    );
  }
}
