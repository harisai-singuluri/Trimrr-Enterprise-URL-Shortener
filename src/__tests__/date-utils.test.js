import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  getLocalDateTimeMin,
  toUtcIsoString,
  toLocalDateTimeInput,
  getLocalTimeZone,
} from "../lib/date-utils.js";

describe("date-utils", () => {
  it("getLocalDateTimeMin returns YYYY-MM-DDTHH:mm formatted string", () => {
    const min = getLocalDateTimeMin();
    assert.match(min, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });

  it("toUtcIsoString converts valid date strings to UTC ISO and returns null for invalid/empty", () => {
    assert.equal(toUtcIsoString(null), null);
    assert.equal(toUtcIsoString(""), null);
    assert.equal(toUtcIsoString("not-a-date"), null);

    const iso = toUtcIsoString("2026-12-12T15:00:00+05:30");
    assert.equal(iso, "2026-12-12T09:30:00.000Z");

    const utcIso = toUtcIsoString("2030-01-15T12:45:00Z");
    assert.equal(utcIso, "2030-01-15T12:45:00.000Z");
  });

  it("toLocalDateTimeInput formats ISO strings to datetime-local value and handles invalid input", () => {
    assert.equal(toLocalDateTimeInput(null), "");
    assert.equal(toLocalDateTimeInput(""), "");
    assert.equal(toLocalDateTimeInput("invalid"), "");

    const sampleIso = "2026-12-12T09:30:00Z";
    const formatted = toLocalDateTimeInput(sampleIso);
    assert.match(formatted, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);

    // Verify round-trip back to the same minute in UTC
    const parsed = new Date(sampleIso);
    const expectedLocal = new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    assert.equal(formatted, expectedLocal);
  });

  it("getLocalTimeZone returns a non-empty timezone string", () => {
    const tz = getLocalTimeZone();
    assert.equal(typeof tz, "string");
    assert.ok(tz.length > 0);
  });
});
