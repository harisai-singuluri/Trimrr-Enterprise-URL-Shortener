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

});
