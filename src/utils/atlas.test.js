import { describe, expect, it } from "vitest";
import {
  buildAtlasCategoryMap,
  DEFAULT_ATLAS_CATEGORIES,
  normalizeAtlasCategory,
} from "./atlas";

describe("atlas utils", () => {
  it("normalizes known category aliases", () => {
    expect(normalizeAtlasCategory(" Standing ")).toBe("standing");
    expect(normalizeAtlasCategory("Laying Down")).toBe("laying_down");
    expect(normalizeAtlasCategory("lay-down")).toBe("laying_down");
    expect(normalizeAtlasCategory("")).toBe("");
  });

  it("builds category map and preserves unknown/missing categories", () => {
    const map = buildAtlasCategoryMap([
      { id: "a", name: "A", category: "standing" },
      { id: "b", name: "B", category: "custom poses" },
      { id: "legacy", name: "Legacy", type: "sitting" },
      { id: "c", name: "C" },
    ]);

    for (const key of DEFAULT_ATLAS_CATEGORIES) {
      expect(Array.isArray(map[key])).toBe(true);
    }

    expect(map.standing).toEqual([{ id: "a", name: "A", category: "standing" }]);
    expect(map.custom_poses).toEqual([
      { id: "b", name: "B", category: "custom_poses" },
    ]);
    expect(map.sitting).toEqual([
      { id: "legacy", name: "Legacy", type: "sitting", category: "sitting" },
    ]);
    expect(map.uncategorized).toEqual([{ id: "c", name: "C", category: "uncategorized" }]);
  });
});
