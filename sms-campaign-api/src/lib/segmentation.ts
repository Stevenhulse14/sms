/**
 * SMS Segmentation Utilities
 *
 * Handles GSM-7 vs Unicode detection and SMS segment calculation.
 * SMS messages are split into segments based on character encoding:
 * - GSM-7: 160 chars per segment (153 for multipart)
 * - Unicode: 70 chars per segment (67 for multipart)
 *
 * This is important for:
 * - Cost calculation (each segment may cost money)
 * - Message length validation
 * - User experience (showing "Message 1 of 3")
 */

/**
 * GSM-7 Character Set
 *
 * Basic character set that uses 7 bits per character.
 * Includes most common Latin characters, numbers, and symbols.
 * Messages using only GSM-7 characters are cheaper and can fit more per segment.
 */
const GSM_7_CHARS = new Set([
  // Basic Latin alphabet (uppercase and lowercase)
  ...Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i)), // A-Z
  ...Array.from({ length: 26 }, (_, i) => String.fromCharCode(97 + i)), // a-z
  // Numbers
  ...Array.from({ length: 10 }, (_, i) => String.fromCharCode(48 + i)), // 0-9
  // Common symbols
  ' ', '!', '"', '#', '$', '%', '&', "'", '(', ')', '*', '+', ',', '-', '.', '/',
  ':', ';', '<', '=', '>', '?', '@',
  '[', '\\', ']', '^', '_', '`',
  '{', '|', '}', '~',
  // Extended GSM-7 characters (escape sequences)
  '\n', '\r', '\t',
  // Euro symbol and other common extended chars
  '€', '£', '¥', '§', '¿', '¡',
])

/**
 * GSM-7 Extended Characters
 *
 * These characters require an escape sequence in GSM-7 encoding,
 * which counts as 2 characters instead of 1.
 */
const GSM_7_EXTENDED = new Set([
  '{', '}', '\\', '[', ']', '~', '^', '|', '€',
])

/**
 * Detects if a message uses GSM-7 encoding or Unicode
 *
 * Rules:
 * - If all characters are in GSM-7 set → GSM-7
 * - If any character is not in GSM-7 set → Unicode
 *
 * @param message - Message text to analyze
 * @returns "GSM-7" or "UNICODE"
 */
export function detectEncoding(message: string): "GSM-7" | "UNICODE" {
  for (const char of message) {
    if (!GSM_7_CHARS.has(char)) {
      return "UNICODE"
    }
  }
  return "GSM-7"
}

/**
 * Calculates the number of SMS segments required for a message
 *
 * Segment limits:
 * - GSM-7 single: 160 characters
 * - GSM-7 multipart: 153 characters per segment
 * - Unicode single: 70 characters
 * - Unicode multipart: 67 characters per segment
 *
 * Extended GSM-7 characters count as 2 characters.
 *
 * @param message - Message text to segment
 * @returns Object with encoding, segment count, characters per segment, and total characters
 */
export function calculateSegments(message: string): {
  encoding: "GSM-7" | "UNICODE"
  segmentCount: number
  charactersPerSegment: number
  totalCharacters: number
  charactersUsed: number // Actual characters used (accounting for extended GSM-7)
} {
  const encoding = detectEncoding(message)
  
  // Calculate actual character count (extended GSM-7 chars count as 2)
  let charactersUsed = 0
  if (encoding === "GSM-7") {
    for (const char of message) {
      charactersUsed += GSM_7_EXTENDED.has(char) ? 2 : 1
    }
  } else {
    charactersUsed = message.length
  }

  // Determine segment limits based on encoding
  const singleSegmentLimit = encoding === "GSM-7" ? 160 : 70
  const multipartSegmentLimit = encoding === "GSM-7" ? 153 : 67

  // Calculate segment count
  let segmentCount: number
  if (charactersUsed <= singleSegmentLimit) {
    segmentCount = 1
  } else {
    segmentCount = Math.ceil(charactersUsed / multipartSegmentLimit)
  }

  return {
    encoding,
    segmentCount,
    charactersPerSegment: segmentCount === 1 ? singleSegmentLimit : multipartSegmentLimit,
    totalCharacters: message.length,
    charactersUsed,
  }
}

/**
 * Formats segment information for display
 *
 * @param segments - Segment calculation result
 * @returns Human-readable string like "GSM-7, 2 segments (306/153 chars)"
 */
export function formatSegmentInfo(segments: ReturnType<typeof calculateSegments>): string {
  const { encoding, segmentCount, charactersUsed, charactersPerSegment } = segments
  
  if (segmentCount === 1) {
    return `${encoding}, 1 segment (${charactersUsed} chars)`
  }
  
  return `${encoding}, ${segmentCount} segments (${charactersUsed}/${charactersPerSegment} chars per segment)`
}

