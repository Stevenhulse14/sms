/**
 * Campaign Service
 *
 * Contains all business logic for campaign management operations.
 * Services interact with the database and utility libraries to:
 * - Validate business rules
 * - Perform complex operations
 * - Coordinate multiple database queries
 *
 * Architecture Decision: Services throw ApiErrors for expected error conditions
 * (404, 400, 409) which are caught by controllers and formatted by error middleware.
 */

import { prisma } from "../db.js";
import { normalizePhone, validatePhone } from "../lib/phone.js";
import { renderTemplate } from "../lib/template.js";
import { simulateDelivery } from "../lib/random.js";
import { calculateSegments } from "../lib/segmentation.js";
import { ApiError } from "../middleware/errors.js";
import type {
  CreateCampaignInput,
  AddContactInput,
} from "../schemas/campaigns.schemas.js";

/**
 * Create Campaign
 *
 * Creates a new SMS campaign with a name and message template.
 * The template can include {first_name} placeholder for personalization.
 *
 * @param data - Campaign name and message template
 * @returns Created campaign object with generated ID
 */
export async function createCampaign(data: CreateCampaignInput) {
  return await prisma.campaign.create({
    data: {
      name: data.name,
      messageTemplate: data.messageTemplate,
    },
  });
}

/**
 * Get All Campaigns
 *
 * Retrieves all campaigns ordered by creation date (newest first).
 * Includes counts of contacts and deliveries for quick overview.
 *
 * @returns Array of campaigns with relationship counts
 */
export async function getAllCampaigns() {
  return await prisma.campaign.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { contacts: true, deliveries: true },
      },
    },
  });
}

/**
 * Get Campaign by ID
 *
 * Retrieves a single campaign with relationship counts.
 *
 * @param campaignId - Campaign unique identifier
 * @returns Campaign object or null if not found
 */
export async function getCampaignById(campaignId: string) {
  return await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: {
      _count: {
        select: { contacts: true, deliveries: true },
      },
    },
  });
}

/**
 * Add Single Contact to Campaign
 *
 * Validates phone number, normalizes to E.164 format, and creates contact.
 * Enforces unique constraint: one phone number per campaign.
 *
 * @param campaignId - Target campaign ID
 * @param data - Contact phone and optional first name
 * @returns Created contact object
 * @throws ApiError 404 if campaign not found
 * @throws ApiError 400 if phone number invalid
 * @throws ApiError 409 if phone already exists in campaign
 */
export async function addContact(campaignId: string, data: AddContactInput) {
  // Verify campaign exists before attempting to add contact
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
  });

  if (!campaign) {
    throw new ApiError(404, "Campaign not found");
  }

  // Validate phone number format using libphonenumber-js
  if (!validatePhone(data.phone)) {
    throw new ApiError(400, "Invalid phone number format");
  }

  // Normalize phone to E.164 format (e.g., +15551234567)
  // This ensures consistent storage and comparison
  const phoneE164 = normalizePhone(data.phone);
  if (!phoneE164) {
    throw new ApiError(400, "Unable to normalize phone number");
  }

  // Create contact record
  // Database unique constraint (campaignId + phoneE164) prevents duplicates
  try {
    return await prisma.contact.create({
      data: {
        campaignId,
        firstName: data.firstName,
        phoneE164,
      },
    });
  } catch (error: any) {
    // P2002 is Prisma's unique constraint violation error code
    if (error.code === "P2002") {
      throw new ApiError(409, "Phone number already exists for this campaign");
    }
    throw error;
  }
}

/**
 * Batch Add Contacts to Campaign
 *
 * Processes multiple contacts with partial failure support.
 * Each contact is validated and added individually, allowing
 * some to succeed while others fail validation.
 *
 * This is a production-ready pattern for bulk imports where
 * you want to provide detailed feedback about failures.
 *
 * @param campaignId - Target campaign ID
 * @param contacts - Array of contacts to import
 * @returns Summary object with success/failed arrays
 * @throws ApiError 404 if campaign not found
 */
