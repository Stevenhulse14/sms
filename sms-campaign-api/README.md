# SMS Campaign API

> **Entrance Group Coding Challenge** - Minimal SMS Campaign API with Express + TypeScript + Prisma + SQLite

## 🎯 Project Overview

This is a RESTful API that allows clients to:
- Create SMS campaigns with templated messages
- Add contacts with validated/normalized phone numbers
- Simulate sending SMS messages with random failures (5-10%)
- Retrieve campaign statistics and delivery records

**Tech Stack:**
- **Runtime:** Node.js + TypeScript
- **Framework:** Express
- **Database:** SQLite + Prisma ORM
- **Validation:** Zod
- **Phone Utils:** libphonenumber-js
- **Testing:** Vitest

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ installed
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Generate Prisma client
npm run db:generate

# Run database migrations
npm run db:migrate

# Start development server
npm run dev
```

The API will be available at `http://localhost:3000`

---

## 📚 API Endpoints

### Health Check
```http
GET /health
```
Returns server status.

### Campaigns

#### Create Campaign
```http
POST /api/campaigns
Content-Type: application/json

{
  "name": "Black Friday Sale",
  "messageTemplate": "Hi {first_name}, get 25% off with code BF25!"
}
```

#### Get All Campaigns
```http
GET /api/campaigns
```

#### Get Campaign by ID
```http
GET /api/campaigns/:campaignId
```

### Contacts

#### Add Single Contact
```http
POST /api/campaigns/:campaignId/contacts
Content-Type: application/json

{
  "phone": "(555) 123-4567",
  "firstName": "John"
}
```

#### Add Multiple Contacts (Batch)
```http
POST /api/campaigns/:campaignId/contacts/batch
Content-Type: application/json

{
  "contacts": [
    { "phone": "(555) 123-4567", "firstName": "John" },
    { "phone": "555-987-6543", "firstName": "Jane" }
  ]
}
```

#### Get Contacts for Campaign
```http
GET /api/campaigns/:campaignId/contacts
```

### Send Campaign

#### Simulate Sending
```http
POST /api/campaigns/:campaignId/send
```

Returns delivery summary with sent/failed counts.

### Statistics

#### Get Campaign Stats
```http
GET /api/campaigns/:campaignId/stats
```

Returns:
```json
{
  "campaignId": "...",
  "campaignName": "Black Friday Sale",
  "totalContacts": 100,
  "sent": 93,
  "failed": 7,
  "successRate": "93.00%"
}
```

#### Get Deliveries
```http
GET /api/campaigns/:campaignId/deliveries
```

---

## 🗂️ Project Structure

```
sms-campaign-api/
├── prisma/
│   └── schema.prisma          # Database schema
├── src/
│   ├── server.ts              # Entry point
│   ├── app.ts                 # Express app setup
│   ├── db.ts                  # Prisma client
│   ├── routes/
│   │   ├── index.ts           # Route aggregator
│   │   └── campaigns.routes.ts
│   ├── controllers/
│   │   └── campaigns.controller.ts
│   ├── services/
│   │   └── campaigns.service.ts  # Business logic
│   ├── lib/
│   │   ├── phone.ts           # Phone validation/normalization
│   │   ├── template.ts        # Message template rendering
│   │   └── random.ts          # Delivery simulation
│   ├── schemas/
│   │   └── campaigns.schemas.ts  # Zod validation schemas
│   └── middleware/
│       ├── validate.ts        # Request validation
│       └── errors.ts          # Error handling
└── tests/
    ├── template.test.ts
    └── phone.test.ts
```

---

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch
```

---

## 🛠️ Database Management

```bash
# Open Prisma Studio (GUI for database)
npm run db:studio

# Create a new migration
npm run db:migrate

# Reset database (WARNING: deletes all data)
npx prisma migrate reset
```

---

## 📋 Data Model

### Campaign
- `id` - Unique identifier
- `name` - Campaign name
- `messageTemplate` - Template with `{first_name}` placeholder
- `createdAt`, `updatedAt` - Timestamps

### Contact
- `id` - Unique identifier
- `campaignId` - Foreign key to Campaign
- `firstName` - Optional first name
- `phoneE164` - Normalized phone (E.164 format)
- **Constraint:** Unique `(campaignId, phoneE164)` - same phone can't be added twice to same campaign

### Delivery
- `id` - Unique identifier
- `campaignId` - Foreign key to Campaign
- `contactId` - Foreign key to Contact
- `status` - `SENT` or `FAILED`
- `renderedMessage` - Final message sent
- `errorMessage` - Error reason if failed
- `createdAt` - Timestamp

---

## 🎨 Key Design Decisions

### Phone Normalization
- All phones stored in **E.164 format** (`+12125551234`)
- Uses `libphonenumber-js` for validation and normalization
- Rejects invalid phone numbers with `400` error
- Duplicate phones per campaign return `409 Conflict`

### Template Rendering
- Supports `{first_name}` placeholder (case-insensitive)
- If `firstName` is missing, replaces with empty string
- Pure function, easily testable

### Delivery Simulation
- Random 7% failure rate
- Generates realistic error messages
- Each contact gets one delivery record per send

### Send Policy
- **Multiple sends allowed** - each call to `/send` creates new delivery records
- Alternative (idempotency) available as stretch goal

---

## 🔒 Error Handling

- **400** - Validation errors (invalid input)
- **404** - Resource not found (campaign/contact)
- **409** - Conflict (duplicate phone)
- **500** - Internal server error

All errors return JSON:
```json
{
  "error": "Error message",
  "details": { ... }
}
```

---

## 🚀 Production Deployment

```bash
# Build TypeScript
npm run build

# Start production server
npm start
```

Set `NODE_ENV=production` in your environment.

---

## 📝 What Would Break First at Scale?

1. **SQLite** - Replace with PostgreSQL/MySQL for multi-user concurrent writes
2. **Synchronous sending** - Move to job queue (Bull, BullMQ) for async processing
3. **No rate limiting** - Add rate limiting per IP/API key
4. **No authentication** - Add API keys or JWT auth
5. **No pagination** - Add cursor/offset pagination for large result sets
6. **Single server** - Add load balancer + horizontal scaling

---

## 🎯 MVP vs. Stretch Goals

### ✅ MVP Implemented
- ✅ Create campaigns with templates
- ✅ Add contacts with phone validation/normalization
- ✅ Send simulation with random failures
- ✅ Campaign statistics
- ✅ Batch contact import
- ✅ Clean separation of concerns
- ✅ Error handling
- ✅ Unit tests
- ✅ Database migrations

### ✅ Stretch Goals Implemented
- ✅ **Idempotency** - Idempotency-Key header support for `/send` endpoint
- ✅ **Rate Limiting** - Express rate limiting (100 req/15min general, 10 req/hour for sends)
- ✅ **Retry Failed Messages** - POST `/api/campaigns/:id/retry` endpoint
- ✅ **STOP/Opt-Out Handling** - Opt-out functionality with `/api/opt-out` endpoint
- ✅ **GSM vs Unicode Segmentation** - Automatic encoding detection and segment calculation

### 🚧 Future Enhancements (See ENHANCEMENTS.md)
- GSM/Unicode segmentation
- Multi-tenant support
- Async job processing
- API authentication
- Scheduled campaigns

---

## 📄 License

MIT

---

## 👤 Author

Built for Entrance Group coding challenge
