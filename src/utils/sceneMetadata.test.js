import { describe, expect, it } from "vitest";
import {
  createDefaultSceneMetadata,
  mergeSceneMetadata,
  normalizeSceneMetrics,
  normalizeSceneSymbols,
} from "./sceneMetadata";

describe("sceneMetadata", () => {
  it("creates a default additive scene metadata payload", () => {
    expect(createDefaultSceneMetadata()).toEqual({
      metrics: {
        tension: 0,
        infoPressure: 0,
        timePressure: 0,
        physicalPressure: 0,
        emotionBeat: 0,
      },
      symbols: [],
    });
  });

  it("normalizes and clamps scene metrics into the supported 0-5 range", () => {
    expect(
      normalizeSceneMetrics({
        tension: "6",
        infoPressure: -1,
        timePressure: "2",
        physicalPressure: null,
        emotionBeat: 4.9,
      }),
    ).toEqual({
      tension: 5,
      infoPressure: 0,
      timePressure: 2,
      physicalPressure: 0,
      emotionBeat: 4,
    });
  });

  it("normalizes symbols from textarea-style input and removes duplicates", () => {
    expect(
      normalizeSceneSymbols("Scarf\nMirror, scarf,   Key "),
    ).toEqual(["Scarf", "Mirror", "Key"]);
  });

  it("merges metadata updates without dropping existing scene data", () => {
    const merged = mergeSceneMetadata(
      {
        title: "Scene 1",
        synopsis: "Intro",
        metrics: { tension: 2, infoPressure: 1 },
        symbols: ["Door"],
      },
      {
        synopsis: "Updated",
        metrics: { tension: 4, physicalPressure: 3 },
        symbols: "Door, Bell",
      },
    );

    expect(merged).toEqual({
      title: "Scene 1",
      synopsis: "Updated",
      metrics: {
        tension: 4,
        infoPressure: 1,
        timePressure: 0,
        physicalPressure: 3,
        emotionBeat: 0,
      },
      symbols: ["Door", "Bell"],
    });
  });
});