export async function addContactsBatch(
  campaignId: string,
  contacts: AddContactInput[]
) {
  // Verify campaign exists before processing any contacts
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
  });

  if (!campaign) {
    throw new ApiError(404, "Campaign not found");
  }

  // Track results for detailed response
  const results = {
    success: [] as any[],
    failed: [] as any[],
  };

  // Process each contact individually
  // Architecture Decision: Not using Promise.all to maintain order
  // and provide sequential error handling
  for (const contact of contacts) {
    try {
      // Validate phone format
      if (!validatePhone(contact.phone)) {
        results.failed.push({
          phone: contact.phone,
          error: "Invalid phone number format",
        });
        continue; // Skip to next contact
      }

      // Normalize to E.164 format
      const phoneE164 = normalizePhone(contact.phone);
      if (!phoneE164) {
        results.failed.push({
          phone: contact.phone,
          error: "Unable to normalize phone number",
        });
        continue;
      }

      // Attempt to create contact
      const created = await prisma.contact.create({
        data: {
          campaignId,
          firstName: contact.firstName,
          phoneE164,
        },
      });

      results.success.push(created);
    } catch (error: any) {
      // Handle duplicate phone numbers gracefully
      if (error.code === "P2002") {
        results.failed.push({
          phone: contact.phone,
          error: "Phone number already exists for this campaign",
        });
      } else {
        // Catch-all for unexpected errors
        results.failed.push({
          phone: contact.phone,
          error: error.message || "Unknown error",
        });
      }
    }
  }

  // Return comprehensive summary
  return {
    total: contacts.length,
    successCount: results.success.length,
    failedCount: results.failed.length,
    success: results.success,
    failed: results.failed,
  };
}

/**
 * Get Contacts by Campaign
 *
 * Retrieves contacts for a specific campaign with pagination support.
 *
 * @param campaignId - Campaign identifier
 * @param limit - Maximum number of contacts to return (default: 50, max: 100)
 * @param cursor - Cursor for pagination (contact ID)
 * @returns Paginated contacts with next cursor
 * @throws ApiError 404 if campaign not found
 */
export async function getContactsByCampaign(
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
    where.id = { lt: cursor }; // Cursor-based pagination (less than cursor ID)
  }

  // Fetch one extra to check if there are more
  const contacts = await prisma.contact.findMany({
    where,
    take: take + 1,
    orderBy: { createdAt: "desc" },
  });

  // Check if there are more results
  const hasMore = contacts.length > take;
  const results = hasMore ? contacts.slice(0, take) : contacts;
  const nextCursor = hasMore ? results[results.length - 1].id : null;

  return {
    data: results,
    nextCursor,
    hasMore,
    total: results.length,
  };
}

/**
 * Send Campaign (Async - Queues a Job)
 *
 * Creates an async job and returns immediately with job ID.
 * The actual sending happens in the background via job queue.
 *
 * @param campaignId - Campaign to send
 * @param idempotencyKey - Optional idempotency key from Idempotency-Key header
 * @returns Job ID and status
 * @throws ApiError 404 if campaign not found
 * @throws ApiError 400 if campaign has no contacts
 */
export async function sendCampaign(
  campaignId: string,
  idempotencyKey?: string
) {
  // Verify campaign exists
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: { contacts: true },
  });

  if (!campaign) {
    throw new ApiError(404, "Campaign not found");
  }

  // Prevent sending to empty campaign
  if (campaign.contacts.length === 0) {
    throw new ApiError(400, "Campaign has no contacts");
  }

  // Check for existing job with same idempotency key
  if (idempotencyKey) {
    const existingJob = await prisma.job.findFirst({
      where: {
        campaignId,
        idempotencyKey,
        status: { in: ["PENDING", "PROCESSING", "COMPLETED"] },
      },
      orderBy: { createdAt: "desc" },
    });

    if (existingJob) {
      return {
        jobId: existingJob.id,
        status: existingJob.status,
        message: "Job already exists for this idempotency key",
      };
    }
  }

  // Create job record
  const job = await prisma.job.create({
    data: {
      campaignId,
      idempotencyKey,
      status: "PENDING",
      totalContacts: campaign.contacts.filter((c) => !c.isOptedOut).length,
    },
  });

  // Enqueue job for processing
  const { jobQueue } = await import("../lib/job-queue.js");
  await jobQueue.enqueue(job.id, campaignId, idempotencyKey);

  return {
    jobId: job.id,
    status: "PENDING",
    message: "Campaign send job queued",
  };
}

