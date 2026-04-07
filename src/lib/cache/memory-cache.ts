interface CacheEntry<T> {
  data: T;
  expiresAt: number;
  accessedAt: number;
}

export class MemoryCache {
  private cache: Map<string, CacheEntry<unknown>> = new Map();
  private readonly maxSize: number;

  constructor(maxSize = 1000) {
    this.maxSize = maxSize;
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);

    if (!entry) return null;

    // Check expiration
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    // Update access time for LRU
    entry.accessedAt = Date.now();
    return entry.data as T;
  }

  set<T>(key: string, data: T, ttlMs: number): void {
    // LRU eviction if at capacity
    if (this.cache.size >= this.maxSize) {
      this.evictLRU();
    }

    this.cache.set(key, {
      data,
      expiresAt: Date.now() + ttlMs,
      accessedAt: Date.now()
    });
  }

  has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return false;
    }
    return true;
  }

  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  invalidatePattern(pattern: string): number {
    let count = 0;
    for (const key of this.cache.keys()) {
      if (key.includes(pattern)) {
        this.cache.delete(key);
        count++;
      }
    }
    return count;
  }

  clear(): void {
    this.cache.clear();
  }

  size(): number {
    return this.cache.size;
  }

  private evictLRU(): void {
    let oldestKey: string | null = null;
    let oldestTime = Infinity;

    for (const [key, entry] of this.cache.entries()) {
      if (entry.accessedAt < oldestTime) {
        oldestTime = entry.accessedAt;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.cache.delete(oldestKey);
    }
  }

  // Clean up expired entries (call periodically)
  cleanup(): number {
    const now = Date.now();
    let count = 0;
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
        count++;
      }
    }
    return count;
  }
}

// Singleton instance
export const memoryCache = new MemoryCache(500);

// Cache key generators
export const cacheKeys = {
  trending: (page: number, niche?: string) =>
    `trending:${niche || 'all'}:page:${page}`,
  nicheContent: (niche: string, page: number) =>
    `niche:${niche}:page:${page}`,
  competitor: (competitorId: string) =>
    `competitor:${competitorId}`,
  competitorVideos: (competitorId: string, page: number) =>
    `competitor-videos:${competitorId}:page:${page}`,
  search: (query: string, page: number) =>
    `search:${query.toLowerCase().replace(/\s+/g, '-')}:page:${page}`
};

// TTL constants (milliseconds)
export const cacheTTL = {
  TRENDING: 15 * 60 * 1000,      // 15 minutes
  NICHE: 30 * 60 * 1000,         // 30 minutes
  COMPETITOR: 60 * 60 * 1000,    // 1 hour
  COMPETITOR_VIDEOS: 30 * 60 * 1000, // 30 minutes
  SEARCH: 5 * 60 * 1000          // 5 minutes
};
