/**
 * Contact Seed Data
 *
 * Provides realistic contact information for testing.
 * Includes a variety of phone numbers and names to test:
 * - Personalization with {first_name}
 * - Different area codes
 * - Phone number validation
 *
 * Note: All phone numbers use US format (+1 area code)
 * These are fake numbers for testing only
 */

export interface ContactSeed {
  firstName: string | null
  phoneE164: string // Must be E.164 format
}

/**
 * Pre-defined test contacts
 *
 * Mix of contacts with and without first names to test:
 * - Personalized messages (with firstName)
 * - Non-personalized messages (null firstName)
 * - Template rendering logic
 */
export const contactSeeds: ContactSeed[] = [
  // Contacts with first names for personalization testing
  { firstName: "Alice", phoneE164: "+15551234567" },
  { firstName: "Bob", phoneE164: "+15551234568" },
  { firstName: "Charlie", phoneE164: "+15551234569" },
  { firstName: "Diana", phoneE164: "+15551234570" },
  { firstName: "Ethan", phoneE164: "+15551234571" },
  { firstName: "Fiona", phoneE164: "+15551234572" },
  { firstName: "George", phoneE164: "+15551234573" },
  { firstName: "Hannah", phoneE164: "+15551234574" },

  // Contacts without first names to test fallback behavior
  { firstName: null, phoneE164: "+15551234575" },
  { firstName: null, phoneE164: "+15551234576" },

  // Different area codes for geographic diversity
  { firstName: "Ian", phoneE164: "+12125551234" }, // NYC area code
  { firstName: "Julia", phoneE164: "+13105551234" }, // LA area code
  { firstName: "Kevin", phoneE164: "+14155551234" }, // SF area code
  { firstName: "Laura", phoneE164: "+17135551234" }, // Houston area code
  { firstName: "Mike", phoneE164: "+17735551234" }, // Chicago area code
]