/**
 * Send Campaign Sync (Internal - Used by Job Processor)
 *
 * Executes the campaign by sending SMS to all contacts synchronously.
 * This is called by the job processor to actually perform the send.
 *
 * @param campaignId - Campaign to send
 * @param idempotencyKey - Optional idempotency key
 * @param jobId - Optional job ID for progress tracking
 * @returns Summary with sent/failed counts and all delivery records
 */
export async function sendCampaignSync(
  campaignId: string,
  idempotencyKey?: string,
  jobId?: string
) {
  // Fetch campaign with all contacts in one query for efficiency
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: { contacts: true },
  });

  if (!campaign) {
    throw new ApiError(404, "Campaign not found");
  }

  // Prevent sending to empty campaign
  if (campaign.contacts.length === 0) {
    throw new ApiError(400, "Campaign has no contacts");
  }

  // If idempotency key is provided, check for existing batch
  if (idempotencyKey) {
    const existingBatch = await prisma.sendBatch.findUnique({
      where: {
        campaignId_idempotencyKey: {
          campaignId,
          idempotencyKey,
        },
      },
      include: {
        deliveries: {
          include: {
            contact: {
              select: {
                firstName: true,
                phoneE164: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (existingBatch) {
      // Update job if it exists
      if (jobId) {
        await prisma.job.update({
          where: { id: jobId },
          data: {
            status: "COMPLETED",
            result: JSON.stringify({
              campaignId: campaign.id,
              campaignName: campaign.name,
              total: existingBatch.total,
              sent: existingBatch.sent,
              failed: existingBatch.failed,
              deliveries: existingBatch.deliveries,
              idempotent: true,
            }),
            progress: 100,
            processedContacts: existingBatch.total,
            completedAt: new Date(),
          },
        });
      }

      // Return cached result from previous send
      return {
        campaignId: campaign.id,
        campaignName: campaign.name,
        total: existingBatch.total,
        sent: existingBatch.sent,
        failed: existingBatch.failed,
        deliveries: existingBatch.deliveries,
        idempotent: true, // Indicate this is a cached result
      };
    }
  }

  // No existing batch found, proceed with sending
  const deliveries: Awaited<ReturnType<typeof prisma.delivery.create>>[] = [];
  let sentCount = 0;
  let failedCount = 0;

  // Create send batch if idempotency key is provided
  let sendBatchId: string | undefined;
  if (idempotencyKey) {
    const sendBatch = await prisma.sendBatch.create({
      data: {
        campaignId: campaign.id,
        idempotencyKey,
        status: "COMPLETED",
        result: "{}", // Will be updated after sending
        total: campaign.contacts.length,
        sent: 0,
        failed: 0,
      },
    });
    sendBatchId = sendBatch.id;
  }

  // Process each contact sequentially
  // Production version would batch this or use a queue
  for (const contact of campaign.contacts) {
    // Skip opted-out contacts (legal compliance requirement)
    if (contact.isOptedOut) {
      continue; // Don't send to opted-out contacts
    }

    // Render personalized message by replacing {first_name} placeholder
    const renderedMessage = renderTemplate(campaign.messageTemplate, {
      firstName: contact.firstName,
    });

    // Calculate SMS segmentation (GSM-7 vs Unicode, segment count)
    const segmentInfo = calculateSegments(renderedMessage);

    // Simulate SMS delivery with 7% failure rate
    // In production, this would call a real SMS provider API (Twilio, etc.)
    const deliveryResult = simulateDelivery();

    // Create permanent delivery record for tracking and analytics
    const delivery = await prisma.delivery.create({
      data: {
        campaignId: campaign.id,
        contactId: contact.id,
        sendBatchId, // Link to send batch if idempotency is used
        status: deliveryResult.status,
        renderedMessage,
        errorMessage: deliveryResult.errorMessage,
        encoding: segmentInfo.encoding,
        segmentCount: segmentInfo.segmentCount,
        charactersUsed: segmentInfo.charactersUsed,
      },
    });

    deliveries.push(delivery);

    // Track success/failure counts for response summary
    if (deliveryResult.status === "SENT") {
      sentCount++;
    } else {
      failedCount++;
    }
  }

  // Build result object
  const result = {
    campaignId: campaign.id,
    campaignName: campaign.name,
    total: campaign.contacts.length,
    sent: sentCount,
    failed: failedCount,
    deliveries,
  };

  // Update send batch with final result if idempotency was used
  if (sendBatchId) {
    await prisma.sendBatch.update({
      where: { id: sendBatchId },
      data: {
        status: "COMPLETED",
        result: JSON.stringify(result),
        sent: sentCount,
        failed: failedCount,
      },
    });
  }

  return result;
}

/**
 * Get Campaign Statistics
 *
 * Calculates aggregated statistics for campaign performance.
 * Queries delivery records to determine success rate.
 *
 * @param campaignId - Campaign to analyze
 * @returns Stats object with counts and calculated success rate
 * @throws ApiError 404 if campaign not found
 */
export async function getCampaignStats(campaignId: string) {
  // Verify campaign exists
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
  });

  if (!campaign) {
    throw new ApiError(404, "Campaign not found");
  }

  // Get total contacts count
  const totalContacts = await prisma.contact.count({
    where: { campaignId },
  });

  // Count successful deliveries
  const sentCount = await prisma.delivery.count({
    where: { campaignId, status: "SENT" },
  });

  // Count failed deliveries
  const failedCount = await prisma.delivery.count({
    where: { campaignId, status: "FAILED" },
  });

  // Get segment statistics from deliveries
  const deliveries = await prisma.delivery.findMany({
    where: { campaignId },
    select: {
      segmentCount: true,
      encoding: true,
      charactersUsed: true,
    },
  });

  // Calculate segment statistics
  const totalSegments = deliveries.reduce(
    (sum, d) => sum + (d.segmentCount || 0),
    0
  );
  const avgSegmentsPerMessage =
    deliveries.length > 0
      ? (totalSegments / deliveries.length).toFixed(2)
      : "0";

  // Count encoding types
  const gsm7Count = deliveries.filter((d) => d.encoding === "GSM-7").length;
  const unicodeCount = deliveries.filter(
    (d) => d.encoding === "UNICODE"
  ).length;

  // Calculate average characters per message
  const totalCharacters = deliveries.reduce(
    (sum, d) => sum + (d.charactersUsed || 0),
    0
  );
  const avgCharactersPerMessage =
    deliveries.length > 0
      ? (totalCharacters / deliveries.length).toFixed(1)
      : "0";

  // Calculate success rate percentage
  return {
    campaignId,
    campaignName: campaign.name,
    totalContacts,
    sent: sentCount,
    failed: failedCount,
    successRate:
      totalContacts > 0
        ? ((sentCount / totalContacts) * 100).toFixed(2) + "%"
        : "0%",
    // Segment statistics
    totalSegments,
    avgSegmentsPerMessage: parseFloat(avgSegmentsPerMessage),
    encodingBreakdown: {
      gsm7: gsm7Count,
      unicode: unicodeCount,
    },
    avgCharactersPerMessage: parseFloat(avgCharactersPerMessage),
  };
}

/**
 * Get Deliveries by Campaign
 *
 * Retrieves delivery records for a campaign with pagination support.
 * Useful for debugging failures and auditing sent messages.
 *
 * @param campaignId - Campaign identifier
 * @param limit - Maximum number of deliveries to return (default: 50, max: 100)
 * @param cursor - Cursor for pagination (delivery ID)
 * @returns Paginated deliveries with contact details
 * @throws ApiError 404 if campaign not found
 */
export async function getDeliveriesByCampaign(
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
  const deliveries = await prisma.delivery.findMany({
    where,
    take: take + 1,
    include: {
      contact: {
        select: {
          firstName: true,
          phoneE164: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Check if there are more results
  const hasMore = deliveries.length > take;
  const results = hasMore ? deliveries.slice(0, take) : deliveries;
  const nextCursor = hasMore ? results[results.length - 1].id : null;

  return {
    data: results,
    nextCursor,
    hasMore,
    total: results.length,
  };
}

/**
 * Retry Failed Messages
 *
 * Retries sending SMS to contacts that previously failed.
 * Can retry specific deliveries by ID or all failed deliveries for a campaign.
 *
 * How it works:
 * 1. Finds failed deliveries (by IDs or all failed for campaign)
 * 2. Gets the contact and campaign for each failed delivery
 * 3. Re-simulates delivery (creates new delivery record)
 * 4. Returns summary of retry results
 *
 * @param campaignId - Campaign identifier
 * @param deliveryIds - Optional array of specific delivery IDs to retry
 * @returns Summary with retried counts and new delivery records
 * @throws ApiError 404 if campaign not found
 * @throws ApiError 400 if no failed deliveries found
 */
export async function retryFailedMessages(
  campaignId: string,
  deliveryIds?: string[]
) {
  // Verify campaign exists
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
  });

  if (!campaign) {
    throw new ApiError(404, "Campaign not found");
  }

  // Find failed deliveries to retry
  const whereClause: any = {
    campaignId,
    status: "FAILED",
  };

  // If specific delivery IDs provided, filter by them
  if (deliveryIds && deliveryIds.length > 0) {
    whereClause.id = { in: deliveryIds };
  }

  const failedDeliveries = await prisma.delivery.findMany({
    where: whereClause,
    include: {
      contact: true,
    },
  });

  if (failedDeliveries.length === 0) {
    throw new ApiError(400, "No failed deliveries found to retry");
  }

  const retriedDeliveries: Awaited<
    ReturnType<typeof prisma.delivery.create>
  >[] = [];
  let retriedSent = 0;
  let retriedFailed = 0;

  // Retry each failed delivery
  for (const failedDelivery of failedDeliveries) {
    // Skip if contact is opted out (legal compliance requirement)
    if (failedDelivery.contact.isOptedOut) {
      continue; // Don't retry opted-out contacts
    }

    // Render personalized message again
    const renderedMessage = renderTemplate(campaign.messageTemplate, {
      firstName: failedDelivery.contact.firstName,
    });

    // Calculate SMS segmentation (GSM-7 vs Unicode, segment count)
    const segmentInfo = calculateSegments(renderedMessage);

    // Simulate delivery again (7% failure rate)
    const deliveryResult = simulateDelivery();

    // Create new delivery record for retry attempt
    const retryDelivery = await prisma.delivery.create({
      data: {
        campaignId: campaign.id,
        contactId: failedDelivery.contactId,
        status: deliveryResult.status,
        renderedMessage,
        errorMessage: deliveryResult.errorMessage,
        encoding: segmentInfo.encoding,
        segmentCount: segmentInfo.segmentCount,
        charactersUsed: segmentInfo.charactersUsed,
      },
    });

    retriedDeliveries.push(retryDelivery);

    // Track success/failure counts
    if (deliveryResult.status === "SENT") {
      retriedSent++;
    } else {
      retriedFailed++;
    }
  }

  // Return comprehensive retry result
  return {
    campaignId: campaign.id,
    campaignName: campaign.name,
    totalRetried: failedDeliveries.length,
    retriedSent,
    retriedFailed,
    deliveries: retriedDeliveries,
  };
}
