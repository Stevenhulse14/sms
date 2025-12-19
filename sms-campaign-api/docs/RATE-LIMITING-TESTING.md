# Testing Rate Limiting Feature

## Overview

Rate limiting protects your API from being overloaded by limiting the number of requests per IP address.

**Two Rate Limits:**

1. **General API**: 100 requests per 15 minutes per IP
2. **Send Campaign**: 10 requests per hour per IP (stricter)

---

## Testing General API Rate Limiting

### Test 1: Normal Usage (Should Work)

```bash
# Make 50 requests (under the limit)
for i in {1..50}; do
  curl http://localhost:3000/api/campaigns
done
```

**Expected:** All requests return 200 OK

### Test 2: Exceed Rate Limit (Should Get 429)

```bash
# Make 101 requests (over the limit of 100)
for i in {1..101}; do
  curl http://localhost:3000/api/campaigns
done
```

**Expected:**

- First 100 requests: 200 OK
- Request 101+: 429 Too Many Requests
- Response body:
  ```json
  {
    "error": "Too many requests",
    "message": "Too many requests from this IP, please try again later."
  }
  ```

### Test 3: Check Rate Limit Headers

```bash
curl -i http://localhost:3000/api/campaigns
```

**Expected Headers:**

```
RateLimit-Limit: 100
RateLimit-Remaining: 99
RateLimit-Reset: 1234567890
```

---

## Testing Send Campaign Rate Limiting

### Test 1: Normal Usage (Should Work)

```bash
CAMPAIGN_ID="your-campaign-id"

# Send campaign 5 times (under the limit of 10/hour)
for i in {1..5}; do
  curl -X POST http://localhost:3000/api/campaigns/$CAMPAIGN_ID/send
done
```

**Expected:** All requests return 200 OK

### Test 2: Exceed Send Campaign Limit (Should Get 429)

```bash
CAMPAIGN_ID="your-campaign-id"

# Send campaign 11 times (over the limit of 10/hour)
for i in {1..11}; do
  curl -X POST http://localhost:3000/api/campaigns/$CAMPAIGN_ID/send
done
```

**Expected:**

- First 10 requests: 200 OK
- Request 11+: 429 Too Many Requests
- Response body:
  ```json
  {
    "error": "Rate limit exceeded",
    "message": "Too many campaign sends from this IP. Please wait before sending again."
  }
  ```

---

## Frontend Testing

### Test Rate Limit from Browser

1. **Open browser console** (F12)
2. **Make rapid requests:**

```javascript
// Make 101 rapid requests to trigger rate limit
for (let i = 0; i < 101; i++) {
  fetch("http://localhost:3000/api/campaigns").then((r) => {
    if (r.status === 429) {
      console.log(`Request ${i + 1}: Rate limited!`, r.status);
    } else {
      console.log(`Request ${i + 1}: OK`, r.status);
    }
  });
}
```

**Expected:**

- First 100: Status 200
- Request 101+: Status 429

### Test Send Campaign Rate Limit

```javascript
const campaignId = "your-campaign-id";

// Try to send 11 times
for (let i = 0; i < 11; i++) {
  fetch(`http://localhost:3000/api/campaigns/${campaignId}/send`, {
    method: "POST",
  })
    .then((r) => {
      if (r.status === 429) {
        console.log(`Send ${i + 1}: Rate limited!`);
        return r.json();
      } else {
        console.log(`Send ${i + 1}: OK`);
      }
    })
    .then((data) => {
      if (data) console.log("Error:", data);
    });
}
```

---

## Rate Limit Behavior

### How It Works

1. **Tracks by IP Address**: Each unique IP gets its own limit
2. **Sliding Window**: Uses a sliding 15-minute window (or 1 hour for sends)
3. **Automatic Reset**: Limits reset automatically after the time window
4. **Headers Included**: Response includes rate limit info in headers

### Rate Limit Headers

When making requests, check these headers:

- `RateLimit-Limit`: Maximum requests allowed (100 or 10)
- `RateLimit-Remaining`: Requests remaining in current window
- `RateLimit-Reset`: Unix timestamp when limit resets

### Example Response Headers

```
HTTP/1.1 200 OK
RateLimit-Limit: 100
RateLimit-Remaining: 95
RateLimit-Reset: 1734624000
```

When rate limited:

```
HTTP/1.1 429 Too Many Requests
RateLimit-Limit: 100
RateLimit-Remaining: 0
RateLimit-Reset: 1734624000
```

---

## Testing Checklist

- [ ] Normal API requests work (under 100 requests)
- [ ] API rate limit triggers at 101st request
- [ ] 429 error returned with proper message
- [ ] Rate limit headers present in responses
- [ ] Send campaign works (under 10 requests/hour)
- [ ] Send campaign rate limit triggers at 11th request
- [ ] Different IPs have separate limits
- [ ] Limits reset after time window

---

## Troubleshooting

### Rate Limit Not Working?

1. **Check middleware is applied:**

   - Look for rate limit logs in console
   - Check that `apiRateLimiter` is in `app.ts`

2. **Check IP detection:**

   - Rate limiting uses `req.ip` from Express
   - Behind a proxy? May need to configure `trust proxy`

3. **Check time windows:**
   - General API: 15 minutes
   - Send Campaign: 1 hour

### Behind a Proxy/Reverse Proxy?

If your API is behind a proxy (like nginx), you may need to configure Express to trust the proxy:

```typescript
// In app.ts
app.set("trust proxy", 1); // Trust first proxy
```

This ensures `req.ip` gets the real client IP, not the proxy IP.

---

## Production Considerations

**Current Implementation:**

- In-memory storage (resets on server restart)
- Per-server limits (not shared across instances)

**For Production:**

- Use Redis-backed rate limiting for distributed systems
- Store limits in Redis so they persist across server restarts
- Share limits across multiple server instances

**Example Redis-backed limiter:**

```typescript
import RedisStore from "rate-limit-redis";
import Redis from "ioredis";

const redis = new Redis(process.env.REDIS_URL);

export const apiRateLimiter = rateLimit({
  store: new RedisStore({
    client: redis,
  }),
  windowMs: 15 * 60 * 1000,
  max: 100,
});
```

---

## Summary

✅ **General API**: 100 requests / 15 minutes  
✅ **Send Campaign**: 10 requests / hour  
✅ **Error**: 429 Too Many Requests  
✅ **Headers**: Rate limit info included

Rate limiting is now protecting your API! 🛡️
