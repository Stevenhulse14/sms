/**
 * Delivery Seeder
 *
 * Creates sample delivery records to simulate campaign sends.
 * Implements realistic delivery patterns:
 * - 93% success rate (7% failure as per requirements)
 * - Randomized error messages for failures
 * - Proper message personalization
 *
 * This allows testing of:
 * - Statistics endpoints
 * - Delivery history
 * - Success/failure visualization
 */

import type { PrismaClient } from "@prisma/client"
import { renderTemplate } from "../../../src/lib/template.js"
import { simulateDelivery } from "../../../src/lib/random.js"

/**
 * Possible error messages for failed deliveries
 * Simulates real-world SMS failure scenarios
 */
const errorMessages = [
  "Invalid phone number",
  "Network timeout",
  "Carrier rejected message",
  "Number not in service",
  "Spam filter blocked",
]

/**
 * Seeds delivery records for existing campaigns
 *
 * For each campaign:
 * 1. Get all contacts
 * 2. Simulate sending to random subset (50-100% of contacts)
 * 3. Apply 7% failure rate per requirements
 * 4. Render personalized messages
 * 5. Create delivery records with status and details
 *
 * @param prisma - Prisma client instance
 * @param campaignIds - IDs of campaigns to create deliveries for
 */
export async function seedDeliveries(prisma: PrismaClient, campaignIds: string[]): Promise<void> {
  console.log("📨 Seeding deliveries...")

  let totalDeliveries = 0
  let totalSent = 0
  let totalFailed = 0

  // Create deliveries for each campaign
  for (const campaignId of campaignIds) {
    // Get campaign and all its contacts
    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId },
      include: { contacts: true },
    })

    if (!campaign) continue

    // Simulate partial sends (50-100% of contacts)
    const sendPercentage = Math.random() * 0.5 + 0.5 // 0.5 to 1.0
    const numToSend = Math.ceil(campaign.contacts.length * sendPercentage)
    const contactsToSend = campaign.contacts.slice(0, numToSend)

    console.log(`  📤 Campaign: ${campaign.name}`)
    console.log(`    Sending to ${numToSend}/${campaign.contacts.length} contacts`)

    // Track campaign-specific stats
    let campaignSent = 0
    let campaignFailed = 0

    // Create delivery record for each contact
    for (const contact of contactsToSend) {
      // Render personalized message
      const renderedMessage = renderTemplate(campaign.messageTemplate, { firstName: contact.firstName })

      // Simulate delivery with 7% failure rate
      const deliveryResult = simulateDelivery()
      const status = deliveryResult.status
      const errorMessage = deliveryResult.errorMessage || null

      // Create delivery record
      await prisma.delivery.create({
        data: {
          campaignId: campaign.id,
          contactId: contact.id,
          status,
          renderedMessage,
          errorMessage,
        },
      })

      // Track stats
      totalDeliveries++
      if (status === "FAILED") {
        totalFailed++
        campaignFailed++
      } else {
        totalSent++
        campaignSent++
      }
    }

    console.log(`    ✅ Sent: ${campaignSent}`)
    console.log(`    ❌ Failed: ${campaignFailed}`)
  }

  console.log(`\n✨ Created ${totalDeliveries} deliveries`)
  console.log(`  ✅ Sent: ${totalSent}`)
  console.log(`  ❌ Failed: ${totalFailed}`)
  console.log(`  📊 Failure rate: ${((totalFailed / totalDeliveries) * 100).toFixed(1)}%\n`)
}
