/**
 * Campaign Seed Data
 *
 * Provides realistic campaign templates for testing.
 * Each campaign includes:
 * - Descriptive name
 * - Message template with optional {first_name} personalization
 *
 * These templates represent different use cases:
 * - Marketing promotions
 * - Event notifications
 * - Service updates
 * - Appointment reminders
 */

export interface CampaignSeed {
  name: string
  messageTemplate: string
}

/**
 * Pre-defined campaign templates
 *
 * Note: Messages follow SMS best practices:
 * - Keep under 160 characters for single SMS
 * - Include clear call-to-action
 * - Provide opt-out info when applicable
 */
export const campaignSeeds: CampaignSeed[] = [
  {
    name: "Spring Sale 2024",
    messageTemplate:
      "Hi {first_name}! Spring Sale: 25% off everything! Shop now at example.com/spring - Reply STOP to opt-out",
  },
  {
    name: "Product Launch Alert",
    messageTemplate: "Hey {first_name}, our new product just launched! Be the first to try it: example.com/new",
  },
  {
    name: "Appointment Reminder",
    messageTemplate:
      "Hi {first_name}, reminder: Your appointment is tomorrow at 2 PM. Reply C to confirm or R to reschedule.",
  },
  {
    name: "Customer Survey",
    messageTemplate: "Hi {first_name}! Help us improve - take our 2-minute survey: example.com/survey. Thank you!",
  },
  {
    name: "Event Invitation",
    messageTemplate: "Hey {first_name}! You're invited to our exclusive VIP event on March 15. RSVP: example.com/rsvp",
  },
]
