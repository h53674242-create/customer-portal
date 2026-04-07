/**
 * ScrapeCreators API Types
 *
 * This file contains all TypeScript types for the ScrapeCreators TikTok API integration.
 * Types are organized into categories:
 * - API Response Types (raw responses from ScrapeCreators)
 * - Internal Application Types (what we use in our app)
 * - Competitor Types
 * - Niche Content Types
 * - Sync Log Types
 * - Client Options Types
 */

// =============================================================================
// ScrapeCreators API Response Types
// =============================================================================

/**
 * Raw response from /v1/tiktok/get-trending-feed endpoint
 */
export interface SCTrendingResponse {
  success: boolean;
  credits_remaining: number;
  aweme_list: SCAwemeItem[];
}

/**
 * Raw response from /v1/tiktok/search/keyword endpoint
 */
export interface SCSearchResponse {
  success: boolean;
  credits_remaining: number;
  search_item_list: { aweme_info: SCAwemeItem }[];
}

/**
 * Raw response from /v1/tiktok/search/hashtag endpoint
 */
export interface SCHashtagResponse {
  success: boolean;
  credits_remaining: number;
  aweme_list: SCAwemeItem[];
}

/**
 * Raw response from /v3/tiktok/profile/videos endpoint
 */
export interface SCProfileVideosResponse {
  success: boolean;
  credits_remaining: number;
  aweme_list: SCAwemeItem[];
}

/**
 * Raw response from /v2/tiktok/video endpoint
 */
export interface SCVideoDetailsResponse {
  success: boolean;
  credits_remaining: number;
  aweme_detail: SCAwemeItem;
}

/**
 * Raw response from /v1/tiktok/profile endpoint
 */
export interface SCUserProfileResponse {
  success: boolean;
  credits_remaining: number;
  user: {
    /** Internal TikTok user ID */
    uid: string;
    /** TikTok username (handle without @) */
    unique_id: string;
    /** Display name */
    nickname: string;
    /** Small avatar image URLs */
    avatar_thumb?: { url_list: string[] };
    /** Medium avatar image URLs */
    avatar_medium?: { url_list: string[] };
    /** Large avatar image URLs */
    avatar_larger?: { url_list: string[] };
    /** User bio/signature */
    signature?: string;
    /** Whether the user is verified */
    verified?: boolean;
    /** Secure user ID */
    sec_uid?: string;
    /** User's region */
    region?: string;
  };
  stats: {
    /** Number of followers */
    follower_count: number;
    /** Number of accounts following */
    following_count: number;
    /** Total likes/hearts received */
    heart_count: number;
    /** Total number of videos */
    video_count: number;
    /** Total number of likes given */
    digg_count?: number;
  };
}

/**
 * The video item structure from ScrapeCreators API
 * This is the raw format returned by TikTok through the ScrapeCreators proxy
 */
export interface SCAwemeItem {
  /** Unique TikTok video ID */
  aweme_id: string;
  /** Video caption/description */
  desc: string;
  /** Unix timestamp of when the video was created */
  create_time: number;
  /** Video duration in milliseconds */
  duration: number;
  /** Author/creator information */
  author: {
    /** Internal TikTok user ID */
    uid: string;
    /** TikTok username (handle without @) */
    unique_id: string;
    /** Display name */
    nickname: string;
    /** Small avatar image URLs */
    avatar_thumb?: { url_list: string[] };
    /** Medium avatar image URLs */
    avatar_medium?: { url_list: string[] };
    /** User bio/signature */
    signature?: string;
    /** Number of followers */
    follower_count?: number;
    /** Number of accounts following */
    following_count?: number;
  };
  /** Video engagement statistics */
  statistics: {
    /** Number of likes */
    digg_count: number;
    /** Number of comments */
    comment_count: number;
    /** Number of shares */
    share_count: number;
    /** Number of views/plays */
    play_count: number;
  };
  /** Video media information */
  video: {
    /** Cover/thumbnail image URLs */
    cover: { url_list: string[] };
    /** Playable video URLs */
    play_addr?: { url_list: string[] };
    /** Downloadable video URLs */
    download_addr?: { url_list: string[] };
    /** Video duration in milliseconds */
    duration: number;
  };
  /** Music/sound information */
  music?: {
    /** Song/sound title */
    title: string;
    /** Artist/creator of the sound */
    author: string;
    /** Sound ID */
    id: string;
  };
  /** Hashtags and mentions extracted from caption */
  text_extra?: { hashtag_name: string }[];
}

