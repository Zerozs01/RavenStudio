import {
  SCENE_METRIC_DEFINITIONS,
  normalizeSceneMetrics,
} from "./sceneMetadata";

export const buildTimelineMetricScenes = (manuscript = []) => {
  const scenes = [];

  manuscript.forEach((chapter, chapterIdx) => {
    const chapterTitle = chapter?.title || `Chapter ${chapterIdx + 1}`;
    (chapter?.scenes || []).forEach((scene, sceneIdx) => {
      scenes.push({
        id: scene?.id || `${chapterIdx}_${sceneIdx}`,
        order: scenes.length,
        chapterIdx,
        sceneIdx,
        chapterTitle,
        sceneTitle: scene?.title || "Untitled",
        sceneSynopsis: scene?.synopsis || scene?.summary || "",
        metrics: normalizeSceneMetrics(scene?.metrics),
      });
    });
  });

  return scenes;
};

export const buildTimelineMetricSeries = (manuscript = []) => {
  const scenes = buildTimelineMetricScenes(manuscript);

  return {
    scenes,
    series: SCENE_METRIC_DEFINITIONS.map((definition) => ({
      ...definition,
      points: scenes.map((scene) => ({
        id: `${definition.key}-${scene.id}`,
        sceneId: scene.id,
        chapterIdx: scene.chapterIdx,
        sceneIdx: scene.sceneIdx,
        chapterTitle: scene.chapterTitle,
        sceneTitle: scene.sceneTitle,
        sceneSynopsis: scene.sceneSynopsis,
        order: scene.order,
        value: scene.metrics[definition.key],
      })),
    })),
  };
};

export default {
  buildTimelineMetricScenes,
  buildTimelineMetricSeries,
};
