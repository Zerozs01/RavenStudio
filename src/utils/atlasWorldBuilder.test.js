import { describe, expect, test } from "vitest";
import {
  WORLD_TEMPLATE_CATEGORY,
  WORLD_TEMPLATE_KIND,
  getFilledWorldBuilderLayerCount,
  hasWorldBuilderContent,
  isWorldTemplate,
  normalizeWorldBuilder,
} from "./atlasWorldBuilder";

describe("atlasWorldBuilder utils", () => {
  test("normalizeWorldBuilder returns cleaned 6-layer shape", () => {
    expect(
      normalizeWorldBuilder({
        physical: " walls ",
        resource: null,
        dilemma: " choose blood or bread ",
      }),
    ).toEqual({
      physical: "walls",
      resource: "",
      social: "",
      culture: "",
      tech: "",
      emotional: "",
      trap: "",
      dilemma: "choose blood or bread",
      constraintLoop: "",
    });
  });

  test("isWorldTemplate detects atlas world-template entries", () => {
    expect(isWorldTemplate({ kind: WORLD_TEMPLATE_KIND })).toBe(true);
    expect(isWorldTemplate({ category: WORLD_TEMPLATE_CATEGORY })).toBe(true);
    expect(isWorldTemplate({ type: WORLD_TEMPLATE_CATEGORY })).toBe(true);
    expect(isWorldTemplate({ category: "standing" })).toBe(false);
  });

  test("filled layer count and content check reflect populated layers", () => {
    const worldBuilder = normalizeWorldBuilder({
      physical: "cold rain",
      culture: "ritual debt",
      trap: "mercy costs status",
    });

    expect(getFilledWorldBuilderLayerCount(worldBuilder)).toBe(2);
    expect(hasWorldBuilderContent(worldBuilder)).toBe(true);
    expect(hasWorldBuilderContent(normalizeWorldBuilder())).toBe(false);
  });
});
