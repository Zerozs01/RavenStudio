import { describe, expect, it } from "vitest";
import {
  buildTimelineMetricScenes,
  buildTimelineMetricSeries,
} from "./timelineMetrics";

describe("timelineMetrics", () => {
  it("flattens manuscript scenes in manuscript order with normalized metrics", () => {
    const scenes = buildTimelineMetricScenes([
      {
        title: "Architecture",
        scenes: [
          { id: "scene-1", title: "Meta-Design", metrics: { tension: 3 } },
          { id: "scene-2", title: "Research Pack", metrics: { emotionBeat: 4 } },
        ],
      },
      {
        title: "Chapter 1",
        scenes: [{ id: "scene-3", title: "Collapse", metrics: { timePressure: 2 } }],
      },
    ]);

    expect(scenes.map((scene) => scene.sceneTitle)).toEqual([
      "Meta-Design",
      "Research Pack",
      "Collapse",
    ]);
    expect(scenes.map((scene) => scene.order)).toEqual([0, 1, 2]);
    expect(scenes[0].metrics.tension).toBe(3);
    expect(scenes[1].metrics.emotionBeat).toBe(4);
    expect(scenes[2].metrics.timePressure).toBe(2);
  });

  it("builds metric series from the same ordered scene list", () => {
    const { scenes, series } = buildTimelineMetricSeries([
      {
        title: "Architecture",
        scenes: [
          {
            id: "scene-1",
            title: "Meta-Design",
            metrics: {
              tension: 1,
              infoPressure: 2,
              timePressure: 3,
              physicalPressure: 4,
              emotionBeat: 5,
            },
          },
        ],
      },
    ]);

    expect(scenes).toHaveLength(1);
    expect(series).toHaveLength(5);
    expect(series.find((entry) => entry.key === "physicalPressure")?.points[0]).toMatchObject({
      chapterIdx: 0,
      sceneIdx: 0,
      value: 4,
      sceneTitle: "Meta-Design",
    });
    expect(series.find((entry) => entry.key === "emotionBeat")?.points[0]?.value).toBe(5);
  });
});
