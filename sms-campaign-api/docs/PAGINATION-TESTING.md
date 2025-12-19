# Pagination Testing Guide

## Overview

Pagination allows efficient retrieval of large datasets by returning results in smaller chunks. This prevents timeouts and reduces memory usage.

## Endpoints with Pagination

All paginated endpoints support:
- `limit` - Number of items per page (default: 50, max: 100)
- `cursor` - Cursor for next page (from previous response)

### 1. Get Contacts (Paginated)
**GET** `/api/campaigns/:campaignId/contacts`

### 2. Get Deliveries (Paginated)
**GET** `/api/campaigns/:campaignId/deliveries`

### 3. Get Campaign Jobs (Paginated)
**GET** `/api/campaigns/:campaignId/jobs`

## Pagination Format

### Request
```bash
GET /api/campaigns/:campaignId/contacts?limit=25&cursor=abc123
```

### Response
```json
{
  "data": [...],           // Array of items
  "nextCursor": "xyz789",  // Cursor for next page (null if last page)
  "hasMore": true,         // Boolean indicating if more pages exist
  "total": 25              // Number of items in this page
}
```

## Testing Scenarios

### 1. First Page (No Cursor)

**Test:**
```bash
curl "http://localhost:3456/api/campaigns/CAMPAIGN_ID/contacts?limit=10"
```

**Expected Response:**
```json
{
  "data": [
    { "id": "contact1", ... },
    { "id": "contact2", ... },
    ...
  ],
  "nextCursor": "contact10",
  "hasMore": true,
  "total": 10
}
```

**Behavior:**
- ✅ Returns first 10 contacts
- ✅ `nextCursor` contains ID of last contact
- ✅ `hasMore: true` if more contacts exist

### 2. Next Page (With Cursor)

**Test:**
```bash
# Use cursor from previous response
curl "http://localhost:3456/api/campaigns/CAMPAIGN_ID/contacts?limit=10&cursor=contact10"
```

**Expected Response:**
```json
{
  "data": [
    { "id": "contact11", ... },
    { "id": "contact12", ... },
    ...
  ],
  "nextCursor": "contact20",
  "hasMore": true,
  "total": 10
}
```

**Behavior:**
- ✅ Returns contacts after the cursor
- ✅ Continues pagination seamlessly
- ✅ No duplicates from previous page

### 3. Last Page

**Test:**
```bash
curl "http://localhost:3456/api/campaigns/CAMPAIGN_ID/contacts?limit=10&cursor=lastContactId"
```

**Expected Response:**
```json
{
  "data": [
    { "id": "contact91", ... },
    { "id": "contact92", ... }
  ],
  "nextCursor": null,
  "hasMore": false,
  "total": 2
}
```

**Behavior:**
- ✅ Returns remaining contacts
- ✅ `nextCursor: null` indicates last page
- ✅ `hasMore: false` confirms no more pages

### 4. Custom Limit

**Test:**
```bash
curl "http://localhost:3456/api/campaigns/CAMPAIGN_ID/contacts?limit=5"
```

**Expected Behavior:**
- ✅ Returns exactly 5 contacts
- ✅ Respects custom limit
- ✅ Max limit is 100 (clamped automatically)

### 5. Limit Validation

**Test:**
```bash
# Test with limit > 100 (should clamp to 100)
curl "http://localhost:3456/api/campaigns/CAMPAIGN_ID/contacts?limit=200"

# Test with limit < 1 (should clamp to 1)
curl "http://localhost:3456/api/campaigns/CAMPAIGN_ID/contacts?limit=0"
```

**Expected Behavior:**
- ✅ Limits > 100 are clamped to 100
- ✅ Limits < 1 are clamped to 1
- ✅ No errors, graceful handling

### 6. Empty Results

**Test:**
```bash
# Campaign with no contacts
curl "http://localhost:3456/api/campaigns/EMPTY_CAMPAIGN_ID/contacts"
```

**Expected Response:**
```json
{
  "data": [],
  "nextCursor": null,
  "hasMore": false,
  "total": 0
}
```

**Behavior:**
- ✅ Returns empty array
- ✅ `hasMore: false`
- ✅ `nextCursor: null`

### 7. Paginate Through All Results

