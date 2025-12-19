# GSM vs Unicode Segmentation Testing Guide

## Overview

The Segmentation feature detects whether SMS messages use GSM-7 or Unicode encoding and calculates how many SMS segments are required. This is important for:

- **Cost calculation** - Each segment may cost money
- **Message length validation** - Prevent messages that are too long
- **User experience** - Show "Message 1 of 3" to users

## Character Encoding

### GSM-7 Encoding

- **Single segment:** 160 characters
- **Multipart:** 153 characters per segment
- Uses 7 bits per character
- Includes: A-Z, a-z, 0-9, common symbols, and extended characters (€, £, etc.)
- Extended characters (€, {, }, [, ], \, ~, ^, |) count as **2 characters**

### Unicode Encoding

- **Single segment:** 70 characters
- **Multipart:** 67 characters per segment
- Uses 16 bits per character (UTF-16)
- Required for: Emojis, non-Latin scripts (Chinese, Arabic, etc.), accented characters (é, ñ, etc.)

## Testing Scenarios

### 1. GSM-7 Single Segment Message

**Test:**

```bash
# Send a campaign with a short GSM-7 message
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/send
```

**Expected Behavior:**

- Encoding: `GSM-7`
- Segment count: `1`
- Characters per segment: `160`
- Example message: "Hello World" → 11 chars, 1 segment

### 2. GSM-7 Multipart Message

**Test:**

```bash
# Create a campaign with a long message (>160 chars)
curl -X POST http://localhost:3456/api/campaigns \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Long Message Test",
    "messageTemplate": "This is a very long message that will definitely exceed 160 characters and require multiple segments. It contains only GSM-7 characters so it should use GSM-7 encoding with 153 characters per segment in multipart mode."
  }'

# Add a contact and send
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/contacts \
  -H "Content-Type: application/json" \
  -d '{"phone": "+15551234567", "firstName": "John"}'

curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/send
```

**Expected Behavior:**

- Encoding: `GSM-7`
- Segment count: `2` or more (depending on length)
- Characters per segment: `153` (multipart)
- Example: 200 chars → 2 segments (153 + 47)

### 3. Unicode Single Segment Message

**Test:**

```bash
# Create a campaign with Unicode characters (emoji or non-Latin)
curl -X POST http://localhost:3456/api/campaigns \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Unicode Test",
    "messageTemplate": "Hello {first_name}! 🎉 Welcome to our service!"
  }'

# Send campaign
curl -X POST http://localhost:3456/api/campaigns/CAMPAIGN_ID/send
```

**Expected Behavior:**

- Encoding: `UNICODE`
- Segment count: `1` (if ≤70 chars)
- Characters per segment: `70`
- Example: "Hello John! 🎉 Welcome!" → Unicode, 1 segment

### 4. Unicode Multipart Message

**Test:**

```bash
# Create a campaign with long Unicode message
curl -X POST http://localhost:3456/api/campaigns \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Long Unicode Test",
    "messageTemplate": "Hello {first_name}! 🎉🎊🎈 This is a very long Unicode message with emojis that will definitely exceed 70 characters and require multiple segments. Each segment can only hold 67 characters in Unicode multipart mode."
  }'
```

**Expected Behavior:**

- Encoding: `UNICODE`
- Segment count: `2` or more (depending on length)
- Characters per segment: `67` (multipart)
- Example: 100 Unicode chars → 2 segments (67 + 33)

### 5. Extended GSM-7 Characters

**Test:**

```bash
# Create a campaign with Euro symbol (€) - extended GSM-7 character
curl -X POST http://localhost:3456/api/campaigns \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Euro Test",
    "messageTemplate": "Price: €{first_name}"
  }'
```

**Expected Behavior:**

- Encoding: `GSM-7` (Euro is in GSM-7 extended set)
- Euro symbol (€) counts as **2 characters**
- Example: "Price: €100" → 9 characters used (7 regular + 2 for €)

### 6. Mixed Content Detection

**Test:**

```bash
# Message with both GSM-7 and Unicode characters
curl -X POST http://localhost:3456/api/campaigns \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Mixed Test",
    "messageTemplate": "Hello {first_name}! Café 🎉"
  }'
```

**Expected Behavior:**

- Encoding: `UNICODE` (any Unicode char forces Unicode encoding)
- Even if most chars are GSM-7, one Unicode char makes entire message Unicode

## Checking Segment Information