// =============================================================================
// Internal Application Types
// =============================================================================

/**
 * Available content niches for categorization
 */
export type Niche = 'fitness' | 'food' | 'comedy' | 'beauty' | 'tech' | 'dance' | 'pets' | 'lifestyle';

/**
 * Normalized trending video format used throughout the application
 * Matches the existing TrendingVideo interface in the codebase
 */
export interface TrendingVideo {
  /** Internal unique identifier */
  id: string;
  /** Full TikTok URL to the video */
  tiktok_url: string;
  /** Direct video playback URL (may be null if not available) */
  video_url: string | null;
  /** Thumbnail/cover image URL */
  thumbnail_url: string;
  /** Creator information */
  creator: {
    /** TikTok username (handle without @) */
    username: string;
    /** Display name */
    display_name: string;
    /** Avatar image URL */
    avatar_url: string | null;
  };
  /** Engagement statistics */
  stats: {
    /** Number of likes */
    likes: number;
    /** Number of comments */
    comments: number;
    /** Number of shares */
    shares: number;
    /** Number of views */
    views: number;
  };
  /** Hashtags from the video */
  tags: string[];
  /** Detected gender of creator (if available) */
  gender: 'male' | 'female' | null;
  /** Video duration in seconds */
  duration: number;
  /** Video caption/description */
  caption: string;
  /** ISO timestamp of when video was posted */
  created_at: string;
  /** Calculated engagement rate (likes + comments + shares) / views */
  engagement_rate?: number;
  /** Content niche category */
  niche?: Niche;
}

/**
 * Database row format for trending videos
 * Represents the structure stored in the database
 */
export interface TrendingVideoRow {
  /** Internal UUID */
  id: string;
  /** External TikTok video ID (aweme_id) */
  external_id: string;
  /** Full TikTok URL */
  tiktok_url: string;
  /** Direct video playback URL */
  video_url: string | null;
  /** Thumbnail image URL */
  thumbnail_url: string;
  /** Creator's TikTok username */
  creator_username: string;
  /** Creator's display name */
  creator_display_name: string;
  /** Creator's avatar URL */
  creator_avatar_url: string | null;
  /** Number of likes */
  likes: number;
  /** Number of comments */
  comments: number;
  /** Number of shares */
  shares: number;
  /** Number of views */
  views: number;
  /** Array of hashtags */
  tags: string[];
  /** Detected gender */
  gender: 'male' | 'female' | null;
  /** Video duration in seconds */
  duration: number;
  /** Video caption */
  caption: string;
  /** Platform identifier (e.g., 'tiktok') */
  platform: string;
  /** Calculated engagement rate */
  engagement_rate: number;
  /** Content niche category */
  niche: Niche | null;
  /** Data source identifier */
  source: string;
  /** ISO timestamp of when video was originally posted */
  posted_at: string;
  /** ISO timestamp of last sync with API */
  last_synced_at: string;
  /** Whether the video is still active/available */
  is_active: boolean;
  /** ISO timestamp of record creation */
  created_at: string;
  /** ISO timestamp of last update */
  updated_at: string;
}

// =============================================================================
// Competitor Types
// =============================================================================

/**
 * Competitor TikTok account being tracked
 */
export interface CompetitorAccount {
  /** Internal UUID */
  id: string;
  /** User who added this competitor */
  user_id: string;
  /** TikTok handle (without @) */
  tiktok_handle: string;
  /** Display name */
  display_name: string | null;
  /** Avatar image URL */
  avatar_url: string | null;
  /** Current follower count */
  follower_count: number;
  /** Number of accounts following */
  following_count: number;
  /** Total video count */
  video_count: number;
  /** Primary content niche */
  niche: Niche | null;
  /** User notes about this competitor */
  notes: string | null;
  /** Whether tracking is active */
  is_active: boolean;
  /** ISO timestamp of last API sync */
  last_synced_at: string | null;
  /** ISO timestamp of record creation */
  created_at: string;
  /** ISO timestamp of last update */
  updated_at: string;
}

