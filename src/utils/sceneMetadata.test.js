import { describe, expect, it } from "vitest";
import {
  createDefaultSceneMetadata,
  formatSceneMetricsInline,
  formatSceneSymbolsInline,
  getSceneMetricEntries,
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

  it("exposes ordered metric entries and inline summaries from one shared source", () => {
    const entries = getSceneMetricEntries({
      tension: 3,
      infoPressure: 1,
      timePressure: 2,
      physicalPressure: 4,
      emotionBeat: 5,
    });

    expect(entries.map((entry) => entry.label)).toEqual([
      "Tension",
      "Info Pressure",
      "Time Pressure",
      "Physical Pressure",
      "Emotion Beat",
    ]);
    expect(entries.map((entry) => entry.value)).toEqual([3, 1, 2, 4, 5]);
    expect(formatSceneMetricsInline({ tension: 3, emotionBeat: 5 })).toBe(
      "Tension 3/5 | Info Pressure 0/5 | Time Pressure 0/5 | Physical Pressure 0/5 | Emotion Beat 5/5",
    );
    expect(formatSceneSymbolsInline("Scarf, Mirror\nKey")).toBe(
      "Scarf, Mirror, Key",
    );
  });
});
