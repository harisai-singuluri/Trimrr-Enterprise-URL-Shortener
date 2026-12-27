import {describe, expect, it} from "vitest";
import {
  getLocalDateTimeMin,
  getLocalTimeZone,
  toLocalDateTimeInput,
  toUtcIsoString,
} from "@/lib/date";

describe("date helpers", () => {
  it("formats YYYY-MM-DDTHH:mm local minimums and timezone names", () => {
    expect(getLocalDateTimeMin()).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(getLocalTimeZone().length).toBeGreaterThan(0);
  });

  it("converts valid local datetime strings to UTC ISO and rejects invalid values", () => {
    const iso = toUtcIsoString("2030-05-01T12:30");
    expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\.000Z$/);
    expect(toUtcIsoString("")).toBeNull();
    expect(toUtcIsoString("not-a-date")).toBeNull();
  });

  it("formats UTC ISO timestamps back to datetime-local strings", () => {
    expect(toLocalDateTimeInput("2030-05-01T12:30:00Z")).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(toLocalDateTimeInput("invalid")).toBe("");
  });
});
