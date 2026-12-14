import { describe, it, expect } from "vitest";
import { resolveMarginPt, formatQuestionNumber, formatMcqMarker } from "@/lib/document-formatting";

describe("resolveMarginPt", () => {
  it("resolves named presets to their fixed pt values", () => {
    expect(resolveMarginPt({ marginPreset: "Narrow" })).toBe(28);
    expect(resolveMarginPt({ marginPreset: "Normal" })).toBe(42);
    expect(resolveMarginPt({ marginPreset: "Wide" })).toBe(64);
  });

  it("uses the custom value when marginPreset is Custom", () => {
    expect(resolveMarginPt({ marginPreset: "Custom", customMarginPt: 50 })).toBe(50);
  });

  it("falls back to Normal if Custom is chosen with no valid custom value", () => {
    expect(resolveMarginPt({ marginPreset: "Custom" })).toBe(42);
    expect(resolveMarginPt({ marginPreset: "Custom", customMarginPt: 0 })).toBe(42);
    expect(resolveMarginPt({ marginPreset: "Custom", customMarginPt: -5 })).toBe(42);
  });
});

describe("formatQuestionNumber", () => {
  it("formats each numbering style correctly", () => {
    expect(formatQuestionNumber(3, "1.")).toBe("3.");
    expect(formatQuestionNumber(3, "Q1")).toBe("Q3");
    expect(formatQuestionNumber(3, "Question 1")).toBe("Question 3");
    expect(formatQuestionNumber(3, "①")).toBe("③");
  });

  it("uses circled-digit Unicode correctly at the boundaries (1 and 20)", () => {
    expect(formatQuestionNumber(1, "①")).toBe("①");
    expect(formatQuestionNumber(20, "①")).toBe("⑳");
  });

  it("falls back to a plain numeral for circled style beyond 20 (no such Unicode glyph)", () => {
    expect(formatQuestionNumber(21, "①")).toBe("21.");
    expect(formatQuestionNumber(50, "①")).toBe("50.");
  });
});

describe("formatMcqMarker", () => {
  it("formats each letter-based marker style correctly for option index 0-3", () => {
    expect(formatMcqMarker(0, "A)")).toBe("A)");
    expect(formatMcqMarker(1, "A)")).toBe("B)");
    expect(formatMcqMarker(2, "A.")).toBe("C.");
    expect(formatMcqMarker(3, "(A)")).toBe("(D)");
  });

  it("includes the letter alongside bullet-style markers", () => {
    expect(formatMcqMarker(0, "□")).toBe("□ A.");
    expect(formatMcqMarker(1, "●")).toBe("● B.");
  });
});
