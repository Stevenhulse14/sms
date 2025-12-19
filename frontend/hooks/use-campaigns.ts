"use client"

import useSWR, { mutate } from "swr"
import { campaignsApi } from "@/lib/api/campaigns"
import type { CreateCampaignInput } from "@/lib/api/types"

export function useCampaigns() {
  return useSWR("/campaigns", campaignsApi.getAll)
}

export function useCampaign(id: string) {
  return useSWR(id ? `/campaigns/${id}` : null, () => campaignsApi.getById(id))
}

export function useCampaignStats(campaignId: string) {
  return useSWR(campaignId ? `/campaigns/${campaignId}/stats` : null, () => campaignsApi.getStats(campaignId))
}

export async function createCampaign(data: CreateCampaignInput) {
  const campaign = await campaignsApi.create(data)
  mutate("/campaigns")
  return campaign
}

/**
 * Generate or retrieve idempotency key for campaign sends
 * Uses sessionStorage to persist key for the same send attempt
 * This prevents duplicate sends if user clicks button multiple times quickly
 * 
 * Key persists for 30 seconds to handle rapid double-clicks
 */
function getOrCreateIdempotencyKey(campaignId: string): string {
  const storageKey = `idempotency-key-${campaignId}`
  const timestampKey = `idempotency-timestamp-${campaignId}`
  
  // Check if we have a valid (recent) key
  const storedKey = sessionStorage.getItem(storageKey)
  const storedTimestamp = sessionStorage.getItem(timestampKey)
  
  const now = Date.now()
  const keyAge = storedTimestamp ? now - parseInt(storedTimestamp, 10) : Infinity
  const KEY_TTL = 30000 // 30 seconds
  
  // If key exists and is less than 30 seconds old, reuse it
  if (storedKey && keyAge < KEY_TTL) {
    return storedKey
  }
  
  // Generate new key: campaignId + timestamp + random
  // This ensures uniqueness while allowing testing
  const newKey = `${campaignId}-${now}-${Math.random().toString(36).substring(7)}`
  sessionStorage.setItem(storageKey, newKey)
  sessionStorage.setItem(timestampKey, now.toString())
  
  return newKey
}

/**
 * Clear idempotency key for a campaign
 * Call this after a delay to allow new sends after the TTL expires
 */
function clearIdempotencyKey(campaignId: string) {
  const storageKey = `idempotency-key-${campaignId}`
  const timestampKey = `idempotency-timestamp-${campaignId}`
  sessionStorage.removeItem(storageKey)
  sessionStorage.removeItem(timestampKey)
}

/**
 * Send campaign with idempotency support
 * 
 * Automatic idempotency: Uses sessionStorage to prevent duplicate sends
 * from rapid button clicks. The same key is reused for 30 seconds.
 * 
 * Manual testing: Pass an idempotencyKey to test with a specific key
 */
export async function sendCampaign(campaignId: string, idempotencyKey?: string) {
  // Use provided key or get/create one from sessionStorage
  // The key persists for 30 seconds to prevent rapid double-clicks
  const key = idempotencyKey || getOrCreateIdempotencyKey(campaignId)
  
  try {
    const result = await campaignsApi.send(campaignId, key)
    
    // Clear the key after a delay (30 seconds) to allow new sends
    // This gives enough time to prevent rapid double-clicks
    // (unless it was manually provided - in that case, keep it for testing)
    if (!idempotencyKey) {
      setTimeout(() => {
        clearIdempotencyKey(campaignId)
      }, 30000) // Clear after 30 seconds
    }
    
    mutate(`/campaigns/${campaignId}`)
    mutate(`/campaigns/${campaignId}/stats`)
    mutate("/campaigns")
    return result
  } catch (error) {
    // On error, don't clear the key immediately - allow retry with same key
    throw error
  }
}
