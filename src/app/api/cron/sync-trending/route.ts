import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { ScrapeCreatorsClient, transformToTrendingVideoRow } from '@/lib/scrapecreators';

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  // 1. Verify cron authorization
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 2. Initialize clients
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const scraper = new ScrapeCreatorsClient(process.env.SCRAPECREATORS_API_KEY!);

  try {
    // 3. Fetch trending videos from ScrapeCreators
    const response = await scraper.getTrendingFeed({ limit: 50 });

    if (!response.success || !response.aweme_list) {
      throw new Error('Failed to fetch trending feed');
    }

    // 4. Transform videos for database
    const videos = response.aweme_list.map(item => transformToTrendingVideoRow(item));

    // 5. Insert videos (filter out existing ones first)
    const externalIds = videos.map(v => v.external_id);

    // Check which videos already exist
    const { data: existing } = await supabase
      .from('trending_videos')
      .select('external_id')
      .in('external_id', externalIds);

    const existingIds = new Set(existing?.map(e => e.external_id) || []);
    const newVideos = videos.filter(v => !existingIds.has(v.external_id));

    let insertedCount = 0;

    if (newVideos.length > 0) {
      const { data, error } = await supabase
        .from('trending_videos')
        .insert(newVideos)
        .select('id');

      if (error) {
        throw error;
      }
      insertedCount = data?.length || 0;
    }

    const duration = Date.now() - startTime;

    // 6. Log the sync operation
    await supabase.from('sync_logs').insert({
      sync_type: 'trending',
      videos_synced: insertedCount,
      api_credits_used: 1,
      status: 'success',
      duration_ms: duration,
      metadata: {
        credits_remaining: scraper.getCreditsRemaining(),
        total_fetched: videos.length,
        skipped_existing: existingIds.size
      }
    });

    return NextResponse.json({
      success: true,
      synced: insertedCount,
      total_fetched: videos.length,
      skipped_existing: existingIds.size,
      duration_ms: duration,
      credits_remaining: scraper.getCreditsRemaining()
    });

  } catch (error) {
    const duration = Date.now() - startTime;

    // Log failure
    await supabase.from('sync_logs').insert({
      sync_type: 'trending',
      videos_synced: 0,
      api_credits_used: 1,
      status: 'failed',
      error_message: error instanceof Error ? error.message : 'Unknown error',
      duration_ms: duration
    });

    console.error('Trending sync failed:', error);

    return NextResponse.json(
      { error: 'Sync failed', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

// Also allow GET for manual testing (with auth)
export async function GET(request: NextRequest) {
  return POST(request);
}
