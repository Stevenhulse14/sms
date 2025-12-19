import { describe, it, expect } from "vitest"
import { validatePhone, normalizePhone } from "../src/lib/phone.js"

describe("validatePhone", () => {
  it("should validate US phone numbers", () => {
    expect(validatePhone("+12125551234")).toBe(true)
    expect(validatePhone("(212) 555-1234")).toBe(true)
    expect(validatePhone("212-555-1234")).toBe(true)
  })

  it("should reject invalid phone numbers", () => {
    expect(validatePhone("invalid")).toBe(false)
    expect(validatePhone("123")).toBe(false)
    expect(validatePhone("")).toBe(false)
  })
})

describe("normalizePhone", () => {
  it("should normalize to E.164 format", () => {
    expect(normalizePhone("(212) 555-1234")).toBe("+12125551234")
    expect(normalizePhone("212-555-1234")).toBe("+12125551234")
    expect(normalizePhone("2125551234")).toBe("+12125551234")
  })

  it("should return null for invalid phones", () => {
    expect(normalizePhone("invalid")).toBe(null)
    expect(normalizePhone("123")).toBe(null)
  })
})
