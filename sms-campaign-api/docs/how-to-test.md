# How to Test Each Feature

Complete testing guide for MVP and optional features.

---

## Prerequisites

```bash
# Install dependencies
cd sms-campaign-api
npm install

# Setup database
npm run db:generate
npm run db:migrate
npm run db:seed

# Start server (default port 3000, or set PORT in .env)
npm run dev
```

**Note:** If your API runs on a different port, update the base URL in examples below.

---

## MVP Features Testing

### 1. Health Check ✅

**Endpoint:** `GET /health`

**Test:**

```bash
curl http://localhost:3000/health
```

**Expected Response:**

```json
{
  "ok": true,
  "timestamp": "2025-01-15T10:30:00.000Z",
  "service": "SMS Campaign API"
}
```

**Pass Criteria:**

- ✅ Returns 200 status
- ✅ Contains `ok: true`
- ✅ Contains timestamp

---

### 2. Create Campaign ✅

**Endpoint:** `POST /api/campaigns`

**Test:**

```bash
curl -X POST http://localhost:3000/api/campaigns \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Campaign",
    "messageTemplate": "Hi {first_name}, welcome to our service!"
  }'
```

**Expected Response:**

```json
{
  "id": "cmxxxxx...",
  "name": "Test Campaign",
  "messageTemplate": "Hi {first_name}, welcome to our service!",
  "createdAt": "2025-01-15T10:30:00.000Z",
  "updatedAt": "2025-01-15T10:30:00.000Z"
}
```

**Edge Cases to Test:**

- ✅ Empty name → 400 error
- ✅ Name too long (>255 chars) → 400 error
- ✅ Empty messageTemplate → 400 error
- ✅ MessageTemplate too long (>1000 chars) → 400 error
- ✅ Missing fields → 400 error

**Pass Criteria:**

- ✅ Returns 201 status
- ✅ Returns campaign with ID
- ✅ Validation errors return 400

---

### 3. Get All Campaigns ✅

**Endpoint:** `GET /api/campaigns`

**Test:**

```bash
curl http://localhost:3000/api/campaigns
```

**Expected Response:**

```json
[
  {
    "id": "cmxxxxx...",
    "name": "Test Campaign",
    "messageTemplate": "...",
    "createdAt": "...",
    "updatedAt": "...",
    "_count": {
      "contacts": 5,
      "deliveries": 10
    }
  }
]
```

**Pass Criteria:**

- ✅ Returns 200 status
- ✅ Returns array of campaigns
- ✅ Includes contact and delivery counts

---

### 4. Get Campaign by ID ✅

**Endpoint:** `GET /api/campaigns/:campaignId`

**Test:**

```bash
# Replace CAMPAIGN_ID with actual ID from create response
curl http://localhost:3000/api/campaigns/CAMPAIGN_ID
```

**Expected Response:**

```json
{
  "id": "cmxxxxx...",
  "name": "Test Campaign",
  "messageTemplate": "...",
  "createdAt": "...",
  "updatedAt": "...",
  "_count": {
    "contacts": 5,
    "deliveries": 10
  }
}
```

**Edge Cases to Test:**

- ✅ Invalid ID → 404 error
- ✅ Non-existent campaign → 404 error

**Pass Criteria:**

- ✅ Returns 200 for valid ID
- ✅ Returns 404 for invalid/non-existent ID

---

### 5. Add Single Contact ✅

**Endpoint:** `POST /api/campaigns/:campaignId/contacts`

**Test:**

```bash
curl -X POST http://localhost:3000/api/campaigns/CAMPAIGN_ID/contacts \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "(555) 123-4567",
    "firstName": "John"
  }'
```

**Expected Response:**

```json
{
  "id": "cmxxxxx...",
  "campaignId": "...",
  "firstName": "John",
  "phoneE164": "+15551234567",
  "createdAt": "..."
}
```

**Edge Cases to Test:**