/**
 * Video from a tracked competitor account
 */
export interface CompetitorVideo {
  /** Internal UUID */
  id: string;
  /** Reference to the competitor account */
  competitor_id: string;
  /** External TikTok video ID */
  external_id: string;
  /** Full TikTok URL */
  tiktok_url: string;
  /** Thumbnail image URL */
  thumbnail_url: string | null;
  /** Video caption */
  caption: string | null;
  /** Number of likes */
  likes: number;
  /** Number of comments */
  comments: number;
  /** Number of shares */
  shares: number;
  /** Number of views */
  views: number;
  /** Video duration in seconds */
  duration: number | null;
  /** Calculated engagement rate */
  engagement_rate: number;
  /** Array of hashtags */
  hashtags: string[];
  /** ISO timestamp of when video was posted */
  posted_at: string | null;
  /** ISO timestamp of when we first found this video */
  discovered_at: string;
  /** Whether this video is a top performer for the account */
  is_top_performer: boolean;
}

// =============================================================================
// Niche Content Types
// =============================================================================

/**
 * Content item categorized by niche
 * Used for niche-specific content discovery
 */
export interface NicheContent {
  /** Internal UUID */
  id: string;
  /** Content niche category */
  niche: Niche;
  /** External TikTok video ID */
  external_id: string;
  /** Full TikTok URL */
  tiktok_url: string;
  /** Thumbnail image URL */
  thumbnail_url: string | null;
  /** Creator's TikTok username */
  creator_username: string | null;
  /** Creator's display name */
  creator_display_name: string | null;
  /** Number of likes */
  likes: number;
  /** Number of comments */
  comments: number;
  /** Number of shares */
  shares: number;
  /** Number of views */
  views: number;
  /** Calculated engagement rate */
  engagement_rate: number;
  /** Video caption */
  caption: string | null;
  /** Array of hashtags */
  hashtags: string[];
  /** ISO timestamp of when video was posted */
  posted_at: string | null;
  /** ISO timestamp of when this content was synced */
  synced_at: string;
}

// =============================================================================
// Sync Log Types
// =============================================================================

/**
 * Types of sync operations
 */
export type SyncType = 'trending' | 'niche' | 'competitor' | 'video_details';

/**
 * Status of a sync operation
 */
export type SyncStatus = 'success' | 'failed' | 'partial';

/**
 * Log entry for a sync operation
 * Used for tracking API usage and debugging
 */
export interface SyncLog {
  /** Internal UUID */
  id: string;
  /** Type of sync operation performed */
  sync_type: SyncType;
  /** Niche involved (if applicable) */
  niche: Niche | null;
  /** Number of videos synced in this operation */
  videos_synced: number;
  /** API credits consumed */
  api_credits_used: number;
  /** Final status of the sync */
  status: SyncStatus;
  /** Error message if failed or partial */
  error_message: string | null;
  /** Duration of the sync operation in milliseconds */
  duration_ms: number | null;
  /** ISO timestamp of when sync was performed */
  created_at: string;
}

// =============================================================================
// Client Options Types
// =============================================================================

/**
 * Options for search API calls
 */
export interface SearchOptions {
  /** Sort order for results */
  sortBy?: 'most-liked' | 'relevance' | 'date-posted';
  /** Maximum number of results to return */
  limit?: number;
  /** Pagination cursor for fetching next page */
  cursor?: string;
  /** Region code for localized results (e.g., 'US', 'GB') */
  region?: string;
}

/**
 * Options for sync operations
 */
export interface SyncOptions {
  /** Maximum number of items to sync */
  limit?: number;
  /** Specific niche to sync */
  niche?: Niche;
  /** Whether to fetch additional video details */
  includeDetails?: boolean;
}

/**
 * Rate limiting configuration
 */
export interface RateLimitConfig {
  /** Maximum API requests allowed per minute */
  maxRequestsPerMinute: number;
  /** Milliseconds to wait before retrying after rate limit */
  retryAfterMs: number;
  /** Maximum number of retry attempts */
  maxRetries: number;
}
