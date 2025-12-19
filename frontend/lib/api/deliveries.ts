import { api } from "../api-client";
import type { Delivery, PaginatedResponse } from "./types";

export const deliveriesApi = {
  getByCampaign: (campaignId: string) =>
    api.get<Delivery[] | PaginatedResponse<Delivery>>(
      `/campaigns/${campaignId}/deliveries`
    ),
};
