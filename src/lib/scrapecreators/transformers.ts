import type {
  SCAwemeItem,
  TrendingVideo,
  TrendingVideoRow,
  CompetitorVideo,
  Niche
} from './types';

// Niche detection keywords
const NICHE_KEYWORDS: Record<Niche, string[]> = {
  fitness: ['fitness', 'workout', 'gym', 'exercise', 'health', 'gains', 'fit', 'training', 'muscle', 'cardio', 'yoga', 'pilates'],
  food: ['food', 'recipe', 'cooking', 'cook', 'chef', 'foodie', 'meal', 'delicious', 'yummy', 'eat', 'dinner', 'lunch', 'breakfast', 'baking'],
  comedy: ['comedy', 'funny', 'humor', 'joke', 'laugh', 'standup', 'skit', 'hilarious', 'meme', 'prank'],
  beauty: ['beauty', 'makeup', 'skincare', 'cosmetics', 'tutorial', 'glam', 'hair', 'nails', 'grwm', 'routine'],
  tech: ['tech', 'technology', 'iphone', 'gadget', 'tips', 'hack', 'tutorial', 'android', 'apple', 'computer', 'gaming'],
  dance: ['dance', 'dancing', 'choreography', 'trending', 'challenge', 'moves', 'dancer', 'hiphop', 'viral'],
  pets: ['pet', 'dog', 'cat', 'puppy', 'kitten', 'animal', 'cute', 'animals', 'doggo', 'catto', 'birds'],
  lifestyle: ['lifestyle', 'vlog', 'dayinmylife', 'grwm', 'routine', 'life', 'daily', 'aesthetic', 'motivation', 'productive']
};

// Detect niche from hashtags and description
export function detectNiche(hashtags: string[], description: string): Niche | null {
  const content = [...hashtags, description].join(' ').toLowerCase();

  let bestMatch: { niche: Niche; score: number } | null = null;

  for (const [niche, keywords] of Object.entries(NICHE_KEYWORDS) as [Niche, string[]][]) {
    const score = keywords.reduce((acc, keyword) => {
      return acc + (content.includes(keyword.toLowerCase()) ? 1 : 0);
    }, 0);

    if (score > 0 && (!bestMatch || score > bestMatch.score)) {
      bestMatch = { niche, score };
    }
  }

  return bestMatch?.niche || null;
}

// Calculate engagement rate
export function calculateEngagementRate(stats: { likes: number; comments: number; shares: number; views: number }): number {
  if (stats.views === 0) return 0;
  return Number((((stats.likes + stats.comments + stats.shares) / stats.views) * 100).toFixed(4));
}

