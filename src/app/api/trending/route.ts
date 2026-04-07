import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Fallback videos for when Supabase table doesn't exist yet
// Using publicly hosted sample videos that will actually play
const fallbackVideos = [
  {
    id: 'sample-1',
    tiktok_url: 'https://www.tiktok.com/@charlidamelio/video/7327594957289274666',
    video_url: 'https://assets.mixkit.co/videos/preview/mixkit-young-woman-vlogger-filming-her-daily-video-blog-43388-large.mp4',
    thumbnail_url: 'https://images.pexels.com/photos/3622614/pexels-photo-3622614.jpeg?auto=compress&cs=tinysrgb&w=400&h=700&dpr=1',
    creator: {
      username: 'lifestyle.creator',
      display_name: 'Lifestyle Vlogger',
      avatar_url: null,
    },
    stats: {
      likes: 2400000,
      comments: 18500,
      shares: 67000,
      views: 12000000,
    },
    tags: ['Vlog', 'Daily Life', 'Lifestyle'],
    gender: 'female' as const,
    duration: 12,
    caption: 'Day in my life vlog',
    created_at: '2024-01-15T10:30:00Z',
  },
  {
    id: 'sample-2',
    tiktok_url: 'https://www.tiktok.com/@foodtok/video/7330000000000000001',
    video_url: 'https://assets.mixkit.co/videos/preview/mixkit-hands-preparing-a-hamburger-43365-large.mp4',
    thumbnail_url: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=400&h=700&dpr=1',
    creator: {
      username: 'chef.mike',
      display_name: 'Chef Mike',
      avatar_url: null,
    },
    stats: {
      likes: 892000,
      comments: 5600,
      shares: 23000,
      views: 4100000,
    },
    tags: ['Food', 'Recipe', 'Cooking'],
    gender: 'male' as const,
    duration: 15,
    caption: 'This burger recipe will change your life',
    created_at: '2024-01-14T15:20:00Z',
  },
  {
    id: 'sample-3',
    tiktok_url: 'https://www.tiktok.com/@fitness.queen/video/7330000000000000002',
    video_url: 'https://assets.mixkit.co/videos/preview/mixkit-woman-doing-yoga-at-home-4965-large.mp4',
    thumbnail_url: 'https://images.pexels.com/photos/4056535/pexels-photo-4056535.jpeg?auto=compress&cs=tinysrgb&w=400&h=700&dpr=1',
    creator: {
      username: 'fitness.queen',
      display_name: 'Yoga with Sarah',
      avatar_url: null,
    },
    stats: {
      likes: 3100000,
      comments: 22000,
      shares: 89000,
      views: 15000000,
    },
    tags: ['Fitness', 'Yoga', 'Wellness'],
    gender: 'female' as const,
    duration: 18,
    caption: 'Morning yoga routine for beginners',
    created_at: '2024-01-14T09:45:00Z',
  },
  {
    id: 'sample-4',
    tiktok_url: 'https://www.tiktok.com/@comedy.central/video/7330000000000000003',
    video_url: 'https://assets.mixkit.co/videos/preview/mixkit-comedian-telling-a-joke-on-stage-514-large.mp4',
    thumbnail_url: 'https://images.pexels.com/photos/7991579/pexels-photo-7991579.jpeg?auto=compress&cs=tinysrgb&w=400&h=700&dpr=1',
    creator: {
      username: 'comedy.king',
      display_name: 'Jake Comedy',
      avatar_url: null,
    },
    stats: {
      likes: 4500000,
      comments: 67000,
      shares: 145000,
      views: 22000000,
    },
    tags: ['Comedy', 'Standup', 'Funny'],
    gender: 'male' as const,
    duration: 25,
    caption: 'This joke always gets them',
    created_at: '2024-01-13T18:30:00Z',
  },
  {
    id: 'sample-5',
    tiktok_url: 'https://www.tiktok.com/@beauty.guru/video/7330000000000000004',
    video_url: 'https://assets.mixkit.co/videos/preview/mixkit-woman-applying-makeup-in-a-mirror-41413-large.mp4',
    thumbnail_url: 'https://images.pexels.com/photos/2113855/pexels-photo-2113855.jpeg?auto=compress&cs=tinysrgb&w=400&h=700&dpr=1',
    creator: {
      username: 'beauty.maya',
      display_name: 'Makeup by Maya',
      avatar_url: null,
    },
    stats: {
      likes: 1800000,
      comments: 22000,
      shares: 54000,
      views: 9500000,
    },
    tags: ['Beauty', 'Makeup', 'Tutorial'],
    gender: 'female' as const,
    duration: 20,
    caption: 'Quick everyday makeup tutorial',
    created_at: '2024-01-13T12:00:00Z',
  },
  {
    id: 'sample-6',
    tiktok_url: 'https://www.tiktok.com/@tech.reviews/video/7330000000000000005',
    video_url: 'https://assets.mixkit.co/videos/preview/mixkit-hands-holding-a-phone-with-social-media-on-screen-42884-large.mp4',
    thumbnail_url: 'https://images.pexels.com/photos/699122/pexels-photo-699122.jpeg?auto=compress&cs=tinysrgb&w=400&h=700&dpr=1',
    creator: {
      username: 'tech.tom',
      display_name: 'Tech Tom',
      avatar_url: null,
    },
    stats: {
      likes: 567000,
      comments: 8900,
      shares: 34000,
      views: 3200000,
    },
    tags: ['Tech', 'iPhone', 'Tips'],
    gender: 'male' as const,
    duration: 10,
    caption: 'Hidden iPhone features you need to know',
    created_at: '2024-01-12T20:15:00Z',
  },
  {
    id: 'sample-7',
    tiktok_url: 'https://www.tiktok.com/@dance.vibes/video/7330000000000000006',
    video_url: 'https://assets.mixkit.co/videos/preview/mixkit-a-woman-dancing-happily-in-a-field-4702-large.mp4',
    thumbnail_url: 'https://images.pexels.com/photos/2188012/pexels-photo-2188012.jpeg?auto=compress&cs=tinysrgb&w=400&h=700&dpr=1',
    creator: {
      username: 'dance.queen',
      display_name: 'Lisa Dance',
      avatar_url: null,
    },
    stats: {
      likes: 5600000,
      comments: 89000,
      shares: 234000,
      views: 28000000,
    },
    tags: ['Dance', 'Trending', 'Music'],
    gender: 'female' as const,
    duration: 8,
    caption: 'New dance challenge - can you do it?',
    created_at: '2024-01-12T14:30:00Z',
  },
  {
    id: 'sample-8',
    tiktok_url: 'https://www.tiktok.com/@pet.lovers/video/7330000000000000007',
    video_url: 'https://assets.mixkit.co/videos/preview/mixkit-dog-playing-with-a-chew-toy-4775-large.mp4',
    thumbnail_url: 'https://images.pexels.com/photos/1805164/pexels-photo-1805164.jpeg?auto=compress&cs=tinysrgb&w=400&h=700&dpr=1',
    creator: {
      username: 'pet.lovers',
      display_name: 'Cute Pets Daily',
      avatar_url: null,
    },
    stats: {
      likes: 3200000,
      comments: 45000,
      shares: 98000,
      views: 16000000,
    },
    tags: ['Pets', 'Dogs', 'Cute'],
    gender: null,
    duration: 6,
    caption: 'My golden retriever being the best boy',
    created_at: '2024-01-11T16:45:00Z',
  },
];

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') || '20');
  const offset = parseInt(searchParams.get('offset') || '0');
  const category = searchParams.get('category');

  // Try to read from Supabase first
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && supabaseServiceKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseServiceKey);

      let query = supabase
        .from('trending_videos')
        .select('*')
        .order('views', { ascending: false })
        .range(offset, offset + limit - 1);

      if (category && category !== 'all') {
        query = query.contains('tags', [category]);
      }

      const { data, error, count } = await query;

      if (!error && data && data.length > 0) {
        // Transform Supabase data to match expected format
        const videos = data.map(row => ({
          id: row.id,
          tiktok_url: row.tiktok_url,
          video_url: row.video_url,
          thumbnail_url: row.thumbnail_url,
          creator: {
            username: row.creator_username,
            display_name: row.creator_display_name,
            avatar_url: row.creator_avatar_url,
          },
          stats: {
            likes: row.likes,
            comments: row.comments,
            shares: row.shares,
            views: row.views,
          },
          tags: row.tags || [],
          gender: row.gender,
          duration: row.duration,
          caption: row.caption,
          created_at: row.posted_at || row.created_at,
        }));

        return NextResponse.json({
          videos,
          total: count || videos.length,
          hasMore: offset + limit < (count || videos.length),
          source: 'supabase',
        });
      }
    } catch (err) {
      console.error('Supabase query failed, using fallback:', err);
    }
  }

  // Use fallback videos
  let videos = [...fallbackVideos];

  // Filter by category if provided
  if (category && category !== 'all') {
    videos = videos.filter(v =>
      v.tags.some(tag => tag.toLowerCase() === category.toLowerCase())
    );
  }

  // Paginate
  const paginatedVideos = videos.slice(offset, offset + limit);

  return NextResponse.json({
    videos: paginatedVideos,
    total: videos.length,
    hasMore: offset + limit < videos.length,
    source: 'fallback',
  });
}
