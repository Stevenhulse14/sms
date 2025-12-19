# Opt-Out Handling Testing Guide

## Overview

The Opt-Out feature allows recipients to stop receiving SMS messages. This is a legal requirement (TCPA, GDPR, etc.) and ensures compliance with regulations. When a contact opts out, they are automatically skipped during campaign sends.

## Endpoints

### Opt Out
**POST** `/api/opt-out`

### Opt In (Opt Back In)
**POST** `/api/opt-out/in`

## Database Schema

The `Contact` model includes:
- `isOptedOut`: Boolean flag (default: `false`)
- `optedOutAt`: Timestamp when contact opted out (nullable)

## Testing Scenarios

### 1. Opt Out a Phone Number

**Test:**
```bash
curl -X POST http://localhost:3456/api/opt-out \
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

**What Happens:**
- Phone number is normalized to E.164 format (`+15551234567`)
- All contacts with this phone number across all campaigns are opted out
- `isOptedOut` is set to `true`
- `optedOutAt` is set to current timestamp
- Returns count of contacts that were opted out

### 2. Opt Out with Different Phone Formats

**Test:**
```bash
# Format 1: With dashes
curl -X POST http://localhost:3456/api/opt-out \
  -H "Content-Type: application/json" \
  -d '{"phone": "555-123-4567"}'

# Format 2: With parentheses
curl -X POST http://localhost:3456/api/opt-out \
  -H "Content-Type: application/json" \
  -d '{"phone": "(555) 123-4567"}'

# Format 3: E.164 format
curl -X POST http://localhost:3456/api/opt-out \
  -H "Content-Type: application/json" \
  -d '{"phone": "+15551234567"}'
```

**Expected Behavior:**
- All formats normalize to `+15551234567`
- Same contacts are opted out regardless of input format
- Phone validation ensures valid format

### 3. Invalid Phone Number

**Test:**
```bash
curl -X POST http://localhost:3456/api/opt-out \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "invalid"
  }'
```

**Expected Response:**
```json
{
  "error": "Invalid phone number format"
}
```

**Status Code:** `400 Bad Request`

### 4. Phone Number Not in Any Campaign

**Test:**
```bash
curl -X POST http://localhost:3456/api/opt-out \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "+19999999999"
  }'
```

**Expected Response:**
```json
{
  "message": "Phone number opted out successfully",
  "phone": "+19999999999",
  "optedOutCount": 0
}
```

**What Happens:**
- Returns success (no error)
- `optedOutCount` is 0 (no contacts found)
- If contact is added later, they'll already be opted out

### 5. Already Opted Out

**Test:**
```bash
# First opt-out
curl -X POST http://localhost:3456/api/opt-out \
  -H "Content-Type: application/json" \
  -d '{"phone": "+15551234567"}'

# Second opt-out (already opted out)
curl -X POST http://localhost:3456/api/opt-out \
  -H "Content-Type: application/json" \
  -d '{"phone": "+15551234567"}'
```

**Expected Response:**
```json
{
  "message": "Phone number opted out successfully",
  "phone": "+15551234567",
  "optedOutCount": 0
}
```

**What Happens:**
- No error returned
- `optedOutCount` is 0 (contacts already opted out)
- `optedOutAt` timestamp is not updated (remains original)

### 6. Opt Back In

**Test:**
```bash
# 1. Opt out
curl -X POST http://localhost:3456/api/opt-out \
  -H "Content-Type: application/json" \
  -d '{"phone": "+15551234567"}'

# 2. Opt back in
curl -X POST http://localhost:3456/api/opt-out/in \
  -H "Content-Type: application/json" \
  -d '{"phone": "+15551234567"}'
```

**Expected Response:**
```json
{
  "message": "Phone number opted back in successfully",
  "phone": "+15551234567",
  "optedInCount": 3
}
```

**What Happens:**
- `isOptedOut` is set to `false`
- `optedOutAt` is set to `null`
- Contact can receive messages again

### 7. Opt In When Not Opted Out

**Test:**
```bash
# Contact not opted out
curl -X POST http://localhost:3456/api/opt-out/in \
  -H "Content-Type: application/json" \
  -d '{"phone": "+15551234567"}'
```

**Expected Response:**
```json
{
  "message": "Phone number opted back in successfully",
  "phone": "+15551234567",
  "optedInCount": 0
}
```

**What Happens:**
- No error returned
- `optedInCount` is 0 (contacts weren't opted out)
- No changes made

## Campaign Send Behavior

### 8. Send Campaign Skips Opted-Out Contacts

**Test:**
```bash
# 1. Opt out a contact
curl -X POST http://localhost:3456/api/opt-out \
  -H "Content-Type: application/json" \
  -d '{"phone": "+15551234567"}'

