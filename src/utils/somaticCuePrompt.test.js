import { describe, expect, test } from "vitest";
import {
  analyzeSomaticCueText,
  loadSomaticCueSuggestions,
  normalizeSomaticCueCustomSuggestions,
} from "./somaticCuePrompt";

describe("somaticCuePrompt utils", () => {
  test("detects direct tell emotion when no somatic markers are present", () => {
    const analysis = analyzeSomaticCueText("เธอกลัวจนแทบพูดไม่ออก");

    expect(analysis.hasPrompt).toBe(true);
    expect(analysis.primaryIntentKey).toBe("fear");
    expect(analysis.matches[0]?.word).toBe("กลัว");
  });

  test("suppresses prompt when paragraph already contains body markers", () => {
    const analysis = analyzeSomaticCueText("เธอกลัวจนลมหายใจสั่นเครือ");

    expect(analysis.hasPrompt).toBe(false);
    expect(analysis.hasSomaticMarkers).toBe(true);
    expect(analysis.markers).toContain("ลมหายใจ");
  });

  test("loads somatic suggestions from vocabulary-backed tags", async () => {
    const suggestions = await loadSomaticCueSuggestions("fear", { limit: 4 });

    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions[0]).toHaveProperty("word");
    expect(typeof suggestions[0].word).toBe("string");
  });

  test("custom suggestions are normalized and prioritized", async () => {
    expect(
      normalizeSomaticCueCustomSuggestions({
        fear: [" ลมหายใจขาดห้วง ", "", "ลมหายใจขาดห้วง"],
      }).fear,
    ).toEqual(["ลมหายใจขาดห้วง"]);

    const suggestions = await loadSomaticCueSuggestions("fear", {
      limit: 2,
      customSuggestions: {
        fear: ["ลมหายใจขาดห้วง"],
      },
    });

    expect(suggestions[0]?.word).toBe("ลมหายใจขาดห้วง");
    expect(suggestions[0]?.category).toBe("CUSTOM");
  });
});
