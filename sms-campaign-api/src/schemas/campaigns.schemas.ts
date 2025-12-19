/**
 * Campaign Validation Schemas
 *
 * Defines Zod schemas for validating campaign-related API requests.
 * Schemas provide:
 * - Runtime type checking
 * - TypeScript type inference
 * - Custom validation rules
 * - Human-readable error messages
 *
 * Architecture Decision: Schemas are separate from database models
 * to allow different validation rules for API inputs vs database constraints.
 */

import { z } from "zod"

/**
 * Create Campaign Schema
 *
 * Validates POST /api/campaigns request body
 *
 * Rules:
 * - name: Required, non-empty, max 255 characters
 * - messageTemplate: Required, non-empty, max 1000 characters
 *
 * The message template can include {first_name} placeholder for personalization.
 */
export const createCampaignSchema = z.object({
  name: z.string().min(1, "Campaign name is required").max(255),
  messageTemplate: z.string().min(1, "Message template is required").max(1000, "Message template too long"),
})

/**
 * Add Contact Schema
 *
 * Validates POST /api/campaigns/:id/contacts request body
 *
 * Rules:
 * - phone: Required, non-empty (format validation happens in service layer)
 * - firstName: Optional string for message personalization
 *
 * Note: Phone format validation uses libphonenumber-js in the service layer
 * for more sophisticated validation than regex can provide.
 */
export const addContactSchema = z.object({
  phone: z.string().min(1, "Phone number is required"),
  firstName: z.string().optional(),
})

/**
 * Batch Add Contacts Schema
 *
 * Validates POST /api/campaigns/:id/contacts/batch request body
 *
 * Rules:
 * - contacts: Array of contact objects (using addContactSchema)
 * - Must contain at least one contact
 *
 * This schema reuses addContactSchema for consistency across
 * single and batch contact operations.
 */
export const addContactsBatchSchema = z.object({
  contacts: z.array(addContactSchema).min(1, "At least one contact is required"),
})

/**
 * Retry Failed Deliveries Schema
 *
 * Validates POST /api/campaigns/:id/retry request body
 *
 * Rules:
 * - deliveryIds: Optional array of delivery IDs to retry
 * - If omitted, retries all failed deliveries for the campaign
 * - If provided, only retries the specified failed deliveries
 */
export const retryFailedSchema = z.object({
  deliveryIds: z.array(z.string()).optional(),
})

/**
 * TypeScript Types from Schemas
 *
 * Zod's z.infer utility extracts TypeScript types from schemas.
 * This ensures request body types match validation schemas automatically.
 *
 * Benefits:
 * - Single source of truth for validation and types
 * - No type/validation drift
 * - Automatic updates when schemas change
 */
export type CreateCampaignInput = z.infer<typeof createCampaignSchema>
export type AddContactInput = z.infer<typeof addContactSchema>
export type RetryFailedInput = z.infer<typeof retryFailedSchema>
