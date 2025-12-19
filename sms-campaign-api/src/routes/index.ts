/**
 * API Routes Index
 *
 * This file serves as the central router that aggregates all API routes.
 * It mounts sub-routers for different resource types under /api.
 *
 * Current structure:
 * - /api/campaigns -> Campaign management routes
 *
 * Future expansion could include:
 * - /api/users -> User authentication routes
 * - /api/analytics -> Analytics and reporting routes
 * - /api/webhooks -> Third-party webhook handlers
 */

import { Router } from "express";
import { campaignsRouter } from "./campaigns.routes.js";
import { optOutRouter } from "./opt-out.routes.js";
import { jobsRouter } from "./jobs.routes.js";

// Create main API router
export const routes = Router();

// Mount campaign routes under /api/campaigns
routes.use("/campaigns", campaignsRouter);

// Mount opt-out routes under /api/opt-out
routes.use("/opt-out", optOutRouter);

// Mount jobs routes under /api/jobs
routes.use("/jobs", jobsRouter);