**Test Script:**
```bash
#!/bin/bash
CAMPAIGN_ID="your-campaign-id"
CURSOR=""
PAGE=1

while true; do
  URL="http://localhost:3456/api/campaigns/$CAMPAIGN_ID/contacts?limit=10"
  if [ -n "$CURSOR" ]; then
    URL="$URL&cursor=$CURSOR"
  fi
  
  RESPONSE=$(curl -s "$URL")
  echo "Page $PAGE:"
  echo "$RESPONSE" | jq '.total, .hasMore, .nextCursor'
  
  HAS_MORE=$(echo "$RESPONSE" | jq -r '.hasMore')
  if [ "$HAS_MORE" = "false" ]; then
    break
  fi
  
  CURSOR=$(echo "$RESPONSE" | jq -r '.nextCursor')
  PAGE=$((PAGE + 1))
done
```

**Expected Behavior:**
- ✅ Iterates through all pages
- ✅ No duplicates across pages
- ✅ Stops when `hasMore: false`

## Endpoint-Specific Examples

### Get Deliveries

```bash
# First page
curl "http://localhost:3456/api/campaigns/CAMPAIGN_ID/deliveries?limit=20"

# Next page
curl "http://localhost:3456/api/campaigns/CAMPAIGN_ID/deliveries?limit=20&cursor=delivery20"
```

**Response Format:**
```json
{
  "data": [
    {
      "id": "delivery1",
      "status": "SENT",
      "renderedMessage": "...",
      "contact": { "firstName": "John", "phoneE164": "+15551234567" },
      ...
    }
  ],
  "nextCursor": "delivery20",
  "hasMore": true,
  "total": 20
}
```

### Get Campaign Jobs

```bash
# First page
curl "http://localhost:3456/api/campaigns/CAMPAIGN_ID/jobs?limit=10"

# Next page
curl "http://localhost:3456/api/campaigns/CAMPAIGN_ID/jobs?limit=10&cursor=job10"
```

**Response Format:**
```json
{
  "data": [
    {
      "id": "job1",
      "status": "COMPLETED",
      "progress": 100,
      "totalContacts": 100,
      "processedContacts": 100,
      ...
    }
  ],
  "nextCursor": "job10",
  "hasMore": true,
  "total": 10
}
```

## Frontend Integration

### React Hook Example

```typescript
function usePaginatedContacts(campaignId: string) {
  const [contacts, setContacts] = useState([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);

  const loadMore = async () => {
    if (loading || !hasMore) return;

    setLoading(true);
    const url = `/api/campaigns/${campaignId}/contacts?limit=50${
      cursor ? `&cursor=${cursor}` : ""
    }`;
    const response = await fetch(url);
    const data = await response.json();

    setContacts((prev) => [...prev, ...data.data]);
    setCursor(data.nextCursor);
    setHasMore(data.hasMore);
    setLoading(false);
  };

  return { contacts, loadMore, hasMore, loading };
}
```

### Infinite Scroll Example

```typescript
function ContactsList({ campaignId }: { campaignId: string }) {
  const { contacts, loadMore, hasMore, loading } = usePaginatedContacts(campaignId);

  useEffect(() => {
    loadMore(); // Load first page
  }, []);

  return (
    <div>
      {contacts.map((contact) => (
        <ContactCard key={contact.id} contact={contact} />
      ))}
      {hasMore && (
        <button onClick={loadMore} disabled={loading}>
          {loading ? "Loading..." : "Load More"}
        </button>
      )}
    </div>
  );
}
```

## Benefits

1. **Performance** - Faster responses for large datasets
2. **Memory Efficiency** - Lower memory usage on server and client
3. **Better UX** - Progressive loading, infinite scroll support
4. **Scalability** - Handles campaigns with thousands of contacts
5. **No Timeouts** - Prevents request timeouts on large datasets

## Cursor-Based vs Offset-Based

**Why Cursor-Based?**
- ✅ More efficient (no OFFSET scanning)
- ✅ Consistent results (no duplicates if data changes)
- ✅ Works better with concurrent writes
- ✅ Better performance on large datasets

**How It Works:**
- Uses record ID as cursor
- Fetches records with `id < cursor`
- Orders by `createdAt DESC` (newest first)
- Returns last ID as `nextCursor`

## Edge Cases

### Invalid Cursor
- Returns first page (graceful fallback)
- No error thrown

### Campaign Not Found
- Returns 404 error
- Standard error response

### Negative Limit
- Clamped to 1
- No error thrown

### Very Large Limit
- Clamped to 100
- No error thrown