- ✅ Invalid phone format → 400 error
- ✅ Missing phone → 400 error
- ✅ Duplicate phone (same campaign) → 409 Conflict
- ✅ Campaign doesn't exist → 404 error
- ✅ Phone in various formats (all should normalize):
  - `(555) 123-4567` → `+15551234567`
  - `555-123-4567` → `+15551234567`
  - `+1 555 123 4567` → `+15551234567`
- ✅ Missing firstName → Still works (optional)

**Pass Criteria:**

- ✅ Returns 201 for valid contact
- ✅ Phone normalized to E.164 format
- ✅ Duplicate returns 409
- ✅ Invalid phone returns 400
- ✅ Non-existent campaign returns 404

---

### 6. Add Multiple Contacts (Batch) ✅

**Endpoint:** `POST /api/campaigns/:campaignId/contacts/batch`

**Test:**

```bash
curl -X POST http://localhost:3000/api/campaigns/CAMPAIGN_ID/contacts/batch \
  -H "Content-Type: application/json" \
  -d '{
    "contacts": [
      { "phone": "(555) 111-1111", "firstName": "Alice" },
      { "phone": "(555) 222-2222", "firstName": "Bob" },
      { "phone": "invalid", "firstName": "Charlie" },
      { "phone": "(555) 111-1111", "firstName": "Duplicate" }
    ]
  }'
```

**Expected Response:**

```json
{
  "total": 4,
  "successCount": 2,
  "failedCount": 2,
  "success": [
    { "id": "...", "phoneE164": "+15551111111", "firstName": "Alice" },
    { "id": "...", "phoneE164": "+15552222222", "firstName": "Bob" }
  ],
  "failed": [
    { "phone": "invalid", "error": "Invalid phone number format" },
    {
      "phone": "(555) 111-1111",
      "error": "Phone number already exists for this campaign"
    }
  ]
}
```

**Edge Cases to Test:**

- ✅ Partial success (some valid, some invalid)
- ✅ All invalid → All in failed array
- ✅ All valid → All in success array
- ✅ Empty contacts array → 400 error
- ✅ Large batch (100+ contacts) → Should handle gracefully

**Pass Criteria:**

- ✅ Returns 200 with success/failed breakdown
- ✅ Partial failures don't block successes
- ✅ Clear error messages for failures
- ✅ Empty array returns 400

---

### 7. Get Contacts for Campaign ✅

**Endpoint:** `GET /api/campaigns/:campaignId/contacts`

**Test:**

```bash
curl http://localhost:3000/api/campaigns/CAMPAIGN_ID/contacts
```

**Expected Response:**

```json
[
  {
    "id": "...",
    "campaignId": "...",
    "firstName": "John",
    "phoneE164": "+15551234567",
    "createdAt": "..."
  }
]
```

**Edge Cases to Test:**

- ✅ Empty campaign → Returns empty array
- ✅ Campaign doesn't exist → 404 error
- ✅ Contacts ordered by createdAt (desc)

**Pass Criteria:**

- ✅ Returns 200 with array
- ✅ Empty array for no contacts
- ✅ 404 for non-existent campaign

---

### 8. Send Campaign ✅

**Endpoint:** `POST /api/campaigns/:campaignId/send`

**Test:**

```bash
curl -X POST http://localhost:3000/api/campaigns/CAMPAIGN_ID/send
```

**Expected Response:**

```json
{
  "campaignId": "...",
  "campaignName": "Test Campaign",
  "total": 10,
  "sent": 9,
  "failed": 1,
  "deliveries": [
    {
      "id": "...",
      "status": "SENT",
      "renderedMessage": "Hi John, welcome to our service!",
      "errorMessage": null,
      "createdAt": "..."
    },
    {
      "id": "...",
      "status": "FAILED",
      "renderedMessage": "Hi Jane, welcome to our service!",
      "errorMessage": "Network timeout",
      "createdAt": "..."
    }
  ]
}
```

**Edge Cases to Test:**

- ✅ Campaign with no contacts → 400 error
- ✅ Campaign doesn't exist → 404 error
- ✅ Multiple sends → Creates new delivery records each time
- ✅ Failure rate ~7% (within 5-10% requirement)
- ✅ Personalized messages (firstName replaced)
- ✅ Missing firstName → Empty string in message

