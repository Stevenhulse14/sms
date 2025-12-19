# Retry Failed Messages Testing Guide

## Overview

The Retry Failed Messages feature allows you to retry sending SMS to contacts that previously failed. This is useful when temporary failures occur (network issues, carrier problems, etc.) and you want to attempt delivery again.

## Endpoint

**POST** `/api/campaigns/:campaignId/retry`

### Request Body (Optional)

```json
{
  "deliveryIds": ["delivery-id-1", "delivery-id-2"]
}
```

- **`deliveryIds`** (optional): Array of specific delivery IDs to retry
  - If omitted, retries **all** failed deliveries for the campaign
  - If provided, only retries the specified failed deliveries

## Testing Scenarios

### 1. Retry All Failed Deliveries

**Test:**
```bash
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/retry \
  -H "Content-Type: application/json"
```

**Expected Response:**
```json
{
  "campaignId": "clx123...",
  "campaignName": "Summer Sale",
  "totalRetried": 5,
  "retriedSent": 4,
  "retriedFailed": 1,
  "deliveries": [
    {
      "id": "clx456...",
      "campaignId": "clx123...",
      "contactId": "clx789...",
      "status": "SENT",
      "renderedMessage": "Hi John, check out our sale!",
      "errorMessage": null,
      "createdAt": "2024-12-19T14:30:00.000Z"
    },
    ...
  ]
}
```

**What Happens:**
- Finds all failed deliveries for the campaign
- Creates new delivery records for each retry attempt
- Skips opted-out contacts (they won't be retried)
- Returns summary with counts and new delivery records

### 2. Retry Specific Deliveries

**Test:**
```bash
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/retry \
  -H "Content-Type: application/json" \
  -d '{
    "deliveryIds": ["delivery-id-1", "delivery-id-2"]
  }'
```

**Expected Response:**
```json
{
  "campaignId": "clx123...",
  "campaignName": "Summer Sale",
  "totalRetried": 2,
  "retriedSent": 1,
  "retriedFailed": 1,
  "deliveries": [...]
}
```

**What Happens:**
- Only retries the specified delivery IDs
- Ignores delivery IDs that don't exist or aren't failed
- Creates new delivery records for retry attempts

### 3. No Failed Deliveries

**Test:**
```bash
# Campaign with no failed deliveries
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/retry \
  -H "Content-Type: application/json"
```

**Expected Response:**
```json
{
  "error": "No failed deliveries found to retry"
}
```

**Status Code:** `400 Bad Request`

### 4. Campaign Not Found

**Test:**
```bash
curl -X POST http://localhost:3456/api/campaigns/invalid-id/retry \
  -H "Content-Type: application/json"
```

**Expected Response:**
```json
{
  "error": "Campaign not found"
}
```

**Status Code:** `404 Not Found`

### 5. Retry Skips Opted-Out Contacts

**Test:**
```bash
# 1. Opt out a contact
curl -X POST http://localhost:3456/api/opt-out \
  -H "Content-Type: application/json" \
  -d '{"phone": "+15551234567"}'

# 2. Retry failed deliveries
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/retry \
  -H "Content-Type: application/json"
```

**Expected Behavior:**
- Opted-out contacts are skipped (not retried)
- No new delivery records created for opted-out contacts
- `totalRetried` count excludes opted-out contacts

## Frontend Testing

### Using the Frontend

1. Navigate to a campaign detail page
2. View the deliveries list
3. Identify failed deliveries (status: "FAILED")
4. Use the retry endpoint via API client or curl

**Note:** The frontend doesn't currently have a UI button for retry, but you can use the browser console or API testing tools.

## Integration with Other Features

### Idempotency
- Retry requests can use idempotency keys
- Each retry creates new delivery records (not idempotent by default)
- To make retries idempotent, include `Idempotency-Key` header

### Rate Limiting
- Retry endpoint is subject to general API rate limiting (100 req/15min)
- Not subject to stricter send campaign rate limit (10 req/hour)

### Opt-Out Handling
- Opted-out contacts are automatically skipped
- No delivery records created for opted-out contacts
- Ensures legal compliance

## Edge Cases

### Invalid Delivery IDs
- If you provide invalid delivery IDs, they're silently ignored
- Only valid failed deliveries are retried

### Mixed Status Deliveries
- Only deliveries with `status: "FAILED"` are retried
- Successful deliveries are ignored

### Multiple Retries
- You can retry the same failed delivery multiple times
- Each retry creates a new delivery record
- Original failed delivery remains unchanged

## Best Practices

1. **Check for failures first**: Use GET `/api/campaigns/:id/deliveries` to see failed deliveries
2. **Retry specific failures**: If only some deliveries failed, retry those specific ones
3. **Monitor retry success**: Check the `retriedSent` vs `retriedFailed` counts
4. **Respect opt-outs**: The system automatically skips opted-out contacts
5. **Use idempotency**: If retrying programmatically, use idempotency keys to prevent duplicates

## Example Workflow

```bash
# 1. Send a campaign
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/send

# 2. Check deliveries for failures
curl http://localhost:3456/api/campaigns/CAMPAIGN_ID/deliveries

# 3. Retry failed deliveries
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/retry \
  -H "Content-Type: application/json"

# 4. Verify retry results
curl http://localhost:3456/api/campaigns/CAMPAIGN_ID/deliveries
```

## Troubleshooting

### "No failed deliveries found to retry"
- Check that the campaign has failed deliveries: `GET /api/campaigns/:id/deliveries`
- Filter deliveries by `status: "FAILED"`

### Retry still fails
- This is expected - retries have the same 7% failure rate as initial sends
- You can retry multiple times if needed
- Check error messages in delivery records for specific failure reasons

### Opted-out contacts still being retried
- This shouldn't happen - opted-out contacts are automatically skipped
- Verify opt-out status: Check `isOptedOut` field in contact records
- Ensure opt-out was successful: `POST /api/opt-out` should return `optedOutCount > 0`

