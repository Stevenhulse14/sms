/**
 * Campaign Seeder
 *
 * Creates campaign records in the database with associated contacts.
 * Each campaign gets a randomized subset of contacts to simulate
 * realistic campaign sizes.
 *
 * Modular design allows:
 * - Easy testing of individual seeders
 * - Reusable seeding logic
 * - Clear separation of concerns
 */

import type { PrismaClient } from "@prisma/client"
import { campaignSeeds } from "../data/campaigns.data.js"
import { contactSeeds } from "../data/contacts.data.js"

/**
 * Seeds campaigns with contacts
 *
 * For each campaign template:
 * 1. Create the campaign record
 * 2. Select random subset of contacts (5-12 contacts)
 * 3. Create contact records linked to campaign
 *
 * @param prisma - Prisma client instance
 * @returns Array of created campaign IDs
 */
export async function seedCampaigns(prisma: PrismaClient): Promise<string[]> {
  const campaignIds: string[] = []

  console.log("🚀 Seeding campaigns...")

  // Create each campaign with its contacts
  for (const campaignSeed of campaignSeeds) {
    // Create campaign record
    const campaign = await prisma.campaign.create({
      data: {
        name: campaignSeed.name,
        messageTemplate: campaignSeed.messageTemplate,
      },
    })

    campaignIds.push(campaign.id)
    console.log(`  ✅ Created campaign: ${campaign.name} (${campaign.id})`)

    // Randomly select 5-12 contacts for this campaign
    const numContacts = Math.floor(Math.random() * 8) + 5 // 5 to 12 contacts
    const shuffled = [...contactSeeds].sort(() => Math.random() - 0.5)
    const selectedContacts = shuffled.slice(0, numContacts)

    // Create contact records for this campaign
    for (const contactSeed of selectedContacts) {
      await prisma.contact.create({
        data: {
          campaignId: campaign.id,
          firstName: contactSeed.firstName,
          phoneE164: contactSeed.phoneE164,
        },
      })
    }

    console.log(`    📞 Added ${numContacts} contacts`)
  }

  console.log(`✨ Created ${campaignIds.length} campaigns\n`)
  return campaignIds
}