### Via Delivery Records

**Test:**

```bash
# Get delivery records
curl http://localhost:3456/api/campaigns/CAMPAIGN_ID/deliveries
```

**Expected Response:**

```json
[
  {
    "id": "...",
    "status": "SENT",
    "renderedMessage": "Hello John! 🎉",
    "encoding": "UNICODE",
    "segmentCount": 1,
    "charactersUsed": 15,
    ...
  }
]
```

### Via Campaign Statistics

**Test:**

```bash
# Get campaign stats
curl http://localhost:3456/api/campaigns/CAMPAIGN_ID/stats
```

**Expected Response:**

```json
{
  "campaignId": "...",
  "campaignName": "Test Campaign",
  "totalContacts": 10,
  "sent": 9,
  "failed": 1,
  "successRate": "90.00%",
  "totalSegments": 15,
  "avgSegmentsPerMessage": 1.5,
  "encodingBreakdown": {
    "gsm7": 8,
    "unicode": 2
  },
  "avgCharactersPerMessage": 120.5
}
```

## Frontend Testing

### View Segment Info in Deliveries

1. Navigate to campaign detail page
2. Scroll to "Deliveries" section
3. Each delivery shows:
   - Encoding (GSM-7 or Unicode)
   - Segment count
   - Characters used

### View Segment Stats

1. Navigate to campaign detail page
2. View "Campaign Statistics" section
3. See:
   - Total segments
   - Average segments per message
   - Encoding breakdown (GSM-7 vs Unicode counts)
   - Average characters per message

## Edge Cases

### Empty Message

- Empty string → GSM-7, 0 segments (edge case)

### Very Long Messages

- 1000+ characters → Multiple segments calculated correctly
- GSM-7: ~7 segments (1000 / 153)
- Unicode: ~15 segments (1000 / 67)

### Extended Characters in GSM-7

- Messages with €, {, }, [, ], \, ~, ^, | count correctly
- Each extended char = 2 characters
- Example: "€€€" = 6 characters used, not 3

### Personalization Impact

- `{first_name}` placeholder replaced before segmentation
- Long names can push messages into multipart
- Example: "Hi {first_name}!" with "Christopher" → longer than with "John"

## Integration with Other Features

### Idempotency

- Segment info calculated fresh each time (not cached)
- Same message with same idempotency key returns same segment info

### Retry Failed Messages

- Retry recalculates segments (in case template changed)
- Segment info stored in new delivery record

### Opt-Out

- Opted-out contacts don't get delivery records (no segment info)

## Best Practices

1. **Keep messages short**: Aim for single segment when possible
2. **Avoid Unicode when possible**: GSM-7 allows 160 chars vs 70 for Unicode
3. **Test with real names**: Long names can push messages into multipart
4. **Monitor segment counts**: Higher segments = higher costs
5. **Use extended GSM-7 wisely**: € counts as 2 chars, use sparingly

## Example Test Cases

### Test Case 1: Short GSM-7 Message

```bash
Template: "Hi {first_name}, welcome!"
Contact: { firstName: "John" }
Result: "Hi John, welcome!" → GSM-7, 1 segment, 20 chars
```

### Test Case 2: Long GSM-7 Message

```bash
Template: "A".repeat(200) + " {first_name}"
Contact: { firstName: "John" }
Result: → GSM-7, 2 segments (153 + 47), 204 chars used
```

### Test Case 3: Unicode with Emoji

```bash
Template: "Hello {first_name}! 🎉"
Contact: { firstName: "John" }
Result: "Hello John! 🎉" → Unicode, 1 segment, 14 chars
```

### Test Case 4: Extended GSM-7 Character

```bash
Template: "Price: €{first_name}"
Contact: { firstName: "100" }
Result: "Price: €100" → GSM-7, 1 segment, 10 chars used (€ = 2 chars)
```

## Troubleshooting

### Segment count seems wrong

- Check if message contains extended GSM-7 characters (count as 2)
- Verify encoding detection (Unicode vs GSM-7)
- Remember: multipart uses different limits (153 vs 160 for GSM-7)

### Encoding detection incorrect

- Any Unicode character forces Unicode encoding
- Even one emoji or accented char makes entire message Unicode
- Check message for hidden Unicode characters

### Characters used vs total characters differ

- Extended GSM-7 characters count as 2
- `charactersUsed` accounts for extended chars
- `totalCharacters` is actual string length
