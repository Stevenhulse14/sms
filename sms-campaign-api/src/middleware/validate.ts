/**
 * Validation Middleware
 *
 * Provides request body validation using Zod schemas.
 * Validates incoming data before it reaches controllers.
 *
 * Why Zod?
 * - Type-safe validation with TypeScript inference
 * - Declarative schema definition
 * - Excellent error messages
 * - Runtime type checking
 *
 * Architecture Decision: Validation happens in middleware rather than
 * controllers to separate concerns and make controllers cleaner.
 */

import type { RequestHandler } from "express"
import type { ZodSchema } from "zod"
import { ApiError } from "./errors.js"

/**
 * Creates validation middleware for request body
 *
 * How it works:
 * 1. Receives a Zod schema
 * 2. Returns Express middleware function
 * 3. Validates req.body against schema
 * 4. On success: updates req.body with parsed data and calls next()
 * 5. On failure: throws ApiError with validation details
 *
 * Benefits:
 * - Type coercion (strings to numbers, etc.)
 * - Default values
 * - Custom error messages
 * - Nested object validation
 *
 * Usage:
 *   router.post("/campaigns", validateBody(createCampaignSchema), handler)
 *
 * @param schema - Zod schema to validate against
 * @returns Express middleware function
 */
export function validateBody(schema: ZodSchema): RequestHandler {
  return (req, _res, next) => {
    // safeParse doesn't throw, returns result object with success flag
    const result = schema.safeParse(req.body)

    if (!result.success) {
      // flatten() converts Zod errors to a more readable format
      // Creates structure: { fieldErrors: { field: [errors] } }
      next(new ApiError(400, "Validation error", result.error.flatten()))
      return
    }

    // Replace req.body with parsed and validated data
    // This ensures type safety and applies defaults/coercion
    req.body = result.data
    next()
  }
}
