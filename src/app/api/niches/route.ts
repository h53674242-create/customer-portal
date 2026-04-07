import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const ALL_NICHES = ['fitness', 'food', 'comedy', 'beauty', 'tech', 'dance', 'pets', 'lifestyle'];

export async function GET(request: NextRequest) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const nicheStats = await Promise.all(
    ALL_NICHES.map(async (niche) => {
      const { count } = await supabase
        .from('niche_content')
        .select('*', { count: 'exact', head: true })
        .eq('niche', niche);

      const { data: topVideo } = await supabase
        .from('niche_content')
        .select('thumbnail_url, views, engagement_rate')
        .eq('niche', niche)
        .order('engagement_rate', { ascending: false })
        .limit(1)
        .single();

      return {
        niche,
        video_count: count || 0,
        top_video: topVideo || null
      };
    })
  );

  return NextResponse.json({ niches: nicheStats });
}