**Pass Criteria:**

- ✅ Returns 200 with delivery summary
- ✅ Creates delivery record for each contact
- ✅ Failure rate approximately 7%
- ✅ Messages personalized correctly
- ✅ 400 for empty campaign
- ✅ 404 for non-existent campaign

---

### 9. Get Campaign Statistics ✅

**Endpoint:** `GET /api/campaigns/:campaignId/stats`

**Test:**

```bash
curl http://localhost:3000/api/campaigns/CAMPAIGN_ID/stats
```

**Expected Response:**

```json
{
  "campaignId": "...",
  "campaignName": "Test Campaign",
  "totalContacts": 10,
  "sent": 9,
  "failed": 1,
  "successRate": "90.00%"
}
```

**Edge Cases to Test:**

- ✅ Campaign with no contacts → totalContacts: 0, successRate: "0%"
- ✅ Campaign with no deliveries → sent: 0, failed: 0
- ✅ Campaign doesn't exist → 404 error
- ✅ Success rate calculation correct

**Pass Criteria:**

- ✅ Returns 200 with accurate stats
- ✅ Success rate formatted as percentage
- ✅ Handles zero contacts/deliveries
- ✅ 404 for non-existent campaign

---

### 10. Get Delivery Records ✅

**Endpoint:** `GET /api/campaigns/:campaignId/deliveries`

**Test:**

```bash
curl http://localhost:3000/api/campaigns/CAMPAIGN_ID/deliveries
```

**Expected Response:**

```json
[
  {
    "id": "...",
    "campaignId": "...",
    "contactId": "...",
    "status": "SENT",
    "renderedMessage": "Hi John, welcome!",
    "errorMessage": null,
    "createdAt": "...",
    "contact": {
      "firstName": "John",
      "phoneE164": "+15551234567"
    }
  }
]
```

**Edge Cases to Test:**

- ✅ Campaign with no deliveries → Empty array
- ✅ Campaign doesn't exist → 404 error
- ✅ Deliveries ordered by createdAt (desc)
- ✅ Includes contact details

**Pass Criteria:**

- ✅ Returns 200 with delivery array
- ✅ Includes contact information
- ✅ Ordered chronologically
- ✅ 404 for non-existent campaign

---

## Optional Features Testing

### 11. Retry Failed Messages ✅

**Endpoint:** `POST /api/campaigns/:campaignId/retry`

**Test:**

```bash
# Retry all failed deliveries
curl -X POST http://localhost:3000/api/campaigns/CAMPAIGN_ID/retry \
  -H "Content-Type: application/json"

# Retry specific deliveries
curl -X POST http://localhost:3000/api/campaigns/CAMPAIGN_ID/retry \
  -H "Content-Type: application/json" \
  -d '{
    "deliveryIds": ["delivery-id-1", "delivery-id-2"]
  }'
```

**Expected Response:**

```json
{
  "campaignId": "...",
  "campaignName": "...",
  "totalRetried": 5,
  "retriedSent": 4,
  "retriedFailed": 1,
  "deliveries": [...]
}
```

**Edge Cases to Test:**

- ✅ Campaign with no failed deliveries → 400 error
- ✅ Campaign doesn't exist → 404 error
- ✅ Invalid delivery IDs → Only valid ones retried
- ✅ Opted-out contacts → Skipped (not retried)

**Pass Criteria:**

- ✅ Returns 200 with retry summary
- ✅ Creates new delivery records
- ✅ Skips opted-out contacts
- ✅ 400 for no failed deliveries
- ✅ 404 for non-existent campaign

---

### 12. Opt-Out Handling ✅

**Endpoint:** `POST /api/opt-out`

**Test:**

```bash
# Opt out a phone number
curl -X POST http://localhost:3000/api/opt-out \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "(555) 123-4567"
  }'
```

**Expected Response:**

```json
{
  "message": "Phone number opted out successfully",
  "phone": "+15551234567",
  "optedOutCount": 3
}
```

**Edge Cases to Test:**

