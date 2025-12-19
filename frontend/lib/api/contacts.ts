import { api } from "../api-client";
import type {
  Contact,
  AddContactInput,
  BatchAddResult,
  PaginatedResponse,
} from "./types";

export const contactsApi = {
  getByCampaign: (campaignId: string) =>
    api.get<Contact[] | PaginatedResponse<Contact>>(
      `/campaigns/${campaignId}/contacts`
    ),
  addSingle: (campaignId: string, data: AddContactInput) =>
    api.post<Contact>(`/campaigns/${campaignId}/contacts`, data),
  addBatch: (campaignId: string, contacts: AddContactInput[]) =>
    api.post<BatchAddResult>(`/campaigns/${campaignId}/contacts/batch`, {
      contacts,
    }),
};