// Extract hashtags from text_extra or description
export function extractHashtags(item: SCAwemeItem): string[] {
  // First try text_extra
  if (item.text_extra && item.text_extra.length > 0) {
    return item.text_extra
      .filter(t => t.hashtag_name)
      .map(t => t.hashtag_name.toLowerCase());
  }

  // Fallback: extract from description
  const matches = item.desc.match(/#(\w+)/g);
  return matches ? matches.map(m => m.slice(1).toLowerCase()) : [];
}

// Get best available thumbnail URL
export function getThumbnailUrl(item: SCAwemeItem): string {
  return item.video?.cover?.url_list?.[0] || '';
}

// Get best available avatar URL
export function getAvatarUrl(item: SCAwemeItem): string | null {
  return item.author?.avatar_medium?.url_list?.[0]
    || item.author?.avatar_thumb?.url_list?.[0]
    || null;
}

// Build TikTok URL from aweme_id and username
export function buildTikTokUrl(username: string, awemeId: string): string {
  return `https://www.tiktok.com/@${username}/video/${awemeId}`;
}

// Transform SCAwemeItem to TrendingVideoRow (for database insert)
export function transformToTrendingVideoRow(item: SCAwemeItem): Omit<TrendingVideoRow, 'id' | 'created_at' | 'updated_at'> {
  const hashtags = extractHashtags(item);
  const stats = {
    likes: item.statistics?.digg_count || 0,
    comments: item.statistics?.comment_count || 0,
    shares: item.statistics?.share_count || 0,
    views: item.statistics?.play_count || 0
  };

  return {
    external_id: item.aweme_id,
    tiktok_url: buildTikTokUrl(item.author.unique_id, item.aweme_id),
    video_url: item.video?.play_addr?.url_list?.[0] || null,
    thumbnail_url: getThumbnailUrl(item),
    creator_username: item.author.unique_id,
    creator_display_name: item.author.nickname,
    creator_avatar_url: getAvatarUrl(item),
    likes: stats.likes,
    comments: stats.comments,
    shares: stats.shares,
    views: stats.views,
    tags: hashtags,
    gender: null, // Would need ML/manual classification
    duration: item.duration || item.video?.duration || 0,
    caption: item.desc || '',
    platform: 'tiktok',
    engagement_rate: calculateEngagementRate(stats),
    niche: detectNiche(hashtags, item.desc),
    source: 'scrapecreators',
    posted_at: new Date(item.create_time * 1000).toISOString(),
    last_synced_at: new Date().toISOString(),
    is_active: true
  };
}

// Transform SCAwemeItem to TrendingVideo (for API response to frontend)
export function transformToTrendingVideo(item: SCAwemeItem): TrendingVideo {
  const hashtags = extractHashtags(item);
  const stats = {
    likes: item.statistics?.digg_count || 0,
    comments: item.statistics?.comment_count || 0,
    shares: item.statistics?.share_count || 0,
    views: item.statistics?.play_count || 0
  };

  return {
    id: item.aweme_id,
    tiktok_url: buildTikTokUrl(item.author.unique_id, item.aweme_id),
    video_url: item.video?.play_addr?.url_list?.[0] || null,
    thumbnail_url: getThumbnailUrl(item),
    creator: {
      username: item.author.unique_id,
      display_name: item.author.nickname,
      avatar_url: getAvatarUrl(item)
    },
    stats,
    tags: hashtags,
    gender: null,
    duration: item.duration || item.video?.duration || 0,
    caption: item.desc || '',
    created_at: new Date(item.create_time * 1000).toISOString(),
    engagement_rate: calculateEngagementRate(stats),
    niche: detectNiche(hashtags, item.desc) ?? undefined
  };
}

// Transform SCAwemeItem to CompetitorVideo (for competitor tracking)
export function transformToCompetitorVideo(item: SCAwemeItem, competitorId: string): Omit<CompetitorVideo, 'id' | 'discovered_at'> {
  const hashtags = extractHashtags(item);
  const stats = {
    likes: item.statistics?.digg_count || 0,
    comments: item.statistics?.comment_count || 0,
    shares: item.statistics?.share_count || 0,
    views: item.statistics?.play_count || 0
  };
  const engagementRate = calculateEngagementRate(stats);

  return {
    competitor_id: competitorId,
    external_id: item.aweme_id,
    tiktok_url: buildTikTokUrl(item.author.unique_id, item.aweme_id),
    thumbnail_url: getThumbnailUrl(item),
    caption: item.desc || null,
    likes: stats.likes,
    comments: stats.comments,
    shares: stats.shares,
    views: stats.views,
    duration: item.duration || null,
    engagement_rate: engagementRate,
    hashtags,
    posted_at: item.create_time ? new Date(item.create_time * 1000).toISOString() : null,
    is_top_performer: engagementRate > 5 // >5% engagement = top performer
  };
}

// Transform database row to frontend TrendingVideo format
export function transformRowToTrendingVideo(row: TrendingVideoRow): TrendingVideo {
  return {
    id: row.id,
    tiktok_url: row.tiktok_url,
    video_url: row.video_url,
    thumbnail_url: row.thumbnail_url,
    creator: {
      username: row.creator_username,
      display_name: row.creator_display_name,
      avatar_url: row.creator_avatar_url
    },
    stats: {
      likes: row.likes,
      comments: row.comments,
      shares: row.shares,
      views: row.views
    },
    tags: row.tags || [],
    gender: row.gender,
    duration: row.duration,
    caption: row.caption,
    created_at: row.posted_at || row.created_at,
    engagement_rate: row.engagement_rate,
    niche: row.niche ?? undefined
  };
}
