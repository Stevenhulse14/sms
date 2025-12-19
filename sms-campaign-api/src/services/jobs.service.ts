/**
 * Jobs Service
 *
 * Contains business logic for job status tracking.
 */

import { prisma } from "../db.js";
import { ApiError } from "../middleware/errors.js";

/**
 * Get Job Status
 *
 * Retrieves the current status of an async job.
 *
 * @param jobId - Job identifier
 * @returns Job status with progress and result
 * @throws ApiError 404 if job not found
 */
export async function getJobStatus(jobId: string) {
  const job = await prisma.job.findUnique({
    where: { id: jobId },
    include: {
      campaign: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  if (!job) {
    throw new ApiError(404, "Job not found");
  }

  return {
    id: job.id,
    campaignId: job.campaignId,
    campaignName: job.campaign.name,
    status: job.status,
    progress: job.progress,
    totalContacts: job.totalContacts,
    processedContacts: job.processedContacts,
    result: job.result ? JSON.parse(job.result) : null,
    errorMessage: job.errorMessage,
    createdAt: job.createdAt,
    startedAt: job.startedAt,
    completedAt: job.completedAt,
  };
}

/**
 * Get Campaign Jobs
 *
 * Retrieves jobs for a campaign with pagination support.
 *
 * @param campaignId - Campaign identifier
 * @param limit - Maximum number of jobs to return (default: 50, max: 100)
 * @param cursor - Cursor for pagination (job ID)
 * @returns Paginated jobs for the campaign
 * @throws ApiError 404 if campaign not found
 */
export async function getCampaignJobs(
  campaignId: string,
  limit: number = 50,
  cursor?: string
) {
  // Verify campaign exists
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
  });

  if (!campaign) {
    throw new ApiError(404, "Campaign not found");
  }

  // Clamp limit between 1 and 100
  const take = Math.min(Math.max(limit, 1), 100);

  // Build where clause with cursor
  const where: any = { campaignId };
  if (cursor) {
    where.id = { lt: cursor }; // Cursor-based pagination
  }

  // Fetch one extra to check if there are more
  const jobs = await prisma.job.findMany({
    where,
    take: take + 1,
    orderBy: { createdAt: "desc" },
  });

  // Check if there are more results
  const hasMore = jobs.length > take;
  const results = hasMore ? jobs.slice(0, take) : jobs;
  const nextCursor = hasMore ? results[results.length - 1].id : null;

  return {
    data: results.map((job) => ({
      id: job.id,
      campaignId: job.campaignId,
      status: job.status,
      progress: job.progress,
      totalContacts: job.totalContacts,
      processedContacts: job.processedContacts,
      createdAt: job.createdAt,
      startedAt: job.startedAt,
      completedAt: job.completedAt,
    })),
    nextCursor,
    hasMore,
    total: results.length,
  };
}

