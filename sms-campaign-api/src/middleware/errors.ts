/**
 * Error Handling Middleware
 *
 * Provides centralized error handling for the Express application.
 * Converts errors into consistent JSON responses with appropriate HTTP status codes.
 *
 * Architecture Decision: Custom ApiError class allows throwing errors
 * with specific status codes from anywhere in the application.
 */

import type { ErrorRequestHandler, RequestHandler } from "express"

/**
 * Custom API Error Class
 *
 * Extends Error with HTTP status code and optional details.
 * Allows throwing errors that will be properly formatted by errorHandler middleware.
 *
 * Usage:
 *   throw new ApiError(404, "Resource not found")
 *   throw new ApiError(400, "Validation failed", { field: "email" })
 */
export class ApiError extends Error {
  constructor(
    public statusCode: number, // HTTP status code (400, 404, 500, etc.)
    message: string, // Human-readable error message
    public details?: any, // Optional additional error details
  ) {
    super(message)
    this.name = "ApiError" // Set error name for debugging
  }
}

/**
 * 404 Not Found Handler
 *
 * Catches all requests that don't match any defined routes.
 * Must be registered after all route handlers.
 *
 * This middleware creates a 404 error and passes it to the error handler.
 */
export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new ApiError(404, "Resource not found"))
}

/**
 * Global Error Handler
 *
 * Catches all errors from routes, middleware, and services.
 * Formats errors into consistent JSON responses.
 *
 * Error handling strategy:
 * 1. ApiError - Expected errors with specific status codes (400, 404, 409)
 * 2. Other errors - Unexpected errors, return 500 Internal Server Error
 *
 * Security: In production, hides error details from clients to prevent
 * information leakage. In development, includes full error messages.
 *
 * Must be registered as the last middleware.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  // Handle expected API errors
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      error: err.message,
      details: err.details, // Include validation details, etc.
    })
    return
  }

  // Handle unexpected errors
  console.error("Unhandled error:", err) // Log to console/monitoring service
  res.status(500).json({
    error: "Internal server error",
    // Only expose error details in development for security
    message: process.env.NODE_ENV === "development" ? err.message : undefined,
  })
}
