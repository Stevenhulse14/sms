"use client";

import useSWR, { mutate } from "swr";
import { contactsApi } from "@/lib/api/contacts";
import type { AddContactInput } from "@/lib/api/types";

export function useContacts(campaignId: string) {
  return useSWR(
    campaignId ? `/campaigns/${campaignId}/contacts` : null,
    async () => {
      const response = await contactsApi.getByCampaign(campaignId);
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

export async function addContact(campaignId: string, data: AddContactInput) {
  const contact = await contactsApi.addSingle(campaignId, data);
  mutate(`/campaigns/${campaignId}/contacts`);
  mutate(`/campaigns/${campaignId}`);
  return contact;
}

export async function addContactsBatch(
  campaignId: string,
  contacts: AddContactInput[]
) {
  const result = await contactsApi.addBatch(campaignId, contacts);
  mutate(`/campaigns/${campaignId}/contacts`);
  mutate(`/campaigns/${campaignId}`);
  return result;
}
