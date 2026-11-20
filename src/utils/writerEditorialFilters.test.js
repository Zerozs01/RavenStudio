import { describe, expect, test } from "vitest";
import {
  buildWriterEditorialFilterModel,
  getSceneEditorialSignals,
} from "./writerEditorialFilters";

describe("writerEditorialFilters", () => {
  test("detects awaiting payoff, pressure, somatic cue, and missing synopsis signals", () => {
    const symbolStatusById = new Map([
      ["local_clock", "awaiting_payoff"],
      ["local_key", "resolved"],
    ]);

    expect(
      getSceneEditorialSignals(
        {
          synopsis: " ",
          metrics: { tension: 4, emotionBeat: 1 },
          symbols: ["Clock", "Key"],
          characterArcBeats: {
            hero: { somaticCue: true },
          },
        },
        symbolStatusById,
      ),
    ).toEqual({
      awaiting_payoff: true,
      high_pressure: true,
      somatic_cue: true,
      missing_synopsis: true,
    });
  });

  test("filters visible scenes by all selected editorial flags", () => {
    const manuscript = [
      {
        title: "Chapter 1",
        scenes: [
          {
            title: "Setup Clock",
            synopsis: "",
            symbolBeats: [{ id: "clock_1", label: "Clock", stage: "setup" }],
            metrics: { tension: 4 },
          },
          {
            title: "Payoff Key",
            synopsis: "Key resolves",
            symbolBeats: [{ id: "key_2", label: "Key", stage: "payoff" }],
            metrics: { tension: 2 },
          },
          {
            title: "Somatic Panic",
            synopsis: "Body cue",
            metrics: { emotionBeat: 5 },
            characterArcBeats: {
              hero: { somaticCue: true },
            },
          },
        ],
      },
    ];

    const model = buildWriterEditorialFilterModel(manuscript, [], [
      "high_pressure",
      "missing_synopsis",
    ]);

    expect(model.countsByKey).toEqual({
      awaiting_payoff: 1,
      high_pressure: 2,
      somatic_cue: 1,
      missing_synopsis: 1,
    });
    expect(model.totalScenes).toBe(3);
    expect(model.totalVisibleScenes).toBe(1);
    expect(model.chapters).toHaveLength(1);
    expect(model.chapters[0].matchedSceneCount).toBe(1);
    expect(model.chapters[0].scenes[0].scene.title).toBe("Setup Clock");
  });
});
