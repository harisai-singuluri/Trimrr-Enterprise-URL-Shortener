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

  it("resolves conflicting Tailwind utility classes via tailwind-merge", () => {
    assert.equal(cn("px-2 py-1 text-sm", "px-6 text-lg"), "py-1 px-6 text-lg");
    assert.equal(cn(["bg-red-500", { "bg-blue-500": true }]), "bg-blue-500");
  });
});
