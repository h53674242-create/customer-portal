import { NextRequest, NextResponse } from 'next/server';

// Mock trending videos - replace with real trendfinder data
// Structure matches what trendfinder would return
const mockTrendingVideos = [
  {
    id: 'v1',
    tiktok_url: 'https://www.tiktok.com/@robyn.talkfeelgrow/video/7449012345678901234',
    video_url: 'https://v16-webapp-prime.tiktok.com/video/example1.mp4',
    thumbnail_url: 'https://p16-sign-sg.tiktokcdn.com/obj/example1.jpeg',
    creator: {
      username: 'robyn.talkfeelgrow',
      display_name: 'Robyn: Talk, Feel, Grow',
      avatar_url: 'https://p16-sign-sg.tiktokcdn.com/avatar/example1.jpeg',
    },
    stats: {
      likes: 1500000,
      comments: 12400,
      shares: 45000,
      views: 8200000,
    },
    tags: ['UGC Reaction', 'Daily Life', 'Relatable'],
    gender: 'female',
    duration: 5,
    caption: "when he's nonchalant with other people but clingy with me",
    created_at: '2024-01-15T10:30:00Z',
  },
  {
    id: 'v2',
    tiktok_url: 'https://www.tiktok.com/@foodie.creator/video/7449012345678901235',
    video_url: 'https://v16-webapp-prime.tiktok.com/video/example2.mp4',
    thumbnail_url: 'https://picsum.photos/seed/food1/400/700',
    creator: {
      username: 'foodie.creator',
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
    gender: 'male',
    duration: 15,
    caption: 'This 2-ingredient pasta hack will blow your mind 🍝',
    created_at: '2024-01-14T15:20:00Z',
  },
  {
    id: 'v3',
    tiktok_url: 'https://www.tiktok.com/@fitness.girl/video/7449012345678901236',
    video_url: 'https://v16-webapp-prime.tiktok.com/video/example3.mp4',
    thumbnail_url: 'https://picsum.photos/seed/fit1/400/600',
    creator: {
      username: 'fitness.girl',
      display_name: 'Sarah Fitness',
      avatar_url: null,
    },
    stats: {
      likes: 2100000,
      comments: 18900,
      shares: 67000,
      views: 12000000,
    },
    tags: ['Fitness', 'Workout', 'Motivation'],
    gender: 'female',
    duration: 12,
    caption: 'POV: You finally hit your PR after 6 months 💪',
    created_at: '2024-01-14T09:45:00Z',
  },
  {
    id: 'v4',
    tiktok_url: 'https://www.tiktok.com/@comedy.king/video/7449012345678901237',
    video_url: 'https://v16-webapp-prime.tiktok.com/video/example4.mp4',
    thumbnail_url: 'https://picsum.photos/seed/comedy1/400/550',
    creator: {
      username: 'comedy.king',
      display_name: 'Jake Comedy',
      avatar_url: null,
    },
    stats: {
      likes: 3400000,
      comments: 45000,
      shares: 120000,
      views: 18000000,
    },
    tags: ['Comedy', 'Skit', 'Funny'],
    gender: 'male',
    duration: 8,
    caption: 'When your mom finds your secret snack stash 😂',
    created_at: '2024-01-13T18:30:00Z',
  },
  {
    id: 'v5',
    tiktok_url: 'https://www.tiktok.com/@beauty.babe/video/7449012345678901238',
    video_url: 'https://v16-webapp-prime.tiktok.com/video/example5.mp4',
    thumbnail_url: 'https://picsum.photos/seed/beauty1/400/680',
    creator: {
      username: 'beauty.babe',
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
    gender: 'female',
    duration: 20,
    caption: 'Clean girl makeup in under 5 minutes ✨',
    created_at: '2024-01-13T12:00:00Z',
  },
  {
    id: 'v6',
    tiktok_url: 'https://www.tiktok.com/@tech.tips/video/7449012345678901239',
    video_url: 'https://v16-webapp-prime.tiktok.com/video/example6.mp4',
    thumbnail_url: 'https://picsum.photos/seed/tech1/400/500',
    creator: {
      username: 'tech.tips',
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
    gender: 'male',
    duration: 10,
    caption: 'iPhone settings you NEED to change right now',
    created_at: '2024-01-12T20:15:00Z',
  },
  {
    id: 'v7',
    tiktok_url: 'https://www.tiktok.com/@dance.queen/video/7449012345678901240',
    video_url: 'https://v16-webapp-prime.tiktok.com/video/example7.mp4',
    thumbnail_url: 'https://picsum.photos/seed/dance1/400/720',
    creator: {
      username: 'dance.queen',
      display_name: 'Lisa Dance',
      avatar_url: null,
    },
    stats: {
      likes: 4500000,
      comments: 67000,
      shares: 230000,
      views: 25000000,
    },
    tags: ['Dance', 'Trending', 'Challenge'],
    gender: 'female',
    duration: 7,
    caption: 'New dance trend 🔥 tutorial coming soon',
    created_at: '2024-01-12T14:30:00Z',
  },
  {
    id: 'v8',
    tiktok_url: 'https://www.tiktok.com/@pet.lovers/video/7449012345678901241',
    video_url: 'https://v16-webapp-prime.tiktok.com/video/example8.mp4',
    thumbnail_url: 'https://picsum.photos/seed/pet1/400/580',
    creator: {
      username: 'pet.lovers',
      display_name: 'Cute Pets Daily',
      avatar_url: null,
    },
    stats: {
      likes: 2800000,
      comments: 34000,
      shares: 89000,
      views: 15000000,
    },
    tags: ['Pets', 'Dogs', 'Cute'],
    gender: null,
    duration: 6,
    caption: 'My golden retriever meeting his baby brother for the first time 🥹',
    created_at: '2024-01-11T16:45:00Z',
  },
];

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') || '20');
  const offset = parseInt(searchParams.get('offset') || '0');
  const category = searchParams.get('category');

  let videos = [...mockTrendingVideos];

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
  });
}
