/**
 * Opt-Out Controllers
 *
 * Handles HTTP request/response logic for opt-out functionality.
 */

import type { RequestHandler } from "express"
import * as service from "../services/opt-out.service.js"

/**
 * Opt Out Controller
 * Handles POST /api/opt-out
 * Opts out a phone number from all campaigns
 */
export const optOut: RequestHandler = async (req, res, next) => {
  try {
    const result = await service.optOut(req.body.phone)
    res.json(result)
  } catch (error) {
    next(error)
  }
}

/**
 * Opt In Controller
 * Handles POST /api/opt-in
 * Allows a previously opted-out number to opt back in
 */
export const optIn: RequestHandler = async (req, res, next) => {
  try {
    const result = await service.optIn(req.body.phone)
    res.json(result)
  } catch (error) {
    next(error)
  }
}

