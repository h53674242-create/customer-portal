import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient, getUserFromRequest } from '@/lib/supabase-server';
import { ScrapeCreatorsClient } from '@/lib/scrapecreators';

// GET - List user's tracked competitors
export async function GET(request: NextRequest) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = await createRouteHandlerClient(request);

  const { data, error } = await supabase
    .from('competitor_accounts')
    .select(`
      *,
      competitor_videos(count)
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: 'Failed to fetch competitors' }, { status: 500 });
  }

  return NextResponse.json({ competitors: data || [] });
}

// POST - Add new competitor to track
export async function POST(request: NextRequest) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { tiktok_handle, niche, notes } = body;

  if (!tiktok_handle) {
    return NextResponse.json({ error: 'TikTok handle required' }, { status: 400 });
  }

  const handle = tiktok_handle.replace('@', '').trim();

  // Verify account exists and get profile info
  const scraper = new ScrapeCreatorsClient(process.env.SCRAPECREATORS_API_KEY!);

  try {
    const profile = await scraper.getUserProfile(handle);

    if (!profile.success) {
      return NextResponse.json({ error: 'TikTok account not found' }, { status: 404 });
    }

    const { user: userInfo, stats } = profile;

    const supabase = await createRouteHandlerClient(request);

    const { data, error } = await supabase
      .from('competitor_accounts')
      .insert({
        user_id: user.id,
        tiktok_handle: handle,
        display_name: userInfo?.nickname || handle,
        avatar_url: userInfo?.avatar_medium?.url_list?.[0] || null,
        follower_count: stats?.follower_count || 0,
        following_count: stats?.following_count || 0,
        niche,
        notes
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ error: 'Already tracking this account' }, { status: 409 });
      }
      throw error;
    }

    return NextResponse.json({ competitor: data }, { status: 201 });

  } catch (error) {
    console.error('Add competitor error:', error);
    return NextResponse.json(
      { error: 'Failed to add competitor' },
      { status: 500 }
    );
  }
}

// DELETE - Remove tracked competitor
export async function DELETE(request: NextRequest) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ error: 'Competitor ID required' }, { status: 400 });
  }

  const supabase = await createRouteHandlerClient(request);

  const { error } = await supabase
    .from('competitor_accounts')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) {
    return NextResponse.json({ error: 'Failed to delete competitor' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
