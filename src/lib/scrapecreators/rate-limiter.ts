/**
 * Token Bucket Rate Limiter for ScrapeCreators API
 *
 * Implements a token bucket algorithm to control API request rates.
 * Tokens are refilled continuously based on the configured rate.
 */

interface RateLimitState {
  tokens: number;
  lastRefill: number;
}

export class TokenBucketRateLimiter {
  private state: RateLimitState;
  private readonly maxTokens: number;
  private readonly refillRatePerSecond: number;

  /**
   * Create a new TokenBucketRateLimiter
   * @param requestsPerMinute - Maximum requests allowed per minute (default: 30)
   */
  constructor(requestsPerMinute: number = 30) {
    this.maxTokens = requestsPerMinute;
    this.refillRatePerSecond = requestsPerMinute / 60;

    // Initialize with full bucket
    this.state = {
      tokens: this.maxTokens,
      lastRefill: Date.now()
    };
  }

  /**
   * Acquire a token for making a request.
   * If no tokens are available, waits until one becomes available.
   */
  async acquire(): Promise<void> {
    this.refill();

    if (this.state.tokens >= 1) {
      this.state.tokens -= 1;
      return;
    }

    // Calculate wait time until next token is available
    const waitTime = this.getRemainingWaitTime();

    if (waitTime > 0) {
      await new Promise(resolve => setTimeout(resolve, waitTime));
      this.refill();
    }

    this.state.tokens -= 1;
  }

  /**
   * Refill tokens based on time elapsed since last refill.
   * Caps tokens at maxTokens.
   */
  private refill(): void {
    const now = Date.now();
    const timePassed = (now - this.state.lastRefill) / 1000; // Convert to seconds
    const tokensToAdd = timePassed * this.refillRatePerSecond;

    this.state.tokens = Math.min(
      this.maxTokens,
      this.state.tokens + tokensToAdd
    );
    this.state.lastRefill = now;
  }

  /**
   * Get the current number of available tokens after refill.
   * @returns Current token count (may be fractional)
   */
  getAvailableTokens(): number {
    this.refill();
    return this.state.tokens;
  }

  /**
   * Get the time in milliseconds until the next token is available.
   * @returns Milliseconds to wait (0 if tokens are available)
   */
  getRemainingWaitTime(): number {
    this.refill();

    if (this.state.tokens >= 1) {
      return 0;
    }

    // Calculate time needed to get 1 token
    const tokensNeeded = 1 - this.state.tokens;
    const secondsNeeded = tokensNeeded / this.refillRatePerSecond;

    return Math.ceil(secondsNeeded * 1000);
  }
}

// Export singleton instance with default 30 requests per minute
export const apiRateLimiter = new TokenBucketRateLimiter(30);
