/**
 * Job Processor
 *
 * Processes async campaign send jobs.
 * This is called by the job queue to actually execute campaign sends.
 */

import { prisma } from "../db.js";
import { sendCampaignSync } from "./campaigns.service.js";

/**
 * Process a campaign send job
 *
 * This function performs the actual campaign send operation
 * and updates the job status and progress.
 *
 * @param jobId - Job ID to process
 * @param campaignId - Campaign to send
 * @param idempotencyKey - Optional idempotency key
 */
export async function processCampaignJob(
  jobId: string,
  campaignId: string,
  idempotencyKey?: string
): Promise<void> {
  try {
    // Get campaign with contacts to determine total
    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId },
      include: { contacts: true },
    });

    if (!campaign) {
      throw new Error("Campaign not found");
    }

    // Update job with total contacts
    const totalContacts = campaign.contacts.filter((c) => !c.isOptedOut).length;
    await prisma.job.update({
      where: { id: jobId },
      data: { totalContacts },
    });

    // Process the campaign send synchronously
    // In production, this could be broken into smaller chunks
    // and progress updated incrementally
    const result = await sendCampaignSync(campaignId, idempotencyKey, jobId);

    // Update job as completed
    await prisma.job.update({
      where: { id: jobId },
      data: {
        status: "COMPLETED",
        result: JSON.stringify(result),
        progress: 100,
        processedContacts: totalContacts,
        completedAt: new Date(),
      },
    });
  } catch (error: any) {
    // Update job as failed
    await prisma.job.update({
      where: { id: jobId },
      data: {
        status: "FAILED",
        errorMessage: error.message || "Unknown error",
        completedAt: new Date(),
      },
    });
    throw error;
  }
}

