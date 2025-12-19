/**
 * Opt-Out Routes
 *
 * Handles opt-out functionality for contacts.
 * Allows recipients to opt out of receiving further SMS messages.
 *
 * Route Structure:
 * - POST /api/opt-out -> Opt out a phone number
 * - POST /api/opt-in  -> Opt back in (optional feature)
 *
 * Legal Compliance:
 * - Required by TCPA (US), GDPR (EU), and similar regulations
 * - Recipients must be able to opt out easily
 * - Opt-out requests must be honored immediately
 */

import { Router } from "express"
import { validateBody } from "../middleware/validate.js"
import * as controller from "../controllers/opt-out.controller.js"
import { optOutSchema } from "../schemas/opt-out.schemas.js"

export const optOutRouter = Router()

/**
 * Opt Out Endpoint
 * POST /api/opt-out
 * Body: { phone: string }
 * 
 * Opts out a phone number from all campaigns.
 * Sets isOptedOut = true for all contacts with this phone number.
 * 
 * Returns: { message, optedOutCount }
 */
optOutRouter.post("/", validateBody(optOutSchema), controller.optOut)

/**
 * Opt In Endpoint (Optional)
 * POST /api/opt-in
 * Body: { phone: string }
 * 
 * Allows a previously opted-out number to opt back in.
 * Sets isOptedOut = false for all contacts with this phone number.
 * 
 * Returns: { message, optedInCount }
 */
optOutRouter.post("/in", validateBody(optOutSchema), controller.optIn)

