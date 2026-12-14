import { describe, it, expect } from "vitest";
import { shouldClearOnIdentityChange } from "@/components/layout/session-guard";

describe("shouldClearOnIdentityChange", () => {
  it("does NOT clear on the very first resolution (previous is undefined)", () => {
    expect(shouldClearOnIdentityChange(undefined, null)).toBe(false); // first load, guest
    expect(shouldClearOnIdentityChange(undefined, "user-a")).toBe(false); // first load, already signed in
  });

  it("does NOT clear when going from guest to signed-in (preserves not-yet-saved anonymous work)", () => {
    expect(shouldClearOnIdentityChange(null, "user-a")).toBe(false);
  });

  it("clears on sign-out (signed-in -> guest) — the actual reported bug", () => {
    expect(shouldClearOnIdentityChange("user-a", null)).toBe(true);
  });

  it("clears when switching to a different signed-in account in the same tab", () => {
    expect(shouldClearOnIdentityChange("user-a", "user-b")).toBe(true);
  });

  it("does NOT clear when the identity is unchanged (ordinary re-renders)", () => {
    expect(shouldClearOnIdentityChange("user-a", "user-a")).toBe(false);
    expect(shouldClearOnIdentityChange(null, null)).toBe(false);
  });
});
