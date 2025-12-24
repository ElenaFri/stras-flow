import { describe, it, expect } from "vitest";
import {
  isRequired,
  isValidEmail,
  isValidPhone,
  isValidZipCode,
  isValidEventName,
  isValidElementCount,
  isValidFutureDate,
  isValidDateRange,
  sanitizeInput,
  isValidUrl,
  isValidLength,
} from "~/utils/validators";

describe("validators utils", () => {
  describe("isRequired", () => {
    it("should accept non-empty strings", () => {
      expect(isRequired("hello")).toBe(true);
      expect(isRequired("   test   ")).toBe(true);
    });

    it("should reject empty values", () => {
      expect(isRequired("")).toBe(false);
      expect(isRequired("   ")).toBe(false);
      expect(isRequired(null)).toBe(false);
      expect(isRequired(undefined)).toBe(false);
    });
  });

  describe("isValidEmail", () => {
    it("should accept valid emails", () => {
      expect(isValidEmail("test@example.com")).toBe(true);
      expect(isValidEmail("user.name@domain.co.uk")).toBe(true);
      expect(isValidEmail("test+tag@example.com")).toBe(true);
    });

    it("should reject invalid emails", () => {
      expect(isValidEmail("invalid")).toBe(false);
      expect(isValidEmail("@example.com")).toBe(false);
      expect(isValidEmail("test@")).toBe(false);
      expect(isValidEmail("test @example.com")).toBe(false);
    });
  });

  describe("isValidPhone", () => {
    it("should accept valid French phone numbers", () => {
      expect(isValidPhone("0123456789")).toBe(true);
      expect(isValidPhone("0612345678")).toBe(true);
      expect(isValidPhone("01 23 45 67 89")).toBe(true);
    });

    it("should reject invalid phone numbers", () => {
      expect(isValidPhone("1234567890")).toBe(false); // Ne commence pas par 0
      expect(isValidPhone("0023456789")).toBe(false); // Deuxième chiffre = 0
      expect(isValidPhone("012345678")).toBe(false); // Trop court
      expect(isValidPhone("01234567890")).toBe(false); // Trop long
    });
  });

  describe("isValidZipCode", () => {
    it("should accept valid French zip codes", () => {
      expect(isValidZipCode("67000")).toBe(true);
      expect(isValidZipCode("75001")).toBe(true);
      expect(isValidZipCode("99999")).toBe(true);
    });

    it("should reject invalid zip codes", () => {
      expect(isValidZipCode("6700")).toBe(false);
      expect(isValidZipCode("670000")).toBe(false);
      expect(isValidZipCode("67 000")).toBe(false);
      expect(isValidZipCode("ABCDE")).toBe(false);
    });
  });

  describe("isValidEventName", () => {
    it("should accept valid event names", () => {
      expect(isValidEventName("Marathon")).toBe(true);
      expect(isValidEventName("Marché de Noël")).toBe(true);
      expect(isValidEventName("  Événement  ")).toBe(true);
    });

    it("should reject too short names", () => {
      expect(isValidEventName("A")).toBe(false);
      expect(isValidEventName("")).toBe(false);
      expect(isValidEventName("  ")).toBe(false);
    });

    it("should reject too long names", () => {
      const longName = "A".repeat(101);
      expect(isValidEventName(longName)).toBe(false);
    });
  });

  describe("isValidElementCount", () => {
    it("should accept valid counts", () => {
      expect(isValidElementCount(1)).toBe(true);
      expect(isValidElementCount(50)).toBe(true);
      expect(isValidElementCount(10000)).toBe(true);
    });

    it("should reject invalid counts", () => {
      expect(isValidElementCount(0)).toBe(false);
      expect(isValidElementCount(-1)).toBe(false);
      expect(isValidElementCount(10001)).toBe(false);
      expect(isValidElementCount(1.5)).toBe(false);
    });
  });

  describe("isValidFutureDate", () => {
    it("should accept future dates", () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      expect(isValidFutureDate(tomorrow.toISOString())).toBe(true);

      const nextYear = new Date();
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      expect(isValidFutureDate(nextYear.toISOString())).toBe(true);
    });

    it("should accept today", () => {
      const today = new Date();
      expect(isValidFutureDate(today.toISOString())).toBe(true);
    });

    it("should reject past dates", () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      expect(isValidFutureDate(yesterday.toISOString())).toBe(false);
    });
  });

  describe("isValidDateRange", () => {
    it("should accept valid date ranges", () => {
      expect(
        isValidDateRange("2025-12-20T00:00:00", "2025-12-25T00:00:00")
      ).toBe(true);
    });

    it("should reject reversed date ranges", () => {
      expect(
        isValidDateRange("2025-12-25T00:00:00", "2025-12-20T00:00:00")
      ).toBe(false);
    });

    it("should reject equal dates", () => {
      expect(
        isValidDateRange("2025-12-20T00:00:00", "2025-12-20T00:00:00")
      ).toBe(false);
    });
  });

  describe("sanitizeInput", () => {
    it("should escape HTML characters", () => {
      expect(sanitizeInput("<script>alert('xss')</script>")).toBe(
        "&lt;script&gt;alert(&#x27;xss&#x27;)&lt;&#x2F;script&gt;"
      );
    });

    it("should escape quotes", () => {
      expect(sanitizeInput('Test "quoted" text')).toBe(
        "Test &quot;quoted&quot; text"
      );
      expect(sanitizeInput("Test 'quoted' text")).toBe(
        "Test &#x27;quoted&#x27; text"
      );
    });

    it("should handle normal text", () => {
      expect(sanitizeInput("Normal text")).toBe("Normal text");
    });
  });

  describe("isValidUrl", () => {
    it("should accept valid HTTP URLs", () => {
      expect(isValidUrl("http://example.com")).toBe(true);
      expect(isValidUrl("https://example.com")).toBe(true);
      expect(isValidUrl("https://example.com/path?query=value")).toBe(true);
    });

    it("should reject invalid URLs", () => {
      expect(isValidUrl("not-a-url")).toBe(false);
      expect(isValidUrl("ftp://example.com")).toBe(false);
      expect(isValidUrl("javascript:alert(1)")).toBe(false);
    });
  });

  describe("isValidLength", () => {
    it("should accept strings within range", () => {
      expect(isValidLength("hello", 2, 10)).toBe(true);
      expect(isValidLength("  test  ", 2, 10)).toBe(true); // Trimmed
    });

    it("should reject strings too short", () => {
      expect(isValidLength("a", 2, 10)).toBe(false);
    });

    it("should reject strings too long", () => {
      expect(isValidLength("this is too long", 2, 10)).toBe(false);
    });

    it("should handle edge cases", () => {
      expect(isValidLength("ab", 2, 10)).toBe(true);
      expect(isValidLength("1234567890", 2, 10)).toBe(true);
    });
  });
});
