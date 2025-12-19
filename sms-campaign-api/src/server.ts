/**
 * Server Entry Point
 *
 * This file starts the Express HTTP server and listens on the configured port.
 * It's kept separate from app.ts to allow the Express app to be imported
 * independently for testing purposes without starting the server.
 */

import "dotenv/config" // Load environment variables from .env file
import { app } from "./app.js"

// Get port from environment variable with fallback to 3000
const port = Number(process.env.PORT ?? 3000)

// Start the HTTP server
app.listen(port, () => {
  console.log(`🚀 SMS Campaign API running on http://localhost:${port}`)
  console.log(`📊 Health check: http://localhost:${port}/health`)
  console.log(`📚 Environment: ${process.env.NODE_ENV ?? "development"}`)
})
