/**
 * Segmentation Tests
 *
 * Tests for GSM-7 vs Unicode detection and SMS segment calculation.
 */

import { describe, it, expect } from "vitest"
import { detectEncoding, calculateSegments, formatSegmentInfo } from "../src/lib/segmentation.js"

describe("detectEncoding", () => {
  it("detects GSM-7 for basic Latin characters", () => {
    expect(detectEncoding("Hello World")).toBe("GSM-7")
    expect(detectEncoding("ABC123")).toBe("GSM-7")
    expect(detectEncoding("Test message with numbers 123")).toBe("GSM-7")
  })

  it("detects Unicode for non-GSM-7 characters", () => {
    expect(detectEncoding("Hello 世界")).toBe("UNICODE")
    expect(detectEncoding("Café")).toBe("UNICODE")
    expect(detectEncoding("Hello 🎉")).toBe("UNICODE")
    expect(detectEncoding("Привет")).toBe("UNICODE")
  })

  it("handles empty string", () => {
    expect(detectEncoding("")).toBe("GSM-7")
  })

  it("handles special GSM-7 characters", () => {
    expect(detectEncoding("Hello €")).toBe("GSM-7") // Euro is in GSM-7 extended
    expect(detectEncoding("Price: £10")).toBe("GSM-7") // Pound is in GSM-7 extended
  })
})

describe("calculateSegments", () => {
  describe("GSM-7 encoding", () => {
    it("returns 1 segment for short messages", () => {
      const result = calculateSegments("Hello World")
      expect(result.encoding).toBe("GSM-7")
      expect(result.segmentCount).toBe(1)
      expect(result.charactersPerSegment).toBe(160)
    })

    it("returns 1 segment for exactly 160 characters", () => {
      const message = "A".repeat(160)
      const result = calculateSegments(message)
      expect(result.encoding).toBe("GSM-7")
      expect(result.segmentCount).toBe(1)
      expect(result.charactersUsed).toBe(160)
    })

    it("returns 2 segments for 161 characters", () => {
      const message = "A".repeat(161)
      const result = calculateSegments(message)
      expect(result.encoding).toBe("GSM-7")
      expect(result.segmentCount).toBe(2)
      expect(result.charactersPerSegment).toBe(153) // Multipart uses 153 chars per segment
      expect(result.charactersUsed).toBe(161)
    })

    it("accounts for extended GSM-7 characters (count as 2)", () => {
      // Euro symbol counts as 2 characters
      const message = "€".repeat(80) // 80 euros = 160 characters used
      const result = calculateSegments(message)
      expect(result.encoding).toBe("GSM-7")
      expect(result.segmentCount).toBe(1)
      expect(result.charactersUsed).toBe(160)
      expect(result.totalCharacters).toBe(80)
    })

    it("calculates segments correctly with extended characters", () => {
      // 77 regular chars + 40 euros = 77 + 80 = 157 chars used (fits in 1 segment)
      const message = "A".repeat(77) + "€".repeat(40)
      const result = calculateSegments(message)
      expect(result.encoding).toBe("GSM-7")
      expect(result.segmentCount).toBe(1)
      expect(result.charactersUsed).toBe(157)
    })

    it("calculates multiple segments correctly", () => {
      const message = "A".repeat(400) // 400 chars = 3 segments (153 + 153 + 94)
      const result = calculateSegments(message)
      expect(result.encoding).toBe("GSM-7")
      expect(result.segmentCount).toBe(3)
      expect(result.charactersPerSegment).toBe(153)
    })
  })

  describe("Unicode encoding", () => {
    it("returns 1 segment for short Unicode messages", () => {
      const result = calculateSegments("Hello 世界")
      expect(result.encoding).toBe("UNICODE")
      expect(result.segmentCount).toBe(1)
      expect(result.charactersPerSegment).toBe(70)
    })

    it("returns 1 segment for exactly 70 characters", () => {
      const message = "A".repeat(70)
      // Add a Unicode char to force Unicode encoding
      const result = calculateSegments(message + "é")
      expect(result.encoding).toBe("UNICODE")
      expect(result.segmentCount).toBe(1)
    })

    it("returns 2 segments for 71 Unicode characters", () => {
      const message = "世界".repeat(36) // 72 chars
      const result = calculateSegments(message)
      expect(result.encoding).toBe("UNICODE")
      expect(result.segmentCount).toBe(2)
      expect(result.charactersPerSegment).toBe(67) // Multipart uses 67 chars per segment
    })

    it("calculates multiple segments correctly", () => {
      const message = "世界".repeat(100) // 200 chars = 3 segments (67 + 67 + 66)
      const result = calculateSegments(message)
      expect(result.encoding).toBe("UNICODE")
      expect(result.segmentCount).toBe(3)
      expect(result.charactersPerSegment).toBe(67)
    })
  })
})

describe("formatSegmentInfo", () => {
  it("formats single segment GSM-7", () => {
    const segments = calculateSegments("Hello World")
    const formatted = formatSegmentInfo(segments)
    expect(formatted).toBe("GSM-7, 1 segment (11 chars)")
  })

  it("formats multiple segment GSM-7", () => {
    const segments = calculateSegments("A".repeat(200))
    const formatted = formatSegmentInfo(segments)
    expect(formatted).toContain("GSM-7")
    expect(formatted).toContain("2 segments")
    expect(formatted).toContain("200/153 chars per segment")
  })

  it("formats single segment Unicode", () => {
    const segments = calculateSegments("Hello 世界")
    const formatted = formatSegmentInfo(segments)
    expect(formatted).toBe("UNICODE, 1 segment (8 chars)")
  })

  it("formats multiple segment Unicode", () => {
    const segments = calculateSegments("世界".repeat(50))
    const formatted = formatSegmentInfo(segments)
    expect(formatted).toContain("UNICODE")
    expect(formatted).toContain("2 segments")
    expect(formatted).toContain("100/67 chars per segment")
  })
})

