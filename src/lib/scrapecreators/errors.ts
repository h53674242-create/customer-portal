/**
 * Error handling utilities for ScrapeCreators API
 *
 * Provides custom error types, error code mappings, retry logic with
 * exponential backoff, and helper functions for error classification.
 */

/**
 * Custom error class for ScrapeCreators API errors
 */
export class ScrapeCreatorsError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public isRetryable: boolean = false,
    public creditsRemaining?: number
  ) {
    super(message);
    this.name = 'ScrapeCreatorsError';

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ScrapeCreatorsError);
    }
  }
}

/**
 * Error codes and their human-readable meanings
 */
export const ERROR_CODES: Record<number, string> = {
  400: 'Invalid request parameters',
  401: 'Invalid or missing API key',
  402: 'Insufficient credits',
  404: 'Resource not found',
  429: 'Rate limit exceeded',
  500: 'Server error',
  502: 'Bad gateway',
  503: 'Service unavailable'
} as const;

/**
 * HTTP status codes that are safe to retry
 */
const RETRYABLE_STATUS_CODES = [429, 500, 502, 503];

/**
 * Handle API errors and throw appropriate ScrapeCreatorsError
 * @param status - HTTP status code
 * @param body - Optional response body with error details
 * @throws ScrapeCreatorsError
 */
export function handleAPIError(status: number, body?: { message?: string; error?: string; credits_remaining?: number }): never {
  const message = body?.message || body?.error || ERROR_CODES[status] || `Unknown error: ${status}`;
  const isRetryable = RETRYABLE_STATUS_CODES.includes(status);
  throw new ScrapeCreatorsError(status, message, isRetryable, body?.credits_remaining);
}

/**
 * Options for the retry wrapper
 */
export interface RetryOptions {
  /** Maximum number of retry attempts (default: 3) */
  maxRetries?: number;
  /** Base delay in milliseconds for exponential backoff (default: 1000) */
  baseDelayMs?: number;
  /** Maximum delay in milliseconds (default: 30000) */
  maxDelayMs?: number;
  /** Callback function called before each retry */
  onRetry?: (attempt: number, error: Error, delayMs: number) => void;
}

/**
 * Retry wrapper with exponential backoff and jitter
 *
 * Automatically retries failed operations with increasing delays.
 * Only retries errors that are marked as retryable.
 *
 * @param fn - Async function to execute with retry logic
 * @param options - Configuration options for retry behavior
 * @returns Result of the function if successful
 * @throws Last error encountered if all retries fail
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxRetries = 3,
    baseDelayMs = 1000,
    maxDelayMs = 30000,
    onRetry
  } = options;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      // Only retry if error is retryable
      if (error instanceof ScrapeCreatorsError && !error.isRetryable) {
        throw error;
      }

      // Don't retry on last attempt
      if (attempt === maxRetries) {
        break;
      }

      // Calculate delay with exponential backoff + jitter
      const exponentialDelay = baseDelayMs * Math.pow(2, attempt);
      const jitter = Math.random() * 1000;
      const delay = Math.min(exponentialDelay + jitter, maxDelayMs);

      onRetry?.(attempt + 1, lastError, delay);

      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}

/**
 * Check if an error indicates insufficient credits (402 Payment Required)
 * @param error - Error to check
 * @returns True if the error is a credit exhaustion error
 */
export function isInsufficientCredits(error: unknown): boolean {
  return error instanceof ScrapeCreatorsError && error.statusCode === 402;
}

/**
 * Check if an error indicates rate limiting (429 Too Many Requests)
 * @param error - Error to check
 * @returns True if the error is a rate limit error
 */
export function isRateLimited(error: unknown): boolean {
  return error instanceof ScrapeCreatorsError && error.statusCode === 429;
}

/**
 * Check if an error is a ScrapeCreators API error
 * @param error - Error to check
 * @returns True if the error is a ScrapeCreatorsError
 */
export function isScrapeCreatorsError(error: unknown): error is ScrapeCreatorsError {
  return error instanceof ScrapeCreatorsError;
}

/**
 * Get a user-friendly error message for display
 * @param error - Error to format
 * @returns Human-readable error message
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ScrapeCreatorsError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unknown error occurred';
}
