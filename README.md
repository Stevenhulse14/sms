# SMS Campaign Platform

> **Full-Stack SMS Campaign Management System** - Complete solution with backend API and frontend dashboard

## ⚡ Quick Start (TL;DR)

```bash
# Backend (Terminal 1)
cd sms-campaign-api
npm install
echo 'DATABASE_URL="file:./dev.db"\nPORT=3456\nNODE_ENV=development' > .env
npm run db:generate && npm run db:migrate && npm run db:seed
npm run dev

# Frontend (Terminal 2)
cd frontend
npm install
echo 'NEXT_PUBLIC_API_URL=http://localhost:3456/api' > .env.local
npm run dev
```

**Backend:** `http://localhost:3456` | **Frontend:** `http://localhost:3000`

See [Detailed Setup Instructions](#-quick-start) below for step-by-step guide.

---

## 🎯 Project Overview

This is a production-ready SMS campaign management platform that allows users to create campaigns, manage contacts, and send personalized SMS messages. The system includes a RESTful API backend built with Express + TypeScript + Prisma, and a modern Next.js frontend with React.

**Key Features:**

- ✅ Campaign creation and management
- ✅ Contact management with phone validation
- ✅ Personalized message templates
- ✅ Async job processing for campaign sends
- ✅ Delivery tracking and analytics
- ✅ Idempotency support
- ✅ Rate limiting
- ✅ Retry failed messages
- ✅ Opt-out handling (STOP functionality)
- ✅ GSM vs Unicode segmentation
- ✅ Pagination for large datasets

---

## 📁 Project Structure

```
sms/
├── sms-campaign-api/          # Backend API (Express + TypeScript + Prisma)
│   ├── src/
│   │   ├── controllers/       # HTTP request handlers
│   │   ├── services/          # Business logic
│   │   ├── routes/            # API route definitions
│   │   ├── middleware/       # Express middleware
│   │   ├── schemas/          # Zod validation schemas
│   │   └── lib/              # Utility functions
│   ├── prisma/
│   │   ├── schema.prisma     # Database schema
│   │   └── migrations/       # Database migrations
│   └── tests/                # Unit tests
│
├── frontend/                  # Frontend (Next.js + React + TypeScript)
│   ├── app/                  # Next.js app router pages
│   ├── components/           # React components
│   ├── hooks/                # Custom React hooks
│   └── lib/                  # API client and utilities
│
└── docs/                     # Documentation
    ├── IDEMPOTENCY-TESTING.md
    ├── RATE-LIMITING-TESTING.md
    ├── RETRY-TESTING.md
    ├── OPT-OUT-TESTING.md
    ├── SEGMENTATION-TESTING.md
    ├── ASYNC-JOBS-TESTING.md
    ├── PAGINATION-TESTING.md
    └── how-to-test.md
```

---

## 🚀 Quick Start

### Prerequisites

Before starting, ensure you have:

- **Node.js 18+** installed ([Download](https://nodejs.org/))
- **npm** (comes with Node.js) or **yarn**
- **SQLite** (included with Node.js, no separate installation needed)

**Verify installation:**

```bash
node --version  # Should be v18.0.0 or higher
npm --version   # Should be 9.0.0 or higher
```

---

### Step 1: Backend Setup

#### 1.1 Navigate to Backend Directory

```bash
cd sms-campaign-api
```

#### 1.2 Install Dependencies

```bash
npm install
```

#### 1.3 Set Up Environment Variables

Create a `.env` file in the `sms-campaign-api` directory:

```bash
# Create .env file
cat > .env << EOF
DATABASE_URL="file:./dev.db"
PORT=3456
NODE_ENV=development
EOF
```

Or manually create `.env` with:

```
DATABASE_URL="file:./dev.db"
PORT=3456
NODE_ENV=development
```

#### 1.4 Generate Prisma Client

```bash
npm run db:generate
```

#### 1.5 Run Database Migrations

```bash
npm run db:migrate
```

This creates the database schema and applies all migrations.

#### 1.6 Seed Database (Optional but Recommended)

```bash
npm run db:seed
```

This populates the database with sample campaigns, contacts, and deliveries for testing.

#### 1.7 Start Backend Server

```bash
npm run dev
```

**Expected Output:**

```
Server running on http://localhost:3456
Database connected
```

**Verify Backend is Running:**

```bash
# In another terminal
curl http://localhost:3456/health
```

Should return: `{"status":"ok"}`

**Backend API is now available at:** `http://localhost:3456`

---

### Step 2: Frontend Setup

#### 2.1 Navigate to Frontend Directory

Open a **new terminal window** and navigate to the frontend:

```bash
cd frontend
```

#### 2.2 Install Dependencies

```bash
npm install
```

#### 2.3 Configure API URL

Create a `.env.local` file in the `frontend` directory:

```bash
# Create .env.local file
echo "NEXT_PUBLIC_API_URL=http://localhost:3456/api" > .env.local
```

Or manually create `.env.local` with:

```
NEXT_PUBLIC_API_URL=http://localhost:3456/api
```

**Important:** Make sure the backend is running on port 3456 (or update this URL if using a different port).

#### 2.4 Start Frontend Development Server

```bash
npm run dev
```

**Expected Output:**

```
  ▲ Next.js 16.0.10
  - Local:        http://localhost:3000
  - Ready in X seconds
```

**Frontend is now available at:** `http://localhost:3000`

---

### Step 3: Verify Everything Works

1. **Backend Health Check:**

   ```bash
   curl http://localhost:3456/health
   ```

   Should return: `{"status":"ok"}`

2. **Frontend:**

   - Open browser to `http://localhost:3000`
   - You should see the campaign list page
   - If seeded, you'll see sample campaigns

3. **Test API Endpoint:**
   ```bash
   curl http://localhost:3456/api/campaigns
   ```
   Should return a JSON array of campaigns

---

### Running Both Servers

You need **two terminal windows** running simultaneously:

**Terminal 1 - Backend:**

```bash
cd sms-campaign-api
npm run dev
```

**Terminal 2 - Frontend:**

```bash
cd frontend
npm run dev
```

---

### Troubleshooting

#### Backend Issues

**Port Already in Use:**

```bash
# Change port in .env file
PORT=3457
```

**Database Migration Errors:**

```bash
# Reset database and re-migrate
npm run db:reset
```

**Prisma Client Not Generated:**

```bash
npm run db:generate
```

#### Frontend Issues

**Cannot Connect to Backend:**

- Verify backend is running on `http://localhost:3456`
- Check `.env.local` has correct `NEXT_PUBLIC_API_URL`
- Restart frontend dev server after changing `.env.local`

**Port 3000 Already in Use:**

```bash
# Next.js will automatically use next available port
# Or specify port:
PORT=3001 npm run dev
```

**Module Not Found Errors:**

```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

**Database Locked Error:**

```bash
# SQLite database might be locked
# Close Prisma Studio or other database connections
# Or reset database:
npm run db:reset
```

**Environment Variables Not Loading:**

- Make sure `.env` file is in `sms-campaign-api/` directory (not root)
- Make sure `.env.local` file is in `frontend/` directory
- Restart dev server after creating/modifying `.env` files
- Frontend: `.env.local` changes require server restart

**Prisma Client Errors:**

```bash
# Regenerate Prisma client
cd sms-campaign-api
npm run db:generate
```

**TypeScript Errors:**

```bash
# Rebuild TypeScript
cd sms-campaign-api
npm run build
```

---

### Development Commands

#### Backend Commands (`sms-campaign-api/`)

```bash
npm run dev          # Start development server with hot reload (port 3456)
npm run build        # Build TypeScript for production
npm start            # Start production server (requires build first)
npm test             # Run unit tests
npm run test:watch   # Run tests in watch mode
npm run db:generate  # Generate Prisma client
npm run db:migrate   # Run database migrations
npm run db:seed      # Seed database with test data
npm run db:reset     # Reset database and re-seed
npm run db:studio    # Open Prisma Studio (database GUI at http://localhost:5555)
```

#### Frontend Commands (`frontend/`)

```bash
npm run dev          # Start development server (port 3000)
npm run build        # Build for production
npm start            # Start production server (requires build first)
npm run lint         # Run ESLint
```

### Common Workflows

#### First Time Setup

```bash
# 1. Backend setup
cd sms-campaign-api
npm install
echo 'DATABASE_URL="file:./dev.db"\nPORT=3456\nNODE_ENV=development' > .env
npm run db:generate
npm run db:migrate
npm run db:seed

# 2. Frontend setup
cd ../frontend
npm install
echo 'NEXT_PUBLIC_API_URL=http://localhost:3456/api' > .env.local
```

#### Daily Development

```bash
# Terminal 1: Backend
cd sms-campaign-api
npm run dev

# Terminal 2: Frontend
cd frontend
npm run dev
```

#### View Database

```bash
cd sms-campaign-api
npm run db:studio
# Opens at http://localhost:5555
```

#### Reset Everything

```bash
# Backend: Reset database
cd sms-campaign-api
npm run db:reset

# Frontend: Clear cache (if needed)
cd frontend
rm -rf .next
```

---

### Production Build

#### Backend Production Build

```bash
cd sms-campaign-api
npm run build
npm start
```

#### Frontend Production Build

```bash
cd frontend
npm run build
npm start
```

**Note:** Make sure to set `NODE_ENV=production` in your environment variables for production.

---

## 📚 API Documentation

### Base URL

```
http://localhost:3456/api
```

### Campaigns

#### Create Campaign

```http
POST /api/campaigns
Content-Type: application/json

{
  "name": "Summer Sale",
  "messageTemplate": "Hi {first_name}, get 25% off!"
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

#### Get Campaign Statistics

```http
GET /api/campaigns/:campaignId/stats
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

#### Get Contacts (Paginated)

```http
GET /api/campaigns/:campaignId/contacts?limit=50&cursor=abc123
```

### Send Campaign

#### Send Campaign (Async)

```http
POST /api/campaigns/:campaignId/send
Idempotency-Key: <optional-uuid>
```

**Response:**

```json
{
  "jobId": "clx789...",
  "status": "PENDING",
  "message": "Campaign send job queued"
}
```

### Job Status

#### Get Job Status

```http
GET /api/jobs/:jobId
```

#### Get Campaign Jobs

```http
GET /api/campaigns/:campaignId/jobs?limit=50&cursor=abc123
```

### Deliveries

#### Get Deliveries (Paginated)

```http
GET /api/campaigns/:campaignId/deliveries?limit=50&cursor=abc123
```

### Retry Failed Messages

#### Retry All Failed

```http
POST /api/campaigns/:campaignId/retry
```

#### Retry Specific Deliveries

```http
POST /api/campaigns/:campaignId/retry
Content-Type: application/json

{
  "deliveryIds": ["id1", "id2"]
}
```

### Opt-Out

#### Opt Out

```http
POST /api/opt-out
Content-Type: application/json

{
  "phone": "(555) 123-4567"
}
```

#### Opt Back In

```http
POST /api/opt-out/in
Content-Type: application/json

{
  "phone": "(555) 123-4567"
}
```

---

## ✨ Key Features

### 1. Idempotency

- Prevents duplicate sends with `Idempotency-Key` header
- Caches results for duplicate requests
- See `IDEMPOTENCY-TESTING.md` for details

### 2. Rate Limiting

- General API: 100 requests per 15 minutes
- Campaign sends: 10 requests per hour
- See `RATE-LIMITING-TESTING.md` for details

### 3. Retry Failed Messages

- Retry all failed deliveries or specific ones
- Creates new delivery records for retry attempts
- See `RETRY-TESTING.md` for details

### 4. Opt-Out Handling

- Phone-based opt-out (affects all campaigns)
- Automatic skipping during sends
- Legal compliance (TCPA, GDPR)
- See `OPT-OUT-TESTING.md` for details

### 5. GSM vs Unicode Segmentation

- Automatic encoding detection
- Segment count calculation
- Cost estimation support
- See `SEGMENTATION-TESTING.md` for details

### 6. Async Job Processing

- Non-blocking campaign sends
- Progress tracking (0-100%)
- Job status monitoring
- See `ASYNC-JOBS-TESTING.md` for details

### 7. Pagination

- Cursor-based pagination
- Efficient for large datasets
- Supports contacts, deliveries, and jobs
- See `PAGINATION-TESTING.md` for details

---

## 🗄️ Database Schema

### Campaign

- `id` - Unique identifier
- `name` - Campaign name
- `messageTemplate` - Message template with `{first_name}` placeholder
- `createdAt`, `updatedAt` - Timestamps

### Contact

- `id` - Unique identifier
- `campaignId` - Foreign key to Campaign
- `firstName` - Optional first name
- `phoneE164` - Normalized phone (E.164 format)
- `isOptedOut` - Opt-out flag
- `optedOutAt` - Opt-out timestamp
- `createdAt` - Creation timestamp

### Delivery

- `id` - Unique identifier
- `campaignId` - Foreign key to Campaign
- `contactId` - Foreign key to Contact
- `status` - SENT or FAILED
- `renderedMessage` - Personalized message
- `errorMessage` - Error details if failed
- `encoding` - GSM-7 or UNICODE
- `segmentCount` - Number of SMS segments
- `charactersUsed` - Character count
- `createdAt` - Timestamp

### Job

- `id` - Unique identifier
- `campaignId` - Foreign key to Campaign
- `idempotencyKey` - Optional idempotency key
- `status` - PENDING, PROCESSING, COMPLETED, FAILED
- `progress` - Progress percentage (0-100)
- `totalContacts` - Total contacts to process
- `processedContacts` - Contacts processed so far
- `result` - JSON result when completed
- `errorMessage` - Error message if failed
- `createdAt`, `startedAt`, `completedAt` - Timestamps

---

## 🧪 Testing

### Unit Tests

```bash
cd sms-campaign-api
npm test
```

### Manual API Testing

See `how-to-test.md` for comprehensive testing guide.

### Feature-Specific Testing

- `IDEMPOTENCY-TESTING.md` - Test idempotency feature
- `RATE-LIMITING-TESTING.md` - Test rate limiting
- `RETRY-TESTING.md` - Test retry functionality
- `OPT-OUT-TESTING.md` - Test opt-out handling
- `SEGMENTATION-TESTING.md` - Test SMS segmentation
- `ASYNC-JOBS-TESTING.md` - Test async job processing
- `PAGINATION-TESTING.md` - Test pagination

---

## 📊 Project Status

### MVP Completion: 100% ✅

- All hard requirements met
- All functional requirements implemented
- Clean, production-ready code structure

### Optional Extensions: ~85% ✅

- ✅ TypeScript
- ✅ Migrations
- ✅ Unit Tests
- ✅ Frontend
- ✅ Idempotency
- ✅ Rate Limiting
- ✅ Retry Failed Messages
- ✅ STOP/Opt-Out Handling
- ✅ GSM/Unicode Segmentation
- ✅ Pagination
- ✅ Async Job Processing
- ❌ Scheduled Campaigns
- ❌ Other advanced features

**Overall Project Status: Production-ready MVP with comprehensive feature set**

---

## 🏗️ Architecture

### Backend Architecture

```
Routes → Controllers → Services → Database
         ↓
    Middleware (Validation, Rate Limiting, Error Handling)
```

### Frontend Architecture

```
Pages → Components → Hooks → API Client → Backend API
```

### Key Design Decisions

1. **Separation of Concerns**

   - Routes handle HTTP
   - Controllers extract request data
   - Services contain business logic
   - Database layer via Prisma

2. **Type Safety**

   - Full TypeScript throughout
   - Zod schemas for validation
   - Type inference from schemas

3. **Error Handling**

   - Consistent error responses
   - Proper HTTP status codes
   - Centralized error middleware

4. **Scalability**
   - Async job processing
   - Pagination for large datasets
   - Cursor-based pagination (efficient)

---

## 🔒 Security & Compliance

### Rate Limiting

- Protects against abuse
- Prevents DDoS attacks
- Configurable limits per endpoint

### Opt-Out Handling

- Legal compliance (TCPA, GDPR)
- Immediate opt-out effect
- Persistent across campaigns

### Phone Validation

- E.164 format normalization
- libphonenumber-js validation
- Prevents invalid phone numbers

---

## 📈 Performance

### Optimizations

- Database indexes on frequently queried fields
- Cursor-based pagination (no OFFSET scanning)
- Async job processing (non-blocking)
- Efficient queries with Prisma

### Scalability Considerations

- SQLite for MVP (can migrate to PostgreSQL)
- In-memory job queue (can upgrade to BullMQ/Redis)
- Sequential job processing (can parallelize)

---

## 🚀 Deployment

### Backend Deployment

```bash
cd sms-campaign-api
npm run build
npm start
```

Set environment variables:

- `DATABASE_URL` - Database connection string
- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Environment (production/development)

### Frontend Deployment

```bash
cd frontend
npm run build
npm start
```

Set environment variables:

- `NEXT_PUBLIC_API_URL` - Backend API URL

---

## 📝 Documentation

### Main Documentation

- `checklist.md` - Implementation checklist
- `how-to-test.md` - Comprehensive testing guide
- `senior-software-engineer-evaluation.md` - Project evaluation

### Feature Documentation

- `IDEMPOTENCY-TESTING.md` - Idempotency feature guide
- `RATE-LIMITING-TESTING.md` - Rate limiting guide
- `RETRY-TESTING.md` - Retry feature guide
- `OPT-OUT-TESTING.md` - Opt-out feature guide
- `SEGMENTATION-TESTING.md` - Segmentation feature guide
- `ASYNC-JOBS-TESTING.md` - Async jobs guide
- `PAGINATION-TESTING.md` - Pagination guide

### Backend Documentation

- `sms-campaign-api/README.md` - Backend API documentation
- `sms-campaign-api/ENHANCEMENTS.md` - Future enhancements

---

## 🛠️ Tech Stack

### Backend

- **Runtime:** Node.js + TypeScript
- **Framework:** Express
- **Database:** SQLite + Prisma ORM
- **Validation:** Zod
- **Phone Utils:** libphonenumber-js
- **Testing:** Vitest

### Frontend

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **UI:** React + Tailwind CSS + shadcn/ui
- **Data Fetching:** SWR
- **Icons:** Lucide React

---

## 🎯 Future Enhancements

See `sms-campaign-api/ENHANCEMENTS.md` for detailed enhancement ideas:

- Scheduled Campaigns
- Multi-Tenant Support
- Webhook Notifications
- PostgreSQL Migration
- A/B Testing
- Contact Deduplication
- Cost Tracking
- Two-Way Messaging
- Template Management

---

## 📄 License

MIT

---

## 👤 Author

Built for Entrance Group coding challenge

---

## 🙏 Acknowledgments

- Prisma for excellent ORM
- Express for robust web framework
- Next.js for amazing React framework
- shadcn/ui for beautiful components
