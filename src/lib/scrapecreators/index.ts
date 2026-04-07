/**
 * ScrapeCreators API Client
 *
 * A TypeScript client for the ScrapeCreators TikTok API.
 *
 * @example
 * ```typescript
 * import { ScrapeCreatorsClient } from '@/lib/scrapecreators';
 *
 * const client = new ScrapeCreatorsClient(process.env.SCRAPECREATORS_API_KEY!);
 *
 * // Get trending videos
 * const trending = await client.getTrendingFeed({ limit: 50 });
 *
 * // Search by keyword
 * const fitness = await client.searchByKeyword('fitness workout', {
 *   sortBy: 'most-liked',
 *   limit: 20
 * });
 *
 * // Get profile videos
 * const videos = await client.getProfileVideos('competitor_handle', {
 *   limit: 30,
 *   sortBy: 'latest'
 * });
 * ```
 */

// Main client
export { ScrapeCreatorsClient, createScrapeCreatorsClient } from './client';

// Types
export type {
  SCTrendingResponse,
  SCSearchResponse,
  SCHashtagResponse,
  SCProfileVideosResponse,
  SCVideoDetailsResponse,
  SCUserProfileResponse,
  SCAwemeItem,
  Niche,
  TrendingVideo,
  TrendingVideoRow,
  CompetitorAccount,
  CompetitorVideo,
  NicheContent,
  SyncType,
  SyncStatus,
  SyncLog,
  SearchOptions,
  SyncOptions,
  RateLimitConfig,
} from './types';

// Transformers
export {
  detectNiche,
  calculateEngagementRate,
  extractHashtags,
  getThumbnailUrl,
  getAvatarUrl,
  buildTikTokUrl,
  transformToTrendingVideoRow,
  transformToTrendingVideo,
  transformToCompetitorVideo,
  transformRowToTrendingVideo,
} from './transformers';

// Error handling
export {
  ScrapeCreatorsError,
  handleAPIError,
  withRetry,
  isInsufficientCredits,
  isRateLimited,
  isScrapeCreatorsError,
  getErrorMessage,
  ERROR_CODES,
} from './errors';
export type { RetryOptions } from './errors';

// Rate limiting
export { TokenBucketRateLimiter, apiRateLimiter } from './rate-limiter';
