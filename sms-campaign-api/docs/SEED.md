# Database Seeding Guide

This document explains how to use the database seeding system to populate your SQLite database with realistic test data.

## Quick Start

```bash
# Seed the database with test data
npm run db:seed

# Reset database and re-seed (clears all data first)
npm run db:reset
```

## What Gets Seeded

The seed script creates:

### 1. Campaigns (5 total)

- Spring Sale 2024
- Product Launch Alert
- Appointment Reminder
- Customer Survey
- Event Invitation

Each campaign includes a message template with `{first_name}` personalization.

### 2. Contacts (5-12 per campaign)

- 15 unique test contacts with varied phone numbers
- Mix of contacts with first names and without (tests personalization)
- Different area codes (NYC, LA, SF, Houston, Chicago)
- All phone numbers in E.164 format

### 3. Deliveries (50-100% of contacts per campaign)

- Simulated sends with 93% success rate (7% failure)
- Personalized rendered messages
- Realistic error messages for failures
- Timestamps for sorting and filtering

## Seed Data Structure

The seeding system is modular for easy maintenance:

```
prisma/seed/
├── index.ts                    # Main seed orchestration
├── data/
│   ├── campaigns.data.ts       # Campaign templates
│   └── contacts.data.ts        # Test contacts
└── seeders/
    ├── campaigns.seeder.ts     # Campaign creation logic
    └── deliveries.seeder.ts    # Delivery simulation logic
```

## Customizing Seed Data

### Add More Campaigns

Edit `prisma/seed/data/campaigns.data.ts`:

```typescript
export const campaignSeeds: CampaignSeed[] = [
  {
    name: "Your Campaign Name",
    messageTemplate: "Hi {first_name}, your message here!",
  },
  // ... existing campaigns
];
```

### Add More Contacts

Edit `prisma/seed/data/contacts.data.ts`:

```typescript
export const contactSeeds: ContactSeed[] = [
  { firstName: "John", phoneE164: "+15551234599" },
  // ... existing contacts
];
```

**Important:** Phone numbers must be:

- In E.164 format (`+[country code][number]`)
- Unique across the seed data
- Valid (10 digits for US numbers)

### Adjust Failure Rate

The default 7% failure rate is defined in `src/lib/random.ts` in the `simulateDelivery()` function. To change it for seeding, edit `prisma/seed/seeders/deliveries.seeder.ts` and modify the `simulateDelivery()` call or adjust the failure rate in `src/lib/random.ts`.

## Common Scenarios

### Test Statistics Endpoint

```bash
# Seed data includes deliveries with success/failure stats
npm run db:seed

# Then test the stats endpoint
curl http://localhost:3000/api/campaigns/:id/stats
```

### Test Campaign Send

```bash
# Seed creates campaigns with contacts (no deliveries yet)
# Some campaigns will have 0 deliveries for testing sends
npm run db:seed

# Send a campaign
curl -X POST http://localhost:3000/api/campaigns/:id/send
```

### Reset for Clean Testing

```bash
# Completely reset database and re-seed
npm run db:reset
```

## Troubleshooting

### "Unique constraint failed"

- This usually means you're trying to seed without clearing first
- Solution: Run `npm run db:reset` instead of `npm run db:seed`

### "Foreign key constraint failed"

- The seed order is important (campaigns → contacts → deliveries)
- This is handled automatically, but if manually seeding, follow this order

### "Module not found" errors

- Make sure you've run `npm run db:generate` first to generate Prisma types
- Run `npm install` to ensure all dependencies are installed

## Seed Performance

Seeding typically takes **2-5 seconds** and creates:

- 5 campaigns
- ~50 contacts
- ~35 deliveries

This provides sufficient data for testing without slowing down development.

## Integration with Development

The seed script is designed to work seamlessly with:

- SQLite (no external database required)
- Prisma migrations (run `db:migrate` before seeding)
- Local development (works offline)
- Testing workflows (reset before each test suite)

## Production Note

⚠️ **Never run seed scripts in production!** This is for development and testing only. The seed script deletes all existing data before seeding.
