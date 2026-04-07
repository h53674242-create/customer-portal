import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient, getUserFromRequest } from '@/lib/supabase-server';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: competitorId } = await params;
  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') || '20');
  const offset = parseInt(searchParams.get('offset') || '0');
  const topOnly = searchParams.get('top_only') === 'true';

  const supabase = await createRouteHandlerClient(request);

  // Verify user owns this competitor account
  const { data: competitor } = await supabase
    .from('competitor_accounts')
    .select('id')
    .eq('id', competitorId)
    .eq('user_id', user.id)
    .single();

  if (!competitor) {
    return NextResponse.json({ error: 'Competitor not found' }, { status: 404 });
  }

  // Fetch videos
  let query = supabase
    .from('competitor_videos')
    .select('*', { count: 'exact' })
    .eq('competitor_id', competitorId)
    .order('engagement_rate', { ascending: false })
    .range(offset, offset + limit - 1);

  if (topOnly) {
    query = query.eq('is_top_performer', true);
  }

  const { data, error, count } = await query;

  if (error) {
    return NextResponse.json({ error: 'Failed to fetch videos' }, { status: 500 });
  }

  return NextResponse.json({
    videos: data || [],
    total: count || 0,
    hasMore: offset + limit < (count || 0)
  });
}
