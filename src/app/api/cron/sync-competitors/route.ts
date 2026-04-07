import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  ScrapeCreatorsClient,
  transformToCompetitorVideo
} from '@/lib/scrapecreators';

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  // Verify cron authorization
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const scraper = new ScrapeCreatorsClient(process.env.SCRAPECREATORS_API_KEY!);

  try {
    // Get all active competitor accounts
    const { data: competitors, error: fetchError } = await supabase
      .from('competitor_accounts')
      .select('*')
      .eq('is_active', true);

    if (fetchError) {
      throw fetchError;
    }

    if (!competitors || competitors.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No active competitors to sync',
        synced: 0
      });
    }

    const results: Array<{
      competitor_id: string;
      handle: string;
      synced: number;
      error?: string;
    }> = [];

    let totalSynced = 0;
    let totalCredits = 0;

    for (const competitor of competitors) {
      try {
        // Fetch videos from competitor's profile
        const response = await scraper.getProfileVideos(competitor.tiktok_handle, {
          limit: 20,
          sortBy: 'latest'
        });
        totalCredits++;

        if (!response.success || !response.aweme_list) {
          results.push({
            competitor_id: competitor.id,
            handle: competitor.tiktok_handle,
            synced: 0,
            error: 'No videos found'
          });
          continue;
        }

        // Transform videos
        const videos = response.aweme_list.map(item =>
          transformToCompetitorVideo(item, competitor.id)
        );

        // Upsert videos
        const { data, error } = await supabase
          .from('competitor_videos')
          .upsert(videos, {
            onConflict: 'external_id',
            ignoreDuplicates: false
          })
          .select('id');

        if (error) {
          results.push({
            competitor_id: competitor.id,
            handle: competitor.tiktok_handle,
            synced: 0,
            error: error.message
          });
        } else {
          const synced = data?.length || 0;
          results.push({
            competitor_id: competitor.id,
            handle: competitor.tiktok_handle,
            synced
          });
          totalSynced += synced;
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

        // Log sync for this competitor
        await supabase.from('sync_logs').insert({
          sync_type: 'competitor',
          competitor_id: competitor.id,
          videos_synced: results[results.length - 1].synced,
          api_credits_used: 1,
          status: results[results.length - 1].error ? 'failed' : 'success',
          error_message: results[results.length - 1].error || null,
          metadata: { handle: competitor.tiktok_handle }
        });

      } catch (error) {
        results.push({
          competitor_id: competitor.id,
          handle: competitor.tiktok_handle,
          synced: 0,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    const duration = Date.now() - startTime;

    return NextResponse.json({
      success: true,
      competitors_processed: competitors.length,
      results,
      total_synced: totalSynced,
      total_credits_used: totalCredits,
      duration_ms: duration,
      credits_remaining: scraper.getCreditsRemaining()
    });

  } catch (error) {
    const duration = Date.now() - startTime;

    await supabase.from('sync_logs').insert({
      sync_type: 'competitor',
      videos_synced: 0,
      status: 'failed',
      error_message: error instanceof Error ? error.message : 'Unknown error',
      duration_ms: duration
    });

    return NextResponse.json(
      { error: 'Sync failed', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return POST(request);
}
