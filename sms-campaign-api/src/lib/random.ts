/**
 * Random Utilities
 *
 * Provides functions for generating random outcomes.
 * Used for simulating real-world scenarios in the MVP.
 */

/**
 * Simulates SMS delivery with random failures
 *
 * Mimics real SMS provider behavior where a small percentage
 * of messages fail due to network issues, invalid numbers, etc.
 *
 * Failure rate: 7% (matching project requirements)
 *
 * In production, this function would be replaced with actual
 * SMS provider API calls (Twilio, AWS SNS, etc.)
 *
 * Possible failure reasons:
 * - Network timeout
 * - Invalid phone number (carrier rejected)
 * - Carrier rejected (spam detection, etc.)
 * - Rate limit exceeded
 * - Temporary service unavailable
 *
 * @returns Delivery result with status and optional error message
 */
export function simulateDelivery(): {
  status: "SENT" | "FAILED"
  errorMessage?: string
} {
  const failureRate = 0.07 // 7% failure rate as specified in requirements
  const shouldFail = Math.random() < failureRate

  if (shouldFail) {
    // Randomly select an error message to simulate different failure types
    const errors = [
      "Network timeout",
      "Invalid phone number",
      "Carrier rejected",
      "Rate limit exceeded",
      "Temporary service unavailable",
    ]
    return {
      status: "FAILED",
      errorMessage: errors[Math.floor(Math.random() * errors.length)],
    }
  }

  return { status: "SENT" }
}
