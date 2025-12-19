/**
 * Jobs Routes
 *
 * Handles job status tracking endpoints.
 *
 * Route Structure:
 * - GET /api/jobs/:jobId -> Get job status
 * - GET /api/campaigns/:campaignId/jobs -> Get all jobs for a campaign
 */

import { Router } from "express";
import * as controller from "../controllers/jobs.controller.js";

export const jobsRouter = Router();

/**
 * Get Job Status
 * GET /api/jobs/:jobId
 * Returns current status, progress, and result of an async job
 */
jobsRouter.get("/:jobId", controller.getJobStatus);

