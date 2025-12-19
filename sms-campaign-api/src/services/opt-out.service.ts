/**
 * Opt-Out Service
 *
 * Contains business logic for opt-out/opt-in operations.
 * Handles phone number normalization and updates all contacts with that number.
 */

import { prisma } from "../db.js"
import { normalizePhone, validatePhone } from "../lib/phone.js"
import { ApiError } from "../middleware/errors.js"

/**
 * Opt Out
 *
 * Opts out a phone number from all campaigns.
 * Finds all contacts with this phone number and sets isOptedOut = true.
 *
 * @param phone - Phone number to opt out (any format)
 * @returns Summary of opt-out operation
 * @throws ApiError 400 if phone number invalid
 */
export async function optOut(phone: string) {
  // Validate phone number format
  if (!validatePhone(phone)) {
    throw new ApiError(400, "Invalid phone number format")
  }

  // Normalize phone to E.164 format
  const phoneE164 = normalizePhone(phone)
  if (!phoneE164) {
    throw new ApiError(400, "Unable to normalize phone number")
  }

  // Update all contacts with this phone number
  const result = await prisma.contact.updateMany({
    where: {
      phoneE164,
      isOptedOut: false, // Only update contacts that aren't already opted out
    },
    data: {
      isOptedOut: true,
      optedOutAt: new Date(),
    },
  })

  return {
    message: "Phone number opted out successfully",
    phone: phoneE164,
    optedOutCount: result.count,
  }
}

/**
 * Opt In
 *
 * Allows a previously opted-out number to opt back in.
 * Finds all contacts with this phone number and sets isOptedOut = false.
 *
 * @param phone - Phone number to opt back in (any format)
 * @returns Summary of opt-in operation
 * @throws ApiError 400 if phone number invalid
 */
export async function optIn(phone: string) {
  // Validate phone number format
  if (!validatePhone(phone)) {
    throw new ApiError(400, "Invalid phone number format")
  }

  // Normalize phone to E.164 format
  const phoneE164 = normalizePhone(phone)
  if (!phoneE164) {
    throw new ApiError(400, "Unable to normalize phone number")
  }

  // Update all contacts with this phone number
  const result = await prisma.contact.updateMany({
    where: {
      phoneE164,
      isOptedOut: true, // Only update contacts that are opted out
    },
    data: {
      isOptedOut: false,
      optedOutAt: null,
    },
  })

  return {
    message: "Phone number opted back in successfully",
    phone: phoneE164,
    optedInCount: result.count,
  }
}

