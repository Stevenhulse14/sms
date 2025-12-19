export interface Campaign {
  id: string;
  name: string;
  messageTemplate: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    contacts: number;
    deliveries: number;
  };
}

export interface CreateCampaignInput {
  name: string;
  messageTemplate: string;
}

export interface Contact {
  id: string;
  campaignId: string;
  firstName?: string;
  phoneE164: string;
  isOptedOut: boolean;
  createdAt: string;
  optedOutAt?: string;
}

export interface AddContactInput {
  phone: string;
  firstName?: string;
}

export interface BatchAddResult {
  total: number;
  successCount: number;
  failedCount: number;
  success: Contact[];
  failed: Array<{
    phone: string;
    error: string;
  }>;
}

export interface Delivery {
  id: string;
  campaignId: string;
  contactId: string;
  status: "SENT" | "FAILED";
  renderedMessage: string;
  errorMessage?: string;
  encoding?: "GSM-7" | "UNICODE";
  segmentCount?: number;
  charactersUsed?: number;
  createdAt: string;
  contact?: {
    firstName?: string;
    phoneE164: string;
  };
}

export interface CampaignStats {
  campaignId: string;
  campaignName: string;
  totalContacts: number;
  sent: number;
  failed: number;
  successRate: string;
  totalSegments?: number;
  avgSegmentsPerMessage?: number;
  encodingBreakdown?: {
    gsm7: number;
    unicode: number;
  };
  avgCharactersPerMessage?: number;
}

export interface SendResult {
  campaignId: string;
  campaignName: string;
  total: number;
  sent: number;
  failed: number;
  deliveries: Delivery[];
  idempotent?: boolean; // Indicates if this is a cached result from idempotency
}

export interface PaginatedResponse<T> {
  data: T[];
  nextCursor: string | null;
  hasMore: boolean;
  total: number;
}
