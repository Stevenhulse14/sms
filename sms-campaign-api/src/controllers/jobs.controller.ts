/**
 * Jobs Controllers
 *
 * Handles HTTP request/response logic for job status tracking.
 */

import type { RequestHandler } from "express";
import * as service from "../services/jobs.service.js";

/**
 * Get Job Status Controller
 * Handles GET /api/jobs/:jobId
 * Returns current status of an async job
 */
export const getJobStatus: RequestHandler = async (req, res, next) => {
  try {
    const job = await service.getJobStatus(req.params.jobId);
    res.json(job);
  } catch (error) {
    next(error);
  }
};

/**
 * Get Campaign Jobs Controller
 * Handles GET /api/campaigns/:campaignId/jobs
 * Returns all jobs for a campaign
 */
export const getCampaignJobs: RequestHandler = async (req, res, next) => {
  try {
    const jobs = await service.getCampaignJobs(req.params.campaignId);
    res.json(jobs);
  } catch (error) {
    next(error);
  }
};

