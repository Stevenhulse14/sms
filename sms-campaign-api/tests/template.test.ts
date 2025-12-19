import { describe, it, expect } from "vitest"
import { renderTemplate } from "../src/lib/template.js"

describe("renderTemplate", () => {
  it("should replace {first_name} with contact first name", () => {
    const template = "Hi {first_name}, welcome!"
    const contact = { firstName: "John" }
    expect(renderTemplate(template, contact)).toBe("Hi John, welcome!")
  })

  it("should handle empty first name", () => {
    const template = "Hi {first_name}, welcome!"
    const contact = { firstName: null }
    expect(renderTemplate(template, contact)).toBe("Hi , welcome!")
  })

  it("should handle missing first name", () => {
    const template = "Hi {first_name}, welcome!"
    const contact = {}
    expect(renderTemplate(template, contact)).toBe("Hi , welcome!")
  })

  it("should handle case insensitive placeholder", () => {
    const template = "Hi {FIRST_NAME}, your code is {First_Name}123"
    const contact = { firstName: "Jane" }
    expect(renderTemplate(template, contact)).toBe("Hi Jane, your code is Jane123")
  })

  it("should not modify template without placeholder", () => {
    const template = "Welcome to our service!"
    const contact = { firstName: "John" }
    expect(renderTemplate(template, contact)).toBe("Welcome to our service!")
  })
})
