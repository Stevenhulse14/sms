/**
 * Job Queue
 *
 * Simple in-memory job queue for async campaign processing.
 * Processes jobs sequentially in the background.
 *
 * Architecture Decision: Using in-memory queue for MVP simplicity.
 * Production version should use BullMQ with Redis for:
 * - Horizontal scaling
 * - Job persistence
 * - Retry logic
 * - Priority queues
 */

import { processCampaignJob } from "../services/job-processor.js";
import { prisma } from "../db.js";

interface QueuedJob {
  jobId: string;
  campaignId: string;
  idempotencyKey?: string;
}

class JobQueue {
  private queue: QueuedJob[] = [];
  private processing = false;

  /**
   * Add a job to the queue
   */
  async enqueue(jobId: string, campaignId: string, idempotencyKey?: string): Promise<void> {
    this.queue.push({ jobId, campaignId, idempotencyKey });
    
    // Start processing if not already running
    if (!this.processing) {
      this.process();
    }
  }

  /**
   * Process jobs from the queue
   */
  private async process(): Promise<void> {
    if (this.processing || this.queue.length === 0) {
      return;
    }

    this.processing = true;

    while (this.queue.length > 0) {
      const job = this.queue.shift();
      if (!job) break;

      try {
        // Update job status to PROCESSING
        await prisma.job.update({
          where: { id: job.jobId },
          data: {
            status: "PROCESSING",
            startedAt: new Date(),
          },
        });

        // Process the job
        await processCampaignJob(job.jobId, job.campaignId, job.idempotencyKey);
      } catch (error: any) {
        // Mark job as failed
        await prisma.job.update({
          where: { id: job.jobId },
          data: {
            status: "FAILED",
            errorMessage: error.message || "Unknown error",
            completedAt: new Date(),
          },
        });
      }
    }

    this.processing = false;
  }

  /**
   * Get queue status
   */
  getStatus(): { queueLength: number; processing: boolean } {
    return {
      queueLength: this.queue.length,
      processing: this.processing,
    };
  }
}

// Singleton instance
export const jobQueue = new JobQueue();

