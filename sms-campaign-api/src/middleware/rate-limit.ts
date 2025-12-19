/**
 * Rate Limiting Middleware
 *
 * Protects the API from being overloaded or abused by limiting the number
 * of requests a client can make in a given time window.
 *
 * How it works:
 * - Tracks requests per IP address
 * - Limits requests per time window (e.g., 100 requests per 15 minutes)
 * - Returns 429 Too Many Requests when limit exceeded
 * - Includes rate limit info in response headers
 *
 * Architecture Decision: Uses express-rate-limit for simplicity and reliability.
 * In production, consider Redis-backed rate limiting for distributed systems.
 */

import rateLimit from "express-rate-limit"

/**
 * Standard API Rate Limiter
 *
 * Limits: 100 requests per 15 minutes per IP address
 * This is a reasonable limit for most API usage patterns.
 *
 * Headers included in response:
 * - X-RateLimit-Limit: Maximum number of requests allowed
 * - X-RateLimit-Remaining: Number of requests remaining in window
 * - X-RateLimit-Reset: Time when rate limit resets (Unix timestamp)
 */
export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    error: "Too many requests",
    message: "Too many requests from this IP, please try again later.",
  },
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable `X-RateLimit-*` headers
})

/**
 * Strict Rate Limiter for Send Campaign Endpoint
 *
 * Limits: 10 requests per hour per IP address
 * Sending campaigns is a more expensive operation, so it gets stricter limits.
 *
 * Use this for endpoints that:
 * - Perform expensive operations
 * - Should be called infrequently
 * - Could cause issues if abused
 */
export const sendCampaignRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // Limit each IP to 10 campaign sends per hour
  message: {
    error: "Rate limit exceeded",
    message: "Too many campaign sends from this IP. Please wait before sending again.",
  },
  standardHeaders: true,
  legacyHeaders: false,
})

