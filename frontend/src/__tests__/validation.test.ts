import {describe, expect, it} from "vitest";
import {
  isValidHttpUrl,
  validateLinkForm,
  validateLoginForm,
  validateSignupForm,
} from "@/lib/validation";

describe("validation helpers", () => {
  it("validates HTTP and HTTPS URLs while rejecting dangerous protocols", () => {
    expect(isValidHttpUrl("https://trimrr.dev/docs")).toBe(true);
    expect(isValidHttpUrl("http://localhost:8080/test")).toBe(true);
    expect(isValidHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isValidHttpUrl("not-a-url")).toBe(false);
  });

  it("validates login and signup form fields cleanly", () => {
    expect(validateLoginForm({email: "bad-email", password: "123"})).toEqual({
      email: "Please provide a valid email address",
      password: "Password must be at least 6 characters",
    });

    expect(
      validateSignupForm({name: "A", email: "user@trimrr.dev", password: "password123"})
    ).toEqual({
      name: "Name must be at least 2 characters",
    });
  });

  it("enforces future expiration, custom alias syntax, 4-char passcodes, and maxClicks bounds on links", () => {
    const errors = validateLinkForm({
      title: "",
      destinationUrl: "ftp://invalid.com",
      customUrl: "dashboard",
      expiresAt: "2020-01-01T00:00",
      password: "12",
      maxClicks: "0",
    });

    expect(errors.title).toBe("Title is required");
    expect(errors.destinationUrl).toBe("Must be a valid URL starting with http:// or https://");
    expect(errors.customUrl).toBe("This alias is reserved by the platform");
    expect(errors.expiresAt).toBe("Expiration date must be in the future");
    expect(errors.password).toBe("Passcode must be at least 4 characters");
    expect(errors.maxClicks).toBe(
      "Click limit must be a whole number between 1 and 1,000,000"
    );

    const badAliasChars = validateLinkForm({
      title: "Valid",
      destinationUrl: "https://trimrr.dev",
      customUrl: "bad alias!",
      maxClicks: "2000000",
    });
    expect(badAliasChars.customUrl).toContain("3-50 characters");
    expect(badAliasChars.maxClicks).toContain("1,000,000");
  });
});
