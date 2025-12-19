/**
 * Prisma Database Client Configuration
 *
 * This file exports a singleton Prisma client instance used throughout the application.
 * Using a singleton pattern prevents creating multiple database connections which
 * could exhaust database connection pools.
 *
 * Architecture Decision: Logging is enabled in development to help debug queries,
 * but limited to errors only in production for performance.
 */

import { PrismaClient } from "@prisma/client"

/**
 * Singleton Prisma client instance
 *
 * Logging configuration:
 * - Development: Logs queries, errors, and warnings for debugging
 * - Production: Only logs errors to reduce overhead
 */
export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
})

/**
 * Graceful Shutdown Handler
 *
 * Ensures database connections are properly closed when the process exits.
 * This is important for:
 * - Preventing connection leaks
 * - Allowing pending transactions to complete
 * - Maintaining database health
 */
process.on("beforeExit", async () => {
  await prisma.$disconnect()
})
