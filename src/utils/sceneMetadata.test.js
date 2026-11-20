import { describe, expect, it } from "vitest";
import {
  createDefaultSceneMetadata,
  formatSceneMetricsInline,
  formatSceneSymbolBeatsInline,
  formatSceneSymbolsInline,
  getSceneMetricEntries,
  mergeSceneMetadata,
  normalizeSceneRating,
  normalizeSceneSymbolBeats,
  normalizeSceneMetrics,
  normalizeSceneSymbols,
  normalizeSceneCharacterArcBeats,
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
      rating: 0,
      symbols: [],
      symbolBeats: [],
      characterArcBeats: {},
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

  it("normalizes scene ratings into the supported 0-10 range", () => {
    expect(normalizeSceneRating(undefined)).toBe(0);
    expect(normalizeSceneRating(-3)).toBe(0);
    expect(normalizeSceneRating(8.9)).toBe(8);
    expect(normalizeSceneRating(999)).toBe(10);
  });

  it("normalizes symbols from textarea-style input and removes duplicates", () => {
    expect(
      normalizeSceneSymbols("Scarf\nMirror, scarf,   Key "),
    ).toEqual(["Scarf", "Mirror", "Key"]);
  });

  it("hydrates symbol beats from symbols and keeps setup as default stage", () => {
    expect(normalizeSceneSymbolBeats(undefined, ["Scarf", "Mirror"])).toEqual([
      {
        id: "scarf_0",
        symbolId: "",
        label: "Scarf",
        stage: "setup",
        note: "",
      },
      {
        id: "mirror_1",
        symbolId: "",
        label: "Mirror",
        stage: "setup",
        note: "",
      },
    ]);
  });

  it("keeps an explicit empty symbolBeats array empty instead of restoring fallback symbols", () => {
    expect(normalizeSceneSymbolBeats([], ["Scarf", "Mirror"])).toEqual([]);
  });

  it("merges metadata updates without dropping existing scene data", () => {
    const merged = mergeSceneMetadata(
      {
        title: "Scene 1",
        synopsis: "Intro",
        metrics: { tension: 2, infoPressure: 1 },
        symbols: ["Door"],
        symbolBeats: [
          { id: "door_0", symbolId: "", label: "Door", stage: "setup", note: "" },
        ],
        characterArcBeats: {
          rin: { needPressure: true, note: "Push her to ask for help" },
        },
      },
      {
        synopsis: "Updated",
        metrics: { tension: 4, physicalPressure: 3 },
        symbolBeats: [
          { id: "door_0", symbolId: "", label: "Door", stage: "payoff", note: "Finally opened" },
          { id: "bell_1", symbolId: "", label: "Bell", stage: "trigger", note: "" },
        ],
        characterArcBeats: {
          rin: { lieExposed: true },
          crow: { truthHint: true },
        },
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
      rating: 0,
      symbols: ["Door", "Bell"],
      symbolBeats: [
        {
          id: "door_0",
          symbolId: "",
          label: "Door",
          stage: "payoff",
          note: "Finally opened",
        },
        {
          id: "bell_1",
          symbolId: "",
          label: "Bell",
          stage: "trigger",
          note: "",
        },
      ],
      characterArcBeats: {
        rin: {
          needPressure: true,
          lieExposed: true,
          truthHint: false,
          somaticCue: false,
          note: "Push her to ask for help",
        },
        crow: {
          needPressure: false,
          lieExposed: false,
          truthHint: true,
          somaticCue: false,
          note: "",
        },
      },
    });
  });

  it("normalizes character-arc checklist entries and drops empty rows", () => {
    expect(
      normalizeSceneCharacterArcBeats({
        rin: {
          needPressure: 1,
          lieExposed: 0,
          truthHint: true,
          somaticCue: "",
          note: "  voice breaks  ",
        },
        empty: {
          note: "   ",
        },
      }),
    ).toEqual({
      rin: {
        needPressure: true,
        lieExposed: false,
        truthHint: true,
        somaticCue: false,
        note: "voice breaks",
      },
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
    expect(
      formatSceneSymbolBeatsInline([
        { id: "scarf_0", symbolId: "", label: "Scarf", stage: "setup" },
        { id: "mirror_1", symbolId: "", label: "Mirror", stage: "payoff" },
      ]),
    ).toBe("Scarf [setup], Mirror [payoff]");
  });
});