- ✅ Invalid phone format → 400 error
- ✅ Phone not in any campaign → optedOutCount: 0
- ✅ Already opted out → No change, count: 0
- ✅ Multiple campaigns → All contacts with that phone opted out

**Pass Criteria:**

- ✅ Returns 200 with opt-out summary
- ✅ Updates all contacts with that phone number
- ✅ Sets isOptedOut = true
- ✅ Sets optedOutAt timestamp
- ✅ Invalid phone returns 400

---

### 13. Opt-In Handling ✅

**Endpoint:** `POST /api/opt-out/in`

**Test:**

```bash
# Opt back in
curl -X POST http://localhost:3000/api/opt-out/in \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "(555) 123-4567"
  }'
```

**Expected Response:**

```json
{
  "message": "Phone number opted back in successfully",
  "phone": "+15551234567",
  "optedInCount": 3
}
```

**Pass Criteria:**

- ✅ Returns 200 with opt-in summary
- ✅ Sets isOptedOut = false
- ✅ Clears optedOutAt timestamp

---

### 14. Send Campaign Skips Opted-Out Contacts ✅

**Endpoint:** `POST /api/campaigns/:campaignId/send`

**Test:**

```bash
# 1. Opt out a contact
curl -X POST http://localhost:3000/api/opt-out \
  -H "Content-Type: application/json" \
  -d '{"phone": "+15551234567"}'

# 2. Send campaign
curl -X POST http://localhost:3000/api/campaigns/CAMPAIGN_ID/send
```

**Expected Behavior:**

- ✅ Opted-out contact is skipped
- ✅ No delivery record created for opted-out contact
- ✅ Total count excludes opted-out contacts
- ✅ Response shows correct sent/failed counts

**Pass Criteria:**

- ✅ Opted-out contacts not included in send
- ✅ No delivery records for opted-out contacts
- ✅ Stats reflect only active contacts

---

### 15. Idempotency ✅

**Endpoint:** `POST /api/campaigns/:campaignId/send`  
**Header:** `Idempotency-Key: <uuid>`

**How to Test:**

```bash
# First request
curl -X POST http://localhost:3000/api/campaigns/CAMPAIGN_ID/send \
  -H "Idempotency-Key: abc123-def456-ghi789"

# Duplicate request (should return same result)
curl -X POST http://localhost:3000/api/campaigns/CAMPAIGN_ID/send \
  -H "Idempotency-Key: abc123-def456-ghi789"
```

**Expected Behavior:**

- ✅ Same response returned for duplicate key
- ✅ No duplicate deliveries created
- ✅ Response includes idempotency status

---

### 16. Rate Limiting ✅

**Endpoint:** All `/api/*` endpoints

**How to Test (When Implemented):**

```bash
# Make 100+ requests rapidly
for i in {1..150}; do
  curl http://localhost:3000/api/campaigns
done
```

**Expected Behavior:**

- ✅ First 100 requests succeed
- ✅ Requests 101+ return 429 Too Many Requests
- ✅ Rate limit resets after window period

---

### 17. Pagination ❌ (Not Implemented)

**Endpoint:** `GET /api/campaigns/:campaignId/contacts?limit=50&cursor=abc123`

**How to Test (When Implemented):**

```bash
# First page
curl "http://localhost:3000/api/campaigns/CAMPAIGN_ID/contacts?limit=50"

# Next page
curl "http://localhost:3000/api/campaigns/CAMPAIGN_ID/contacts?limit=50&cursor=xyz789"
```

**Expected Response:**

```json
{
  "data": [...],
  "nextCursor": "xyz789",
  "hasMore": true
}
```

**Expected Behavior:**

- ✅ Returns limited results
- ✅ Provides cursor for next page
- ✅ `hasMore` indicates if more pages exist

---

### 18. Scheduled Campaigns ❌ (Not Implemented)

**Endpoint:** `POST /api/campaigns/:campaignId/retry`

**How to Test (When Implemented):**

