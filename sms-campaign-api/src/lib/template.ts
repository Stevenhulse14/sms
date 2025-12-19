/**
 * Message Template Renderer
 *
 * Simple template engine for rendering personalized SMS messages.
 * Supports placeholder replacement for dynamic content.
 *
 * Current placeholders:
 * - {first_name} - Contact's first name
 *
 * Future enhancements could include:
 * - {last_name}
 * - {company}
 * - {custom_field_1}, {custom_field_2}, etc.
 * - Conditional content
 * - Template validation
 */

/**
 * Renders a message template with contact data
 *
 * Replaces {first_name} placeholder with contact's first name.
 * Case-insensitive matching supports {first_name}, {First_Name}, {FIRST_NAME}.
 *
 * Example:
 *   Template: "Hi {first_name}, your appointment is confirmed!"
 *   Contact: { firstName: "John" }
 *   Result: "Hi John, your appointment is confirmed!"
 *
 * @param template - Message template string with placeholders
 * @param contact - Contact object with firstName property
 * @returns Rendered message with placeholders replaced
 */
export function renderTemplate(template: string, contact: { firstName?: string | null }): string {
  // Use empty string if firstName is null/undefined to avoid "Hi null" messages
  const firstName = contact.firstName || ""

  // Replace all occurrences of {first_name} (case-insensitive)
  // /gi flags: g = global (all matches), i = case-insensitive
  return template.replace(/\{first_name\}/gi, firstName)
}
