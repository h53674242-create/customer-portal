import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient, getUserFromRequest } from '@/lib/supabase-server';
import {
  ScrapeCreatorsClient,
  transformToCompetitorVideo
} from '@/lib/scrapecreators';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: competitorId } = await params;
  const supabase = await createRouteHandlerClient(request);

  // Verify user owns this competitor account
  const { data: competitor, error: competitorError } = await supabase
    .from('competitor_accounts')
    .select('*')
    .eq('id', competitorId)
    .eq('user_id', user.id)
    .single();

  if (competitorError || !competitor) {
    return NextResponse.json({ error: 'Competitor not found' }, { status: 404 });
  }

  const scraper = new ScrapeCreatorsClient(process.env.SCRAPECREATORS_API_KEY!);

  try {
    // Fetch videos from competitor's profile
    const response = await scraper.getProfileVideos(competitor.tiktok_handle, {
      limit: 20,
      sortBy: 'latest'
    });

    if (!response.success || !response.aweme_list) {
      return NextResponse.json({
        error: 'No videos found for this account'
      }, { status: 404 });
    }

    // Transform videos
    const videos = response.aweme_list.map(item =>
      transformToCompetitorVideo(item, competitor.id)
    );

    // Upsert videos
    const { data: upsertedVideos, error: upsertError } = await supabase
      .from('competitor_videos')
      .upsert(videos, {
        onConflict: 'external_id',
        ignoreDuplicates: false
      })
      .select('id');

    if (upsertError) {
      throw upsertError;
    }

    // Update competitor's last_synced_at and video_count
    await supabase
      .from('competitor_accounts')
      .update({
        last_synced_at: new Date().toISOString(),
        video_count: response.aweme_list.length
      })
      .eq('id', competitor.id);

    // Mark top performers (engagement > 5%)
    await supabase
      .from('competitor_videos')
      .update({ is_top_performer: true })
      .eq('competitor_id', competitor.id)
      .gt('engagement_rate', 5);

    // Log sync
    await supabase.from('sync_logs').insert({
      sync_type: 'competitor',
      competitor_id: competitor.id,
      videos_synced: upsertedVideos?.length || 0,
      api_credits_used: 1,
      status: 'success',
      metadata: { handle: competitor.tiktok_handle, manual: true }
    });

    return NextResponse.json({
      success: true,
      synced: upsertedVideos?.length || 0,
      total_videos: response.aweme_list.length,
      last_synced_at: new Date().toISOString()
    });

  } catch (error) {
    console.error('Sync competitor error:', error);

    // Log failed sync
    await supabase.from('sync_logs').insert({
      sync_type: 'competitor',
      competitor_id: competitor.id,
      videos_synced: 0,
      api_credits_used: 1,
      status: 'failed',
      error_message: error instanceof Error ? error.message : 'Unknown error',
      metadata: { handle: competitor.tiktok_handle, manual: true }
    });

    return NextResponse.json(
      { error: 'Failed to sync competitor videos' },
      { status: 500 }
    );
  }
}
