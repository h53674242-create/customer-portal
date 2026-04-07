/**
 * ScrapeCreators API Client
 *
 * A TypeScript client for the ScrapeCreators TikTok API with built-in
 * rate limiting, error handling, and credit tracking.
 */

import {
  SCTrendingResponse,
  SCSearchResponse,
  SCHashtagResponse,
  SCProfileVideosResponse,
  SCVideoDetailsResponse,
  SCUserProfileResponse,
  SearchOptions,
  RateLimitConfig,
} from './types';
import { TokenBucketRateLimiter } from './rate-limiter';
import { ScrapeCreatorsError, handleAPIError, withRetry } from './errors';

interface ClientConfig {
  apiKey: string;
  rateLimitConfig?: RateLimitConfig;
  baseUrl?: string;
}

export class ScrapeCreatorsClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly rateLimiter: TokenBucketRateLimiter;
  private lastCreditsRemaining: number | undefined;

  /**
   * Create a new ScrapeCreatorsClient
   * @param apiKey - Your ScrapeCreators API key (required)
   * @param rateLimitConfig - Optional rate limiting configuration
   */
  constructor(apiKey: string, rateLimitConfig?: RateLimitConfig);
  constructor(config: ClientConfig);
  constructor(apiKeyOrConfig: string | ClientConfig, rateLimitConfig?: RateLimitConfig) {
    if (typeof apiKeyOrConfig === 'string') {
      this.apiKey = apiKeyOrConfig;
      this.baseUrl = 'https://api.scrapecreators.com';
      const requestsPerMinute = rateLimitConfig?.maxRequestsPerMinute ?? 30;
      this.rateLimiter = new TokenBucketRateLimiter(requestsPerMinute);
    } else {
      this.apiKey = apiKeyOrConfig.apiKey;
      this.baseUrl = apiKeyOrConfig.baseUrl ?? 'https://api.scrapecreators.com';
      const requestsPerMinute = apiKeyOrConfig.rateLimitConfig?.maxRequestsPerMinute ?? 30;
      this.rateLimiter = new TokenBucketRateLimiter(requestsPerMinute);
    }

    if (!this.apiKey) {
      throw new Error('API key is required');
    }
  }

  /**
   * Core request method with rate limiting and error handling
   * @param endpoint - API endpoint path (e.g., '/v1/tiktok/get-trending-feed')
   * @param params - Optional query parameters
   * @returns Parsed JSON response
   */
  private async makeRequest<T extends { creditsRemaining?: number; credits_remaining?: number }>(
    endpoint: string,
    params?: Record<string, string | number | undefined>
  ): Promise<T> {
    // Acquire rate limit token before making request
    await this.rateLimiter.acquire();

    // Build URL with query parameters
    const url = new URL(endpoint, this.baseUrl);
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          url.searchParams.append(key, String(value));
        }
      });
    }

    // Make the request with retry logic
    const response = await withRetry(
      async () => {
        const res = await fetch(url.toString(), {
          method: 'GET',
          headers: {
            'x-api-key': this.apiKey,
            'Content-Type': 'application/json',
          },
        });

        if (!res.ok) {
          let body: { message?: string; error?: string; credits_remaining?: number } | undefined;
          try {
            body = await res.json();
          } catch {
            // Response body may not be JSON
          }
          handleAPIError(res.status, body);
        }

        return res.json();
      },
      {
        maxRetries: 3,
        baseDelayMs: 1000,
        maxDelayMs: 30000,
      }
    );

    // Track credits remaining from response
    const credits = response.creditsRemaining ?? response.credits_remaining;
    if (credits !== undefined) {
      this.lastCreditsRemaining = credits;
    }

    return response as T;
  }

  /**
   * Get the remaining API credits after the last request
   * @returns Number of credits remaining, or undefined if no request has been made
   */
  getCreditsRemaining(): number | undefined {
    return this.lastCreditsRemaining;
  }

  // ============================================================================
  // TikTok Endpoints
  // ============================================================================

  /**
   * Get trending TikTok videos
   * @param options - Optional parameters
   * @param options.limit - Maximum number of videos to return
   * @returns Trending feed response with videos
   */
  async getTrendingFeed(options?: { limit?: number }): Promise<SCTrendingResponse> {
    return this.makeRequest<SCTrendingResponse>('/v1/tiktok/get-trending-feed', {
      limit: options?.limit,
    });
  }

  /**
   * Search TikTok videos by keyword
   * @param query - Search query string
   * @param options - Optional search parameters
   * @param options.sortBy - Sort order: 'most-liked', 'relevance', or 'date-posted'
   * @param options.region - Region code (e.g., 'US', 'UK')
   * @param options.cursor - Pagination cursor for next page
   * @param options.limit - Maximum number of results
   * @returns Search results with matching videos
   */
  async searchByKeyword(
    query: string,
    options?: SearchOptions
  ): Promise<SCSearchResponse> {
    return this.makeRequest<SCSearchResponse>('/v1/tiktok/search/keyword', {
      query,
      sort_by: options?.sortBy,
      region: options?.region,
      cursor: options?.cursor,
      limit: options?.limit,
    });
  }

  /**
   * Search TikTok videos by hashtag
   * @param hashtag - Hashtag to search for (without #)
   * @param options - Optional search parameters
   * @param options.region - Region code (e.g., 'US', 'UK')
   * @param options.cursor - Pagination cursor for next page
   * @param options.limit - Maximum number of results
   * @returns Hashtag search results with videos and challenge info
   */
  async searchByHashtag(
    hashtag: string,
    options?: SearchOptions
  ): Promise<SCHashtagResponse> {
    // Remove # if present
    const cleanHashtag = hashtag.replace(/^#/, '');

    return this.makeRequest<SCHashtagResponse>('/v1/tiktok/search/hashtag', {
      hashtag: cleanHashtag,
      region: options?.region,
      cursor: options?.cursor,
      limit: options?.limit,
    });
  }

  /**
   * Get videos from a creator's profile
   * @param handle - TikTok username (without @)
   * @param options - Optional parameters
   * @param options.limit - Maximum number of videos to return
   * @param options.sortBy - Sort order: 'latest' or 'popular'
   * @returns Profile videos response with user info and videos
   */
  async getProfileVideos(
    handle: string,
    options?: { limit?: number; sortBy?: 'latest' | 'popular'; cursor?: string }
  ): Promise<SCProfileVideosResponse> {
    // Remove @ if present
    const cleanHandle = handle.replace(/^@/, '');

    return this.makeRequest<SCProfileVideosResponse>('/v3/tiktok/profile/videos', {
      handle: cleanHandle,
      sort_by: options?.sortBy,
      max_cursor: options?.cursor,
      limit: options?.limit,
    });
  }

  /**
   * Get detailed information about a single TikTok video
   * @param url - Full TikTok video URL
   * @returns Video details response
   */
  async getVideoDetails(url: string): Promise<SCVideoDetailsResponse> {
    return this.makeRequest<SCVideoDetailsResponse>('/v2/tiktok/video', {
      url,
    });
  }

  /**
   * Get a TikTok user's profile information
   * @param handle - TikTok username (without @)
   * @returns User profile response with stats
   */
  async getUserProfile(handle: string): Promise<SCUserProfileResponse> {
    // Remove @ if present
    const cleanHandle = handle.replace(/^@/, '');

    return this.makeRequest<SCUserProfileResponse>('/v1/tiktok/profile', {
      handle: cleanHandle,
    });
  }
}

// Export a factory function for convenience
export function createScrapeCreatorsClient(
  apiKey: string,
  rateLimitConfig?: RateLimitConfig
): ScrapeCreatorsClient {
  return new ScrapeCreatorsClient(apiKey, rateLimitConfig);
}

// Re-export error class
export { ScrapeCreatorsError };

// Re-export types for convenience
export type {
  SCTrendingResponse,
  SCSearchResponse,
  SCHashtagResponse,
  SCProfileVideosResponse,
  SCVideoDetailsResponse,
  SCUserProfileResponse,
  SearchOptions,
  RateLimitConfig,
};
