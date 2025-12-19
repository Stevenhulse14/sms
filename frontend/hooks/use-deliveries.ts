"use client";

import useSWR from "swr";
import { deliveriesApi } from "@/lib/api/deliveries";

export function useDeliveries(campaignId: string) {
  return useSWR(
    campaignId ? `/campaigns/${campaignId}/deliveries` : null,
    async () => {
      const response = await deliveriesApi.getByCampaign(campaignId);
      // Handle paginated response: extract data array if response has data property
      if (Array.isArray(response)) {
        return response;
      }
      if (response && typeof response === "object" && "data" in response) {
        return response.data;
      }
      return [];
    }
  );
}
