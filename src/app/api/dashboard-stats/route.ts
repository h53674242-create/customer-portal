import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function GET(request: NextRequest) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  try {
    // Fetch all stats in parallel
    const [
      trendingResult,
      nicheResult,
      competitorsResult,
      topPerformersResult
    ] = await Promise.all([
      // Count trending videos
      supabase
        .from('trending_videos')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true),

      // Count niche content
      supabase
        .from('niche_content')
        .select('*', { count: 'exact', head: true }),

      // Count competitor accounts
      supabase
        .from('competitor_accounts')
        .select('*', { count: 'exact', head: true }),

      // Count top performers (videos with engagement > 5%)
      supabase
        .from('competitor_videos')
        .select('*', { count: 'exact', head: true })
        .gt('engagement_rate', 5)
    ]);

    return NextResponse.json({
      trending_videos: trendingResult.count || 0,
      niche_content: nicheResult.count || 0,
      competitors_tracked: competitorsResult.count || 0,
      top_performers: topPerformersResult.count || 0
    });
  } catch (error) {
    console.error('Dashboard stats API error:', error);
    return NextResponse.json(
      {
        trending_videos: 0,
        niche_content: 0,
        competitors_tracked: 0,
        top_performers: 0,
        error: 'Failed to fetch stats'
      },
      { status: 500 }
    );
  }
}
