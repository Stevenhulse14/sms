# 🌐 Frontend Integration Guide

This guide explains how to connect a frontend application to the SMS Campaign API.

---

## 📋 Table of Contents
1. [API Overview](#api-overview)
2. [Authentication](#authentication)
3. [Base Configuration](#base-configuration)
4. [API Client Examples](#api-client-examples)
5. [React Hooks Examples](#react-hooks-examples)
6. [TypeScript Types](#typescript-types)
7. [Error Handling](#error-handling)
8. [CORS Setup](#cors-setup)

---

## 🎯 API Overview

**Base URL:** `http://localhost:3000/api`

**Content Type:** `application/json`

**Response Format:** All responses are JSON

---

## 🔒 Authentication

**MVP:** No authentication (open API)

**Future:** API Key authentication via header
```http
X-API-Key: your-api-key-here
```

---

## ⚙️ Base Configuration

### Environment Variables

Create a `.env` file in your frontend:

```env
VITE_API_URL=http://localhost:3000/api
# or for Next.js
NEXT_PUBLIC_API_URL=http://localhost:3000/api
```

### API Client Setup

```typescript
// lib/api-client.ts

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: any
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new ApiError(response.status, data.error || 'Request failed', data.details);
  }

  return data;
}

export const api = {
  get: <T>(endpoint: string) => fetchApi<T>(endpoint, { method: 'GET' }),
  post: <T>(endpoint: string, body?: any) =>
    fetchApi<T>(endpoint, { method: 'POST', body: JSON.stringify(body) }),
  put: <T>(endpoint: string, body?: any) =>
    fetchApi<T>(endpoint, { method: 'PUT', body: JSON.stringify(body) }),
  delete: <T>(endpoint: string) => fetchApi<T>(endpoint, { method: 'DELETE' }),
};
```

---

## 📡 API Client Examples

### Campaign Operations

```typescript
// lib/api/campaigns.ts

import { api } from '../api-client';
import type { Campaign, CreateCampaignInput, CampaignStats } from './types';

export const campaignsApi = {
  // Get all campaigns
  getAll: () => api.get<Campaign[]>('/campaigns'),

  // Get single campaign
  getById: (id: string) => api.get<Campaign>(`/campaigns/${id}`),

  // Create campaign
  create: (data: CreateCampaignInput) =>
    api.post<Campaign>('/campaigns', data),

  // Get campaign stats
  getStats: (id: string) =>
    api.get<CampaignStats>(`/campaigns/${id}/stats`),

  // Send campaign
  send: (id: string) =>
    api.post<SendResult>(`/campaigns/${id}/send`),
};
```

### Contact Operations

```typescript
// lib/api/contacts.ts

import { api } from '../api-client';
import type { Contact, AddContactInput, BatchAddResult } from './types';

export const contactsApi = {
  // Get contacts for campaign
  getByCampaign: (campaignId: string) =>
    api.get<Contact[]>(`/campaigns/${campaignId}/contacts`),

  // Add single contact
  addSingle: (campaignId: string, data: AddContactInput) =>
    api.post<Contact>(`/campaigns/${campaignId}/contacts`, data),

  // Add multiple contacts
  addBatch: (campaignId: string, contacts: AddContactInput[]) =>
    api.post<BatchAddResult>(`/campaigns/${campaignId}/contacts/batch`, {
      contacts,
    }),
};
```

### Delivery Operations

```typescript
// lib/api/deliveries.ts

import { api } from '../api-client';
import type { Delivery } from './types';

export const deliveriesApi = {
  // Get deliveries for campaign
  getByCampaign: (campaignId: string) =>
    api.get<Delivery[]>(`/campaigns/${campaignId}/deliveries`),
};
```

---

## ⚛️ React Hooks Examples

### Using React Query (Recommended)

```typescript
// hooks/use-campaigns.ts

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { campaignsApi } from '../lib/api/campaigns';
import type { CreateCampaignInput } from '../lib/api/types';

// Get all campaigns
export function useCampaigns() {
  return useQuery({
    queryKey: ['campaigns'],
    queryFn: campaignsApi.getAll,
  });
}

// Get single campaign
export function useCampaign(id: string) {
  return useQuery({
    queryKey: ['campaigns', id],
    queryFn: () => campaignsApi.getById(id),
    enabled: !!id,
  });
}

// Create campaign
export function useCreateCampaign() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateCampaignInput) => campaignsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
  });
}

// Send campaign
export function useSendCampaign() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (campaignId: string) => campaignsApi.send(campaignId),
    onSuccess: (_, campaignId) => {
      queryClient.invalidateQueries({ queryKey: ['campaigns', campaignId] });
      queryClient.invalidateQueries({ queryKey: ['campaigns', campaignId, 'stats'] });
    },
  });
}

// Get campaign stats
export function useCampaignStats(campaignId: string) {
  return useQuery({
    queryKey: ['campaigns', campaignId, 'stats'],
    queryFn: () => campaignsApi.getStats(campaignId),
    enabled: !!campaignId,
  });
}
```

### Using SWR (Alternative)

```typescript
// hooks/use-campaigns-swr.ts

import useSWR from 'swr';
import { campaignsApi } from '../lib/api/campaigns';

export function useCampaigns() {
  return useSWR('/campaigns', campaignsApi.getAll);
}

export function useCampaign(id: string) {
  return useSWR(id ? `/campaigns/${id}` : null, () => campaignsApi.getById(id));
}

export function useCampaignStats(campaignId: string) {
  return useSWR(
    campaignId ? `/campaigns/${campaignId}/stats` : null,
    () => campaignsApi.getStats(campaignId)
  );
}
```

---

## 📝 TypeScript Types

```typescript
// lib/api/types.ts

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
  createdAt: string;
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
  status: 'SENT' | 'FAILED';
  renderedMessage: string;
  errorMessage?: string;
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
}

export interface SendResult {
  campaignId: string;
  campaignName: string;
  total: number;
  sent: number;
  failed: number;
  deliveries: Delivery[];
}
```

---

## 🎨 Component Examples

### Campaign List

```tsx
// components/CampaignList.tsx

import { useCampaigns } from '../hooks/use-campaigns';

export function CampaignList() {
  const { data: campaigns, isLoading, error } = useCampaigns();

  if (isLoading) return <div>Loading campaigns...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div>
      <h2>Campaigns</h2>
      <ul>
        {campaigns?.map((campaign) => (
          <li key={campaign.id}>
            <h3>{campaign.name}</h3>
            <p>{campaign.messageTemplate}</p>
            <small>
              Contacts: {campaign._count?.contacts || 0} |
              Deliveries: {campaign._count?.deliveries || 0}
            </small>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

### Create Campaign Form

```tsx
// components/CreateCampaignForm.tsx

import { useState } from 'react';
import { useCreateCampaign } from '../hooks/use-campaigns';

export function CreateCampaignForm() {
  const [name, setName] = useState('');
  const [messageTemplate, setMessageTemplate] = useState('');
  const createCampaign = useCreateCampaign();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createCampaign.mutateAsync({ name, messageTemplate });
      setName('');
      setMessageTemplate('');
      alert('Campaign created!');
    } catch (error) {
      alert('Failed to create campaign');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <h2>Create Campaign</h2>
      
      <div>
        <label>Campaign Name:</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>

      <div>
        <label>Message Template:</label>
        <textarea
          value={messageTemplate}
          onChange={(e) => setMessageTemplate(e.target.value)}
          placeholder="Hi {first_name}, ..."
          required
        />
        <small>Use {'{first_name}'} for personalization</small>
      </div>

      <button type="submit" disabled={createCampaign.isPending}>
        {createCampaign.isPending ? 'Creating...' : 'Create Campaign'}
      </button>
    </form>
  );
}
```

### Campaign Stats Dashboard

```tsx
// components/CampaignStats.tsx

import { useCampaignStats } from '../hooks/use-campaigns';

export function CampaignStats({ campaignId }: { campaignId: string }) {
  const { data: stats, isLoading } = useCampaignStats(campaignId);

  if (isLoading) return <div>Loading stats...</div>;
  if (!stats) return null;

  return (
    <div>
      <h3>Campaign Statistics</h3>
      <dl>
        <dt>Total Contacts:</dt>
        <dd>{stats.totalContacts}</dd>

        <dt>Sent:</dt>
        <dd>{stats.sent}</dd>

        <dt>Failed:</dt>
        <dd>{stats.failed}</dd>

        <dt>Success Rate:</dt>
        <dd>{stats.successRate}</dd>
      </dl>
    </div>
  );
}
```

---

## 🚨 Error Handling

### Global Error Handler

```typescript
// lib/error-handler.ts

import { ApiError } from './api-client';

export function handleApiError(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 400:
        return `Validation error: ${error.message}`;
      case 404:
        return 'Resource not found';
      case 409:
        return 'Duplicate resource (phone already exists)';
      case 500:
        return 'Server error. Please try again later.';
      default:
        return error.message;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'An unknown error occurred';
}
```

### Usage in Components

```tsx
import { handleApiError } from '../lib/error-handler';

try {
  await createCampaign.mutateAsync(data);
} catch (error) {
  const message = handleApiError(error);
  toast.error(message); // or set state for display
}
```

---

## 🌐 CORS Setup (Backend)

The Express API is already configured with CORS. If you need to restrict origins:

```typescript
// src/app.ts

import cors from 'cors';

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
```

---

## 📦 Recommended Frontend Stack

### Option 1: React + Vite + React Query
```bash
npm create vite@latest my-sms-frontend -- --template react-ts
cd my-sms-frontend
npm install @tanstack/react-query axios
```

### Option 2: Next.js (App Router)
```bash
npx create-next-app@latest my-sms-frontend
cd my-sms-frontend
npm install @tanstack/react-query
```

### Option 3: Plain HTML + JavaScript
```html
<!DOCTYPE html>
<html>
<body>
  <h1>SMS Campaigns</h1>
  <div id="campaigns"></div>

  <script>
    fetch('http://localhost:3000/api/campaigns')
      .then(res => res.json())
      .then(campaigns => {
        const html = campaigns.map(c => `
          <div>
            <h3>${c.name}</h3>
            <p>${c.messageTemplate}</p>
          </div>
        `).join('');
        document.getElementById('campaigns').innerHTML = html;
      });
  </script>
</body>
</html>
```

---

## ✅ Integration Checklist

- [ ] Set up API client with base URL
- [ ] Configure CORS on backend
- [ ] Add error handling for all API calls
- [ ] Implement loading states
- [ ] Add form validation before API calls
- [ ] Display user-friendly error messages
- [ ] Add optimistic UI updates (React Query)
- [ ] Implement retry logic for failed requests
- [ ] Add request timeout handling
- [ ] Test with real backend

---

## 🔗 Example API Flows

### Complete Campaign Creation Flow

```typescript
async function createAndSendCampaign() {
  // 1. Create campaign
  const campaign = await campaignsApi.create({
    name: 'Black Friday Sale',
    messageTemplate: 'Hi {first_name}, get 50% off today!',
  });

  // 2. Add contacts
  await contactsApi.addBatch(campaign.id, [
    { phone: '555-123-4567', firstName: 'John' },
    { phone: '555-987-6543', firstName: 'Jane' },
  ]);

  // 3. Send campaign
  const result = await campaignsApi.send(campaign.id);

  // 4. Get stats
  const stats = await campaignsApi.getStats(campaign.id);

  console.log(`Sent ${stats.sent} messages with ${stats.successRate} success rate`);
}
```

---

## 📚 Additional Resources

- [React Query Documentation](https://tanstack.com/query/latest)
- [SWR Documentation](https://swr.vercel.app/)
- [Fetch API MDN](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API)

---

**Questions?** Check the main README.md or open an issue.
