/**
 * Campaign Routes
 *
 * Defines all HTTP endpoints for campaign management.
 * Each route maps to a controller function that handles the business logic.
 *
 * Route Structure:
 * - POST   /api/campaigns              -> Create a new campaign
 * - GET    /api/campaigns              -> List all campaigns
 * - GET    /api/campaigns/:id          -> Get single campaign details
 * - POST   /api/campaigns/:id/contacts -> Add one contact to campaign
 * - POST   /api/campaigns/:id/contacts/batch -> Bulk import contacts
 * - GET    /api/campaigns/:id/contacts -> List campaign contacts
 * - POST   /api/campaigns/:id/send     -> Execute campaign send
 * - GET    /api/campaigns/:id/stats    -> Get campaign statistics
 * - GET    /api/campaigns/:id/deliveries -> Get delivery records
 *
 * Architecture Decision: Validation happens via middleware (validateBody)
 * before reaching the controller, ensuring clean separation of concerns.
 */

import { Router } from "express";
import { validateBody } from "../middleware/validate.js";
import { sendCampaignRateLimiter } from "../middleware/rate-limit.js";
import * as controller from "../controllers/campaigns.controller.js";
import {
  createCampaignSchema,
  addContactSchema,
  addContactsBatchSchema,
  retryFailedSchema,
} from "../schemas/campaigns.schemas.js";

export const campaignsRouter = Router();

// Campaign CRUD operations

/**
 * Create Campaign
 * POST /api/campaigns
 * Body: { name: string, messageTemplate: string }
 * Returns: Campaign object with ID
 */
campaignsRouter.post(
  "/",
  validateBody(createCampaignSchema),
  controller.createCampaign
);

/**
 * List All Campaigns
 * GET /api/campaigns
 * Returns: Array of campaigns with contact/delivery counts
 */
campaignsRouter.get("/", controller.getAllCampaigns);

/**
 * Get Campaign by ID
 * GET /api/campaigns/:campaignId
 * Returns: Campaign object with counts, or 404 if not found
 */
campaignsRouter.get("/:campaignId", controller.getCampaign);

// Contact management

/**
 * Add Single Contact
 * POST /api/campaigns/:campaignId/contacts
 * Body: { phone: string, firstName?: string }
 * Returns: Created contact object
 * Errors: 400 (invalid phone), 404 (campaign not found), 409 (duplicate phone)
 */
campaignsRouter.post(
  "/:campaignId/contacts",
  validateBody(addContactSchema),
  controller.addContact
);

/**
 * Batch Import Contacts
 * POST /api/campaigns/:campaignId/contacts/batch
 * Body: { contacts: [{ phone: string, firstName?: string }] }
 * Returns: { total, successCount, failedCount, success[], failed[] }
 * Note: Partial success is possible - some contacts may fail validation
 */
campaignsRouter.post(
  "/:campaignId/contacts/batch",
  validateBody(addContactsBatchSchema),
  controller.addContactsBatch
);

/**
 * List Campaign Contacts
 * GET /api/campaigns/:campaignId/contacts
 * Returns: Array of contacts for the campaign
 */
campaignsRouter.get("/:campaignId/contacts", controller.getContacts);

// Campaign execution

/**
 * Send Campaign
 * POST /api/campaigns/:campaignId/send
 * Triggers SMS sends to all contacts in the campaign
 * Returns: { campaignId, total, sent, failed, deliveries[] }
 * Errors: 400 (no contacts), 404 (campaign not found), 429 (rate limit exceeded)
 *
 * Rate Limited: 10 requests per hour per IP (stricter than general API limit)
 */
campaignsRouter.post(
  "/:campaignId/send",
  sendCampaignRateLimiter,
  controller.sendCampaign
);

/**
 * Retry Failed Messages
 * POST /api/campaigns/:campaignId/retry
 * Retries sending to contacts that previously failed
 * Body: { deliveryIds?: string[] } - Optional array of delivery IDs to retry
 * Returns: { campaignId, totalRetried, retriedSent, retriedFailed, deliveries[] }
 * Errors: 400 (no failed deliveries), 404 (campaign not found)
 *
 * If deliveryIds omitted, retries all failed deliveries for the campaign
 */
campaignsRouter.post(
  "/:campaignId/retry",
  validateBody(retryFailedSchema),
  controller.retryFailedMessages
);

// Reporting

/**
 * Get Campaign Statistics
 * GET /api/campaigns/:campaignId/stats
 * Returns: { totalContacts, sent, failed, successRate }
 */
campaignsRouter.get("/:campaignId/stats", controller.getCampaignStats);

/**
 * Get Delivery Records
 * GET /api/campaigns/:campaignId/deliveries
 * Returns: Array of delivery records with contact details
 */
campaignsRouter.get("/:campaignId/deliveries", controller.getDeliveries);

/**
 * Get Campaign Jobs
 * GET /api/campaigns/:campaignId/jobs
 * Returns: Array of async jobs for this campaign
 */
campaignsRouter.get("/:campaignId/jobs", controller.getCampaignJobs);
