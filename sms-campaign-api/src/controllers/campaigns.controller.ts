/**
 * Campaign Controllers
 *
 * Controllers handle HTTP request/response logic and delegate business logic
 * to service functions. They are responsible for:
 * 1. Extracting data from req object (body, params, query)
 * 2. Calling appropriate service functions
 * 3. Formatting responses
 * 4. Passing errors to error handling middleware
 *
 * Architecture Decision: Controllers are thin and don't contain business logic.
 * All data manipulation and validation happens in services and middleware.
 */

import type { RequestHandler } from "express";
import * as service from "../services/campaigns.service.js";
import * as jobsService from "../services/jobs.service.js";
import { ApiError } from "../middleware/errors.js";

/**
 * Create Campaign Controller
 * Handles POST /api/campaigns
 * Validated body contains: { name, messageTemplate }
 */
export const createCampaign: RequestHandler = async (req, res, next) => {
  try {
    const campaign = await service.createCampaign(req.body);
    res.status(201).json(campaign); // 201 Created
  } catch (error) {
    next(error); // Pass to error handler middleware
  }
};

/**
 * Get All Campaigns Controller
 * Handles GET /api/campaigns
 * Returns campaigns sorted by creation date (newest first)
 */
export const getAllCampaigns: RequestHandler = async (_req, res, next) => {
  try {
    const campaigns = await service.getAllCampaigns();
    res.json(campaigns);
  } catch (error) {
    next(error);
  }
};

/**
 * Get Single Campaign Controller
 * Handles GET /api/campaigns/:campaignId
 * Returns 404 if campaign doesn't exist
 */
export const getCampaign: RequestHandler = async (req, res, next) => {
  try {
    const campaign = await service.getCampaignById(req.params.campaignId);
    if (!campaign) {
      throw new ApiError(404, "Campaign not found");
    }
    res.json(campaign);
  } catch (error) {
    next(error);
  }
};

/**
 * Add Single Contact Controller
 * Handles POST /api/campaigns/:campaignId/contacts
 * Validated body contains: { phone, firstName? }
 */
export const addContact: RequestHandler = async (req, res, next) => {
  try {
    const contact = await service.addContact(req.params.campaignId, req.body);
    res.status(201).json(contact); // 201 Created
  } catch (error) {
    next(error);
  }
};

/**
 * Batch Add Contacts Controller
 * Handles POST /api/campaigns/:campaignId/contacts/batch
 * Processes multiple contacts with partial failure support
 * Returns success and failure arrays
 */
export const addContactsBatch: RequestHandler = async (req, res, next) => {
  try {
    const result = await service.addContactsBatch(
      req.params.campaignId,
      req.body.contacts
    );
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * Get Campaign Contacts Controller
 * Handles GET /api/campaigns/:campaignId/contacts
 * Returns all contacts for a specific campaign
 */
export const getContacts: RequestHandler = async (req, res, next) => {
  try {
    const contacts = await service.getContactsByCampaign(req.params.campaignId);
    res.json(contacts);
  } catch (error) {
    next(error);
  }
};

/**
 * Send Campaign Controller
 * Handles POST /api/campaigns/:campaignId/send
 * Triggers SMS delivery simulation for all campaign contacts
 *
 * Supports idempotency via Idempotency-Key header:
 * - If header is present, checks for existing batch with same key
 * - Returns cached result if batch exists (prevents duplicate sends)
 * - Creates new batch and sends if key doesn't exist
 */
export const sendCampaign: RequestHandler = async (req, res, next) => {
  try {
    // Extract idempotency key from header (case-insensitive)
    // Check multiple header name variations
    const idempotencyKey =
      req.headers["idempotency-key"] ||
      req.headers["Idempotency-Key"] ||
      req.headers["idempotencykey"];

    const keyValue =
      typeof idempotencyKey === "string" ? idempotencyKey : undefined;

    // Debug logging (remove in production)
    if (process.env.NODE_ENV === "development") {
      console.log(
        `[Send Campaign] Campaign: ${req.params.campaignId}, Idempotency Key: ${
          keyValue || "none"
        }`
      );
    }

    const result = await service.sendCampaign(req.params.campaignId, keyValue);

    // Add idempotency key to response headers if used
    if (keyValue) {
      res.setHeader("Idempotency-Key", keyValue);
    }

    res.json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * Get Campaign Statistics Controller
 * Handles GET /api/campaigns/:campaignId/stats
 * Returns aggregated stats: total, sent, failed, success rate
 */
export const getCampaignStats: RequestHandler = async (req, res, next) => {
  try {
    const stats = await service.getCampaignStats(req.params.campaignId);
    res.json(stats);
  } catch (error) {
    next(error);
  }
};

/**
 * Get Deliveries Controller
 * Handles GET /api/campaigns/:campaignId/deliveries
 * Returns paginated delivery records with contact information
 * Query params: ?limit=50&cursor=abc123
 */
export const getDeliveries: RequestHandler = async (req, res, next) => {
  try {
    const limit = req.query.limit
      ? parseInt(req.query.limit as string, 10)
      : 50;
    const cursor = req.query.cursor as string | undefined;
    const result = await service.getDeliveriesByCampaign(
      req.params.campaignId,
      limit,
      cursor
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * Retry Failed Messages Controller
 * Handles POST /api/campaigns/:campaignId/retry
 * Retries sending to contacts that previously failed
 */
export const retryFailedMessages: RequestHandler = async (req, res, next) => {
  try {
    const result = await service.retryFailedMessages(
      req.params.campaignId,
      req.body.deliveryIds
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * Get Campaign Jobs Controller
 * Handles GET /api/campaigns/:campaignId/jobs
 * Returns paginated async jobs for a campaign
 * Query params: ?limit=50&cursor=abc123
 */
export const getCampaignJobs: RequestHandler = async (req, res, next) => {
  try {
    const limit = req.query.limit
      ? parseInt(req.query.limit as string, 10)
      : 50;
    const cursor = req.query.cursor as string | undefined;
    const result = await jobsService.getCampaignJobs(
      req.params.campaignId,
      limit,
      cursor
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
};