# 2. Send campaign
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/send
```

**Expected Behavior:**
- Opted-out contact is **skipped** (not sent to)
- No delivery record created for opted-out contact
- `total` count excludes opted-out contacts
- `sent` and `failed` counts reflect only active contacts

**Example Response:**
```json
{
  "campaignId": "clx123...",
  "campaignName": "Summer Sale",
  "total": 9,  // 10 contacts - 1 opted out = 9
  "sent": 8,
  "failed": 1,
  "deliveries": [
    // Only 9 deliveries (opted-out contact excluded)
  ]
}
```

### 9. Retry Failed Messages Skips Opted-Out Contacts

**Test:**
```bash
# 1. Opt out a contact that has a failed delivery
curl -X POST http://localhost:3456/api/opt-out \
  -H "Content-Type: application/json" \
  -d '{"phone": "+15551234567"}'

# 2. Retry failed deliveries
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/retry
```

**Expected Behavior:**
- Opted-out contact's failed delivery is **not retried**
- No new delivery record created
- `totalRetried` excludes opted-out contacts

## Frontend Testing

### View Opt-Out Status

1. Navigate to campaign detail page
2. View contacts list
3. Opted-out contacts show:
   - Red "Opted Out" badge
   - Ban icon instead of user icon

### Opt-Out via Frontend (Future Enhancement)

Currently, opt-out must be done via API. Future enhancement could include:
- "Opt Out" button in contact list
- SMS reply handling (e.g., "STOP" keyword)
- Opt-out link in SMS messages

## Integration with Other Features

### Idempotency
- Opt-out requests can use idempotency keys
- Multiple opt-out requests with same key return same result

### Rate Limiting
- Opt-out endpoint is subject to general API rate limiting (100 req/15min)
- Not subject to stricter send campaign rate limit

### Retry Failed Messages
- Opted-out contacts are automatically skipped during retries
- Ensures compliance even when retrying

## Edge Cases

### Multiple Campaigns
- Opting out affects **all** contacts with that phone number
- Works across multiple campaigns
- Single opt-out request can affect many contacts

### Phone Number Normalization
- Different formats normalize to same E.164 format
- `(555) 123-4567` = `555-123-4567` = `+15551234567`
- All contacts with normalized number are opted out

### Contact Added After Opt-Out
- If a contact is added after their phone was opted out, they're already opted out
- Check `isOptedOut` field when adding contacts (future enhancement)

## Legal Compliance

### TCPA (US)
- Recipients must be able to opt out easily
- Opt-out requests must be honored immediately
- Cannot send to opted-out numbers

### GDPR (EU)
- Right to withdraw consent
- Must honor opt-out requests
- Data processing restrictions

### Best Practices
1. **Immediate effect**: Opt-out takes effect immediately
2. **Persistent**: Opt-out persists across campaigns
3. **Reversible**: Opt-in allows recipients to opt back in
4. **Audit trail**: `optedOutAt` timestamp tracks when opt-out occurred

## Example Workflow

```bash
# 1. Create campaign and add contacts
curl -X POST http://localhost:3456/api/campaigns \
  -H "Content-Type: application/json" \
  -d '{"name": "Test Campaign", "messageTemplate": "Hi {first_name}!"}'

curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/contacts \
  -H "Content-Type: application/json" \
  -d '{"phone": "+15551234567", "firstName": "John"}'

# 2. Send campaign (contact receives message)
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/send

# 3. Contact opts out
curl -X POST http://localhost:3456/api/opt-out \
  -H "Content-Type: application/json" \
  -d '{"phone": "+15551234567"}'

# 4. Send campaign again (contact skipped)
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/send
# Contact is not sent to

# 5. Contact opts back in
curl -X POST http://localhost:3456/api/opt-out/in \
  -H "Content-Type: application/json" \
  -d '{"phone": "+15551234567"}'

# 6. Send campaign again (contact receives message)
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/send
# Contact receives message again
```

## Troubleshooting

### Contact Still Receiving Messages
- Verify opt-out was successful: Check `isOptedOut` field
- Check phone number normalization: Ensure phone matches exactly
- Verify campaign send: Check delivery records

### Opt-Out Not Working
- Check phone number format: Must be valid format
- Verify API response: Should return `optedOutCount > 0`
- Check database: Query `Contact` table for `isOptedOut = true`

### Multiple Contacts with Same Phone
- All contacts with same phone are opted out together
- This is by design (phone-based opt-out, not contact-based)
- Ensures consistent opt-out behavior

