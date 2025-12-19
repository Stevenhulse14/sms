import { api } from "../api-client"
import type { Campaign, CreateCampaignInput, CampaignStats, SendResult } from "./types"

export const campaignsApi = {
  getAll: () => api.get<Campaign[]>("/campaigns"),
  getById: (id: string) => api.get<Campaign>(`/campaigns/${id}`),
  create: (data: CreateCampaignInput) => api.post<Campaign>("/campaigns", data),
  getStats: (id: string) => api.get<CampaignStats>(`/campaigns/${id}/stats`),
  send: (id: string, idempotencyKey?: string) =>
    api.post<SendResult>(
      `/campaigns/${id}/send`,
      undefined,
      idempotencyKey
        ? { "Idempotency-Key": idempotencyKey }
        : undefined
    ),
}
