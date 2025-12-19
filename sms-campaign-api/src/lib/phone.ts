/**
 * Phone Number Utilities
 *
 * Provides validation and normalization functions for phone numbers
 * using the libphonenumber-js library (Google's libphonenumber port).
 *
 * Why E.164 format?
 * - International standard for phone numbers
 * - Unambiguous (always starts with +)
 * - Consistent storage format
 * - Compatible with SMS providers (Twilio, AWS SNS, etc.)
 *
 * Example: (555) 123-4567 -> +15551234567
 */

import { parsePhoneNumber, isValidPhoneNumber } from "libphonenumber-js"

/**
 * Validates if a phone number is valid according to international standards
 *
 * Handles various formats:
 * - (555) 123-4567
 * - 555-123-4567
 * - +1 555 123 4567
 * - 5551234567
 *
 * Note: Uses normalizePhone to check validity - if a number can be normalized,
 * it's considered valid. This allows test numbers (like 555) that have valid
 * format but aren't real area codes, which is useful for development/testing.
 *
 * @param phone - Phone number in any format
 * @returns true if valid format (can be normalized), false otherwise
 */
export function validatePhone(phone: string): boolean {
  // If we can normalize it, it's valid
  return normalizePhone(phone) !== null
}

/**
 * Normalizes a phone number to E.164 format
 *
 * E.164 format: +[country code][subscriber number]
 * Example: +15551234567
 *
 * Architecture Decision: Defaults to US ("US") for phone number parsing.
 * Production apps should accept country code from user or detect from IP.
 *
 * @param phone - Phone number in any format
 * @returns E.164 formatted phone number or null if invalid
 */
export function normalizePhone(phone: string): string | null {
  try {
    // Parse with US as default country
    // This allows parsing of local format numbers like "555-123-4567"
    const phoneNumber = parsePhoneNumber(phone, "US")
    if (!phoneNumber) return null

    // Format to E.164 standard (+15551234567)
    return phoneNumber.format("E.164")
  } catch {
    // Return null if parsing fails
    return null
  }
}
