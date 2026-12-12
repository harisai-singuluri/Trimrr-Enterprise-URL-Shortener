import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cn } from "../lib/utils.js";

describe("utils.cn", () => {
  it("merges conditional classes and ignores falsy values", () => {
    const isActive = true;
    const isDisabled = false;
    const result = cn(
      "px-4 py-2",
      isActive && "bg-indigo-600",
      isDisabled && "opacity-50",
      null,
      undefined
    );
    assert.equal(result, "px-4 py-2 bg-indigo-600");
  });

});
