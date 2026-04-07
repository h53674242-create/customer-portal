import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { memoryCache, cacheKeys, cacheTTL } from '@/lib/cache/memory-cache';

const VALID_NICHES = ['fitness', 'food', 'comedy', 'beauty', 'tech', 'dance', 'pets', 'lifestyle'];

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ niche: string }> }
) {
  const { niche: nicheParam } = await params;
  const niche = nicheParam.toLowerCase();

  if (!VALID_NICHES.includes(niche)) {
    return NextResponse.json(
      { error: 'Invalid niche', valid_niches: VALID_NICHES },
      { status: 400 }
    );
  }

  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') || '20');
  const offset = parseInt(searchParams.get('offset') || '0');
  const page = Math.floor(offset / limit) + 1;

  // Check cache
  const cacheKey = cacheKeys.nicheContent(niche, page);
  const cached = memoryCache.get<any>(cacheKey);

  if (cached) {
    return NextResponse.json({
      ...cached,
      source: 'cache'
    }, {
      headers: { 'X-Cache': 'HIT' }
    });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data, error, count } = await supabase
    .from('niche_content')
    .select('*', { count: 'exact' })
    .eq('niche', niche)
    .order('engagement_rate', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    return NextResponse.json({ error: 'Failed to fetch content' }, { status: 500 });
  }

  // Transform to frontend format
  const videos = (data || []).map(row => ({
    id: row.id,
    tiktok_url: row.tiktok_url,
    thumbnail_url: row.thumbnail_url,
    creator: {
      username: row.creator_username,
      display_name: row.creator_display_name
    },
    stats: {
      likes: row.likes,
      comments: row.comments,
      shares: row.shares,
      views: row.views
    },
    engagement_rate: row.engagement_rate,
    caption: row.caption,
    hashtags: row.hashtags,
    posted_at: row.posted_at
  }));

  const response = {
    niche,
    videos,
    total: count || 0,
    hasMore: offset + limit < (count || 0),
    source: 'database'
  };

  // Cache response
  memoryCache.set(cacheKey, response, cacheTTL.NICHE);

  return NextResponse.json(response, {
    headers: {
      'X-Cache': 'MISS',
      'Cache-Control': 'public, max-age=600'
    }
  });
}