```bash
# Retry all failed
curl -X POST http://localhost:3000/api/campaigns/CAMPAIGN_ID/retry

# Retry specific deliveries
curl -X POST http://localhost:3000/api/campaigns/CAMPAIGN_ID/retry \
  -H "Content-Type: application/json" \
  -d '{
    "deliveryIds": ["id1", "id2"]
  }'
```

**Expected Behavior:**

- ✅ Only failed deliveries retried
- ✅ New delivery records created
- ✅ Returns retry summary

---

### 19. GSM vs Unicode Segmentation ✅

**Feature:** Automatic detection of GSM-7 vs Unicode encoding and SMS segment calculation.

**How It Works:**

- Detects if message uses GSM-7 (160/153 chars per segment) or Unicode (70/67 chars per segment)
- Calculates number of segments required
- Stores segment info in delivery records
- Shows segment statistics in campaign stats

**Test:**

```bash
# 1. Create campaign with GSM-7 message
curl -X POST http://localhost:3456/api/campaigns \
  -H "Content-Type: application/json" \
  -d '{
    "name": "GSM Test",
    "messageTemplate": "Hello {first_name}, this is a GSM-7 message!"
  }'

# 2. Create campaign with Unicode message (emoji)
curl -X POST http://localhost:3456/api/campaigns \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Unicode Test",
    "messageTemplate": "Hello {first_name}! 🎉"
  }'

# 3. Send campaigns and check delivery records
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/send
curl http://localhost:3456/api/campaigns/CAMPAIGN_ID/deliveries
```

**Expected Response (Delivery):**

```json
{
  "id": "...",
  "encoding": "GSM-7",
  "segmentCount": 1,
  "charactersUsed": 35,
  "renderedMessage": "Hello John, this is a GSM-7 message!"
}
```

**Expected Response (Stats):**

```json
{
  "totalSegments": 10,
  "avgSegmentsPerMessage": 1.2,
  "encodingBreakdown": {
    "gsm7": 8,
    "unicode": 2
  },
  "avgCharactersPerMessage": 120.5
}
```

**Edge Cases to Test:**

- ✅ Short GSM-7 message → 1 segment, 160 char limit
- ✅ Long GSM-7 message → Multiple segments, 153 chars per segment
- ✅ Unicode message → 70 chars per segment (single), 67 (multipart)
- ✅ Extended GSM-7 chars (€) → Count as 2 characters
- ✅ Mixed content → Unicode encoding (any Unicode char forces Unicode)

**Pass Criteria:**

- ✅ Correctly detects GSM-7 vs Unicode
- ✅ Calculates segment count correctly
- ✅ Accounts for extended GSM-7 characters
- ✅ Stores segment info in delivery records
- ✅ Shows segment stats in campaign stats
- ✅ Frontend displays segment information

**See:** `SEGMENTATION-TESTING.md` for detailed testing guide

**Endpoint:** `POST /api/opt-out`

**How to Test (When Implemented):**

```bash
# Opt out
curl -X POST http://localhost:3000/api/opt-out \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "+15551234567"
  }'

# Try to send to opted-out number
curl -X POST http://localhost:3000/api/campaigns/CAMPAIGN_ID/send
```

**Expected Behavior:**

- ✅ Opted-out numbers skipped during send
- ✅ Opt-out recorded in database
- ✅ Cannot add opted-out number to campaign

---

**Endpoint:** `POST /api/campaigns/:campaignId/send`

**How to Test (When Implemented):**

```bash
# GSM message (160 chars max per segment)
curl -X POST http://localhost:3000/api/campaigns/CAMPAIGN_ID/send

# Unicode message (70 chars max per segment)
curl -X POST http://localhost:3000/api/campaigns/CAMPAIGN_ID/send
```

**Expected Behavior:**

- ✅ Delivery records include `encoding` field (GSM-7 or UCS-2)
- ✅ Delivery records include `segmentCount`
- ✅ Multi-segment messages tracked correctly

---

## Integration Testing

### Complete Workflow Test

**Scenario:** Create campaign, add contacts, send, check stats

