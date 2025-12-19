# Testing Idempotency Feature

## Frontend Testing Guide

### Automatic Idempotency (Built-in Protection)

The frontend automatically prevents duplicate sends from rapid button clicks:

1. **Start your servers:**

   ```bash
   # Terminal 1: Backend
   cd sms-campaign-api
   npm run dev

   # Terminal 2: Frontend
   cd frontend
   npm run dev
   ```

2. **Navigate to a campaign:**

   - Go to `http://localhost:3001` (or your frontend port)
   - Click on any campaign
   - Make sure the campaign has contacts

3. **Test rapid clicks:**
   - Click "Send Campaign" button
   - **Immediately click it again** (within a few seconds)
   - The second click should return a cached result
   - You should see toast: "Campaign already sent - showing cached result"
   - **No duplicate deliveries** should be created

### Manual Testing with Browser Console

For more control, you can test with a fixed idempotency key:

1. **Open browser console** (F12 or Cmd+Option+I)

2. **Send campaign with a specific key:**

   ```javascript
   // Replace CAMPAIGN_ID with your actual campaign ID
   const campaignId = "cmxxxxx...";
   const idempotencyKey = "test-key-123";

   // First send
   fetch(`http://localhost:3000/api/campaigns/${campaignId}/send`, {
     method: "POST",
     headers: {
       "Content-Type": "application/json",
       "Idempotency-Key": idempotencyKey,
     },
   })
     .then((r) => r.json())
     .then((data) => {
       console.log("First send:", data);
       console.log("Deliveries created:", data.deliveries.length);
     });
   ```

3. **Send again with the SAME key:**

   ```javascript
   // Second send with same key (should return cached result)
   fetch(`http://localhost:3000/api/campaigns/${campaignId}/send`, {
     method: "POST",
     headers: {
       "Content-Type": "application/json",
       "Idempotency-Key": idempotencyKey, // Same key!
     },
   })
     .then((r) => r.json())
     .then((data) => {
       console.log("Second send:", data);
       console.log("Idempotent:", data.idempotent); // Should be true
       console.log("Deliveries:", data.deliveries.length); // Same as first
     });
   ```

4. **Verify no duplicates:**
   - Check the deliveries count - should be the same
   - Check the database - no new delivery records should be created

### Testing via Frontend Hook (Advanced)

You can also test programmatically using the React hook:

```javascript
// In browser console on campaign page
import { sendCampaign } from "@/hooks/use-campaigns";

const campaignId = "cmxxxxx...";
const testKey = "manual-test-key-456";

// First send
await sendCampaign(campaignId, testKey);

// Second send with same key (should be cached)
await sendCampaign(campaignId, testKey);
```

### Visual Indicators

When idempotency is working:

1. **Toast notification:**

   - First send: "Campaign sent - Your SMS campaign has been sent to all contacts."
   - Cached result: "Campaign already sent - This campaign was already sent with the same idempotency key. Showing cached result."

2. **Response includes `idempotent: true`:**
   - Check browser Network tab
   - Look at the response JSON
   - Should include `"idempotent": true` for cached results

### Expected Behavior

✅ **What should happen:**

- First send creates delivery records
- Second send with same key returns cached result instantly
- No duplicate deliveries in database
- Stats remain the same
- Response includes `idempotent: true` flag

❌ **What should NOT happen:**

- Duplicate delivery records
- Different sent/failed counts
- New database entries on second send

### Debugging

If idempotency isn't working:

1. **Check Network tab:**

   - Verify `Idempotency-Key` header is being sent
   - Check response status (should be 200, not 201)

2. **Check browser console:**

   - Look for any errors
   - Verify the key is consistent

3. **Check backend logs:**

   - Should see "Returning cached result" message
   - Or "Creating new send batch" message

4. **Check database:**
   ```bash
   cd sms-campaign-api
   npm run db:studio
   ```
   - Look at `SendBatch` table
   - Should see entries with idempotency keys
   - Check `Delivery` table - no duplicates

### Testing Checklist

- [ ] Rapid button clicks don't create duplicates
- [ ] Same idempotency key returns cached result
- [ ] Different keys create new sends
- [ ] Toast notifications show correct messages
- [ ] Response includes `idempotent` flag
- [ ] Database has no duplicate deliveries
- [ ] Stats remain consistent

---

## Backend Testing (cURL)

For backend-only testing:

```bash
# Set your campaign ID
CAMPAIGN_ID="cmxxxxx..."

# First send
curl -X POST http://localhost:3000/api/campaigns/$CAMPAIGN_ID/send \
  -H "Idempotency-Key: test-key-123" \
  -H "Content-Type: application/json"

# Second send with same key (should return cached)
curl -X POST http://localhost:3000/api/campaigns/$CAMPAIGN_ID/send \
  -H "Idempotency-Key: test-key-123" \
  -H "Content-Type: application/json"
```

The second request should return the same result instantly without creating new deliveries.
