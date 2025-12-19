/**
 * Express Application Configuration
 *
 * This file configures the Express application with all necessary middleware,
 * routes, and error handlers. It's exported separately from server.ts to allow
 * for easier testing and potential integration with serverless platforms.
 *
 * Architecture Decision: Middleware order matters!
 * 1. Security (helmet, cors)
 * 2. Parsing (json, urlencoded)
 * 3. Logging (morgan)
 * 4. Routes
 * 5. Error handling (404, 500)
 */

import express from "express"
import helmet from "helmet" // Security headers middleware
import cors from "cors" // Cross-Origin Resource Sharing
import morgan from "morgan" // HTTP request logger
import { apiRateLimiter } from "./middleware/rate-limit.js"
import { routes } from "./routes/index.js"
import { notFoundHandler, errorHandler } from "./middleware/errors.js"

export const app = express()

// Security middleware - adds various HTTP headers for security
// Protects against common vulnerabilities like XSS, clickjacking, etc.
app.use(helmet())

// CORS middleware - allows frontend from different origins to access API
// In production, you should configure specific origins
app.use(cors())

// Body parsing middleware - parse JSON payloads up to 1MB
app.use(express.json({ limit: "1mb" }))

// URL-encoded form data parsing middleware
app.use(express.urlencoded({ extended: true }))

// HTTP request logging middleware - logs all requests in "dev" format
// In production, consider using "combined" format
app.use(morgan("dev"))

/**
 * Health Check Endpoint
 *
 * Used by monitoring systems, load balancers, and deployment platforms
 * to verify that the service is running correctly.
 *
 * Returns: { ok: true, timestamp: ISO string, service: string }
 */
app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    timestamp: new Date().toISOString(),
    service: "SMS Campaign API",
  })
})

// Rate limiting middleware - applies to all /api routes
// Limits: 100 requests per 15 minutes per IP address
// Protects API from abuse and overload
app.use("/api", apiRateLimiter)

// Mount all API routes under /api prefix
// This allows for API versioning in the future (e.g., /api/v1, /api/v2)
app.use("/api", routes)

// Error handling middleware must be last
// Catches 404 errors for undefined routes
app.use(notFoundHandler)

// Global error handler - catches all errors from routes and middleware
app.use(errorHandler)
