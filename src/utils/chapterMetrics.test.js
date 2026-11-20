import { describe, expect, it } from "vitest";
import {
  buildChapterMetricSummary,
  formatMetricDisplayValue,
} from "./chapterMetrics";

describe("chapterMetrics", () => {
  it("builds chapter metric averages and series in scene order", () => {
    const summary = buildChapterMetricSummary(
      {
        title: "Architecture",
        scenes: [
          {
            id: "scene-1",
            title: "Meta-Design",
            metrics: {
              tension: 2,
              infoPressure: 1,
              emotionBeat: 4,
            },
          },
          {
            id: "scene-2",
            title: "Research Pack",
            metrics: {
              tension: 4,
              physicalPressure: 3,
            },
          },
        ],
      },
      0,
    );

    expect(summary.chapterTitle).toBe("Architecture");
    expect(summary.sceneCount).toBe(2);
    expect(
      summary.averageEntries.find((entry) => entry.key === "tension")?.value,
    ).toBe(3);
    expect(
      summary.averageEntries.find((entry) => entry.key === "infoPressure")
        ?.value,
    ).toBe(0.5);
    expect(
      summary.averageEntries.find((entry) => entry.key === "physicalPressure")
        ?.value,
    ).toBe(1.5);
    expect(
      summary.series
        .find((entry) => entry.key === "emotionBeat")
        ?.points.map((point) => point.value),
    ).toEqual([4, 0]);
  });

  it("formats chapter averages for compact metric chips", () => {
    expect(formatMetricDisplayValue(3)).toBe("3");
    expect(formatMetricDisplayValue(2.25)).toBe("2.3");
    expect(formatMetricDisplayValue(undefined)).toBe("0");
  });
});
