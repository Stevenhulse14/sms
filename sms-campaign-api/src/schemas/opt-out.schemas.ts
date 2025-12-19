/**
 * Opt-Out Validation Schemas
 *
 * Defines Zod schemas for validating opt-out/opt-in requests.
 */

import { z } from "zod"

/**
 * Opt-Out Schema
 *
 * Validates POST /api/opt-out and POST /api/opt-in request body
 *
 * Rules:
 * - phone: Required, non-empty (format validation happens in service layer)
 */
export const optOutSchema = z.object({
  phone: z.string().min(1, "Phone number is required"),
})

/**
 * TypeScript Types from Schemas
 */
export type OptOutInput = z.infer<typeof optOutSchema>