```bash
# 1. Create campaign
CAMPAIGN_ID=$(curl -X POST http://localhost:3000/api/campaigns \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","messageTemplate":"Hi {first_name}!"}' \
  | jq -r '.id')

# 2. Add contacts
curl -X POST http://localhost:3000/api/campaigns/$CAMPAIGN_ID/contacts/batch \
  -H "Content-Type: application/json" \
  -d '{
    "contacts": [
      {"phone": "+15551111111", "firstName": "Alice"},
      {"phone": "+15552222222", "firstName": "Bob"}
    ]
  }'

# 3. Send campaign
curl -X POST http://localhost:3000/api/campaigns/$CAMPAIGN_ID/send

# 4. Check stats
curl http://localhost:3000/api/campaigns/$CAMPAIGN_ID/stats

# 5. View deliveries
curl http://localhost:3000/api/campaigns/$CAMPAIGN_ID/deliveries
```

**Pass Criteria:**

- ✅ All steps complete successfully
- ✅ Stats match deliveries
- ✅ Messages personalized correctly

---

## Frontend Testing

### Manual UI Testing

1. **Start Frontend:**

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

2. **Test Campaign List:**

   - Navigate to `http://localhost:3001`
   - Verify campaigns display
   - Click "New Campaign" button

3. **Test Create Campaign:**

   - Fill form with name and template
   - Submit form
   - Verify redirect to campaign detail page

4. **Test Add Contacts:**

   - Navigate to campaign detail
   - Add single contact
   - Add batch contacts
   - Verify contacts appear in list

5. **Test Send Campaign:**

   - Click "Send Campaign" button
   - Verify delivery records appear
   - Check stats update

6. **Test View Deliveries:**
   - Scroll to deliveries section
   - Verify sent/failed status displayed
   - Verify personalized messages shown

---

## Unit Tests

**Run Tests:**

```bash
cd sms-campaign-api
npm test
```

**Test Coverage:**

- ✅ Phone validation (`tests/phone.test.ts`)
- ✅ Template rendering (`tests/template.test.ts`)

**Add More Tests:**

```bash
npm run test:watch
```

---

## Performance Testing

### Load Testing (Optional)

**Using Apache Bench:**

```bash
# Test GET endpoint
ab -n 1000 -c 10 http://localhost:3000/api/campaigns

# Test POST endpoint
ab -n 100 -c 5 -p campaign.json -T application/json \
  http://localhost:3000/api/campaigns
```

**Expected:**

- ✅ All requests return 200/201
- ✅ Response time < 100ms for GET
- ✅ Response time < 500ms for POST

---

## Troubleshooting

### Common Issues

1. **Port Already in Use**

   ```bash
   # Change port in .env
   PORT=3456
   ```

2. **Database Locked**

   ```bash
   # Reset database
   npm run db:reset
   ```

3. **CORS Errors (Frontend)**

   - Check `NEXT_PUBLIC_API_URL` in frontend `.env.local`
   - Verify API server is running

4. **Validation Errors**
   - Check request body matches schema
   - Verify Content-Type header is `application/json`

---

## Test Checklist Summary

### MVP Features ✅

- [x] Health Check
- [x] Create Campaign
- [x] Get All Campaigns
- [x] Get Campaign by ID
- [x] Add Single Contact
- [x] Add Batch Contacts
- [x] Get Contacts
- [x] Send Campaign
- [x] Get Campaign Stats
- [x] Get Deliveries

### Optional Features ❌

- [ ] Idempotency
- [ ] Rate Limiting
- [ ] Pagination
- [ ] Retry Failed Messages
- [ ] STOP/Opt-Out
- [ ] GSM/Unicode Segmentation
- [ ] Scheduled Campaigns
- [ ] Multi-Tenant
- [ ] Webhooks

### Testing Infrastructure ✅

- [x] Unit Tests (phone, template)
- [x] Manual API Testing
- [x] Frontend Testing
- [ ] Integration Tests
- [ ] E2E Tests

---

**Last Updated:** [Current Date]  
**API Version:** 1.0.0  
**Test Coverage:** ~30% (Unit tests only)
