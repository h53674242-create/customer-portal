import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  ScrapeCreatorsClient,
  extractHashtags,
  calculateEngagementRate,
  getThumbnailUrl,
  Niche
} from '@/lib/scrapecreators';

// Search queries for each niche
const NICHE_QUERIES: Record<Niche, string[]> = {
  fitness: ['fitness workout', 'gym motivation', 'home workout'],
  food: ['cooking recipe', 'food tutorial', 'easy recipe'],
  comedy: ['funny comedy', 'comedy skit', 'hilarious'],
  beauty: ['makeup tutorial', 'beauty routine', 'skincare'],
  tech: ['tech tips', 'iphone hacks', 'technology review'],
  dance: ['dance trending', 'dance challenge', 'choreography'],
  pets: ['cute pets', 'funny dogs cats', 'pet videos'],
  lifestyle: ['day in my life', 'lifestyle vlog', 'morning routine']
};

const ALL_NICHES: Niche[] = ['fitness', 'food', 'comedy', 'beauty', 'tech', 'dance', 'pets', 'lifestyle'];

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  // Verify cron authorization
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Get optional niche parameter to sync single niche
  const { searchParams } = new URL(request.url);
  const singleNiche = searchParams.get('niche') as Niche | null;
  const nichesToSync = singleNiche ? [singleNiche] : ALL_NICHES;

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const scraper = new ScrapeCreatorsClient(process.env.SCRAPECREATORS_API_KEY!);

  const results: Record<string, { synced: number; error?: string }> = {};
  let totalSynced = 0;
  let totalCredits = 0;

  for (const niche of nichesToSync) {
    try {
      const queries = NICHE_QUERIES[niche];
      const query = queries[Math.floor(Math.random() * queries.length)]; // Rotate queries

      const response = await scraper.searchByKeyword(query, {
        sortBy: 'most-liked',
        limit: 20
      });
      totalCredits++;

      if (!response.success || !response.search_item_list) {
        results[niche] = { synced: 0, error: 'No results' };
        continue;
      }

      // Transform to niche_content format
      const nicheVideos = response.search_item_list.map(item => {
        const aweme = item.aweme_info;
        const hashtags = extractHashtags(aweme);
        const stats = {
          likes: aweme.statistics?.digg_count || 0,
          comments: aweme.statistics?.comment_count || 0,
          shares: aweme.statistics?.share_count || 0,
          views: aweme.statistics?.play_count || 0
        };

        return {
          niche,
          external_id: aweme.aweme_id,
          tiktok_url: `https://www.tiktok.com/@${aweme.author.unique_id}/video/${aweme.aweme_id}`,
          thumbnail_url: getThumbnailUrl(aweme),
          creator_username: aweme.author.unique_id,
          creator_display_name: aweme.author.nickname,
          likes: stats.likes,
          comments: stats.comments,
          shares: stats.shares,
          views: stats.views,
          engagement_rate: calculateEngagementRate(stats),
          caption: aweme.desc || '',
          hashtags,
          posted_at: aweme.create_time ? new Date(aweme.create_time * 1000).toISOString() : null,
          synced_at: new Date().toISOString()
        };
      });

      // Upsert to niche_content
      const { data, error } = await supabase
        .from('niche_content')
        .upsert(nicheVideos, {
          onConflict: 'niche,external_id',
          ignoreDuplicates: false
        })
        .select('id');

      if (error) {
        results[niche] = { synced: 0, error: error.message };
      } else {
        const synced = data?.length || 0;
        results[niche] = { synced };
        totalSynced += synced;
      }

      // Log individual niche sync
      await supabase.from('sync_logs').insert({
        sync_type: 'niche',
        niche,
        videos_synced: results[niche].synced,
        api_credits_used: 1,
        status: results[niche].error ? 'failed' : 'success',
        error_message: results[niche].error || null,
        metadata: { query }
      });

    } catch (error) {
      results[niche] = {
        synced: 0,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  const duration = Date.now() - startTime;

  return NextResponse.json({
    success: true,
    results,
    total_synced: totalSynced,
    total_credits_used: totalCredits,
    duration_ms: duration,
    credits_remaining: scraper.getCreditsRemaining()
  });
}

export async function GET(request: NextRequest) {
  return POST(request);
}
