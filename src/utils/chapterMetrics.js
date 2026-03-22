import {
  SCENE_METRIC_DEFINITIONS,
  normalizeSceneMetrics,
} from "./sceneMetadata";

const roundMetricAverage = (value) => Math.round(value * 10) / 10;

export const formatMetricDisplayValue = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "0";

  const rounded = roundMetricAverage(numeric);
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
};

export const buildChapterMetricSummary = (chapter = {}, chapterIdx = 0) => {
  const scenes = (chapter?.scenes || []).map((scene, sceneIdx) => {
    const metrics = normalizeSceneMetrics(scene?.metrics);

    return {
      id: scene?.id || `${chapterIdx}_${sceneIdx}`,
      chapterIdx,
      sceneIdx,
      order: sceneIdx,
      title: scene?.title || "Untitled",
      synopsis: scene?.synopsis || scene?.summary || "",
      metrics,
    };
  });

  const sceneCount = scenes.length;
  const averageEntries = SCENE_METRIC_DEFINITIONS.map((definition) => {
    const total = scenes.reduce(
      (sum, scene) => sum + scene.metrics[definition.key],
      0,
    );

    return {
      ...definition,
      value: sceneCount > 0 ? roundMetricAverage(total / sceneCount) : 0,
    };
  });

  const series = SCENE_METRIC_DEFINITIONS.map((definition) => ({
    ...definition,
    points: scenes.map((scene) => ({
      id: `${definition.key}-${scene.id}`,
      chapterIdx: scene.chapterIdx,
      sceneIdx: scene.sceneIdx,
      order: scene.order,
      sceneTitle: scene.title,
      value: scene.metrics[definition.key],
    })),
  }));

  return {
    chapterIdx,
    chapterTitle: chapter?.title || `Chapter ${chapterIdx + 1}`,
    sceneCount,
    scenes,
    averageEntries,
    series,
  };
};

export const buildManuscriptMetricChapters = (manuscript = []) =>
  manuscript.map((chapter, chapterIdx) =>
    buildChapterMetricSummary(chapter, chapterIdx),
  );

export default {
  formatMetricDisplayValue,
  buildChapterMetricSummary,
  buildManuscriptMetricChapters,
};
