/**
 * Database Seed Script
 *
 * Populates the database with realistic test data for development.
 *
 * Seed Order:
 * 1. Clear existing data (prevents duplicates)
 * 2. Seed campaigns (parent records)
 * 3. Seed deliveries (child records that reference campaigns)
 *
 * Modular Structure:
 * - Data definitions in /data folder
 * - Seeding logic in /seeders folder
 * - Main orchestration in this file
 *
 * Run with: npm run db:seed
 */

import { PrismaClient } from "@prisma/client"
import { seedCampaigns } from "./seeders/campaigns.seeder.js"
import { seedDeliveries } from "./seeders/deliveries.seeder.js"

// Initialize Prisma client
const prisma = new PrismaClient()

/**
 * Main seed function
 *
 * Orchestrates the seeding process:
 * 1. Clears all existing data (cascade delete)
 * 2. Seeds campaigns (with contacts)
 * 3. Seeds deliveries (simulates campaign sends)
 * 4. Handles errors and cleanup
 */
async function main() {
  console.log("🌱 Starting database seed...\n")

  try {
    // Step 1: Clear existing data
    // Order matters: delete child records before parents
    console.log("🧹 Clearing existing data...")
    await prisma.delivery.deleteMany()
    await prisma.contact.deleteMany()
    await prisma.campaign.deleteMany()
    console.log("✅ Database cleared\n")

    // Step 2: Seed campaigns (and their contacts)
    const campaignIds = await seedCampaigns(prisma)

    // Step 3: Seed deliveries for campaigns
    await seedDeliveries(prisma, campaignIds)

    console.log("🎉 Seed completed successfully!")
  } catch (error) {
    // Log error details for debugging
    console.error("❌ Seed failed:", error)
    throw error
  }
}

// Execute seed and handle cleanup
main()
  .then(async () => {
    // Disconnect Prisma client on success
    await prisma.$disconnect()
  })
  .catch(async (error) => {
    // Log error and disconnect on failure
    console.error(error)
    await prisma.$disconnect()
    process.exit(1) // Exit with error code
  })
