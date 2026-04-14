import {
  normalizeSceneCharacterArcBeats,
  normalizeSceneMetrics,
  normalizeSceneSymbolBeats,
} from "./sceneMetadata";
import { buildProjectSymbolAnalytics } from "./symbolAnalytics";

export const WRITER_EDITORIAL_FILTER_DEFINITIONS = [
  {
    key: "awaiting_payoff",
    label: "Awaiting Payoff",
    shortLabel: "Payoff",
  },
  {
    key: "high_pressure",
    label: "High Pressure",
    shortLabel: "Pressure",
  },
  {
    key: "somatic_cue",
    label: "Somatic Cue",
    shortLabel: "Somatic",
  },
  {
    key: "missing_synopsis",
    label: "Missing Synopsis",
    shortLabel: "Synopsis",
  },
];

const EMPTY_COUNTS = WRITER_EDITORIAL_FILTER_DEFINITIONS.reduce(
  (counts, definition) => ({
    ...counts,
    [definition.key]: 0,
  }),
  {},
);

const getSceneSymbolLookupKey = (beat = {}) =>
  String(beat.symbolId || "").trim() ||
  `local_${String(beat.label || "").trim().toLowerCase()}`;

export const getSceneEditorialSignals = (scene = {}, symbolStatusById = new Map()) => {
  const metrics = normalizeSceneMetrics(scene?.metrics);
  const characterArcEntries = Object.values(
    normalizeSceneCharacterArcBeats(scene?.characterArcBeats),
  );
  const hasAwaitingPayoff = normalizeSceneSymbolBeats(
    scene?.symbolBeats,
    scene?.symbols,
  ).some(
    (beat) =>
      symbolStatusById.get(getSceneSymbolLookupKey(beat)) === "awaiting_payoff",
  );
  const maxMetricValue = Math.max(0, ...Object.values(metrics));

  return {
    awaiting_payoff: hasAwaitingPayoff,
    high_pressure: maxMetricValue >= 4,
    somatic_cue: characterArcEntries.some((entry) => entry?.somaticCue),
    missing_synopsis: !String(scene?.synopsis || "").trim(),
  };
};

export const buildWriterEditorialFilterModel = (
  manuscript = [],
  symbolRegistry = [],
  activeFilterKeys = [],
) => {
  const activeKeys = Array.isArray(activeFilterKeys)
    ? activeFilterKeys.filter((key) =>
        WRITER_EDITORIAL_FILTER_DEFINITIONS.some(
          (definition) => definition.key === key,
        ),
      )
    : [];
  const activeKeySet = new Set(activeKeys);
  const symbolStatusById = new Map(
    buildProjectSymbolAnalytics(manuscript, symbolRegistry).map((entry) => [
      entry.symbolId,
      entry.status,
    ]),
  );
  const countsByKey = { ...EMPTY_COUNTS };
  let totalScenes = 0;
  let totalVisibleScenes = 0;

  const chapters = (Array.isArray(manuscript) ? manuscript : [])
    .map((chapter, chapterIdx) => {
      const sceneEntries = (Array.isArray(chapter?.scenes) ? chapter.scenes : []).map(
        (scene, sceneIdx) => {
          const signals = getSceneEditorialSignals(scene, symbolStatusById);
          totalScenes += 1;

          Object.entries(signals).forEach(([key, isActive]) => {
            if (isActive) countsByKey[key] += 1;
          });

          const matches =
            activeKeySet.size === 0 ||
            [...activeKeySet].every((key) => Boolean(signals[key]));

          if (matches) totalVisibleScenes += 1;

          return {
            scene,
            sceneIdx,
            signals,
            matches,
          };
        },
      );

      const visibleScenes = sceneEntries.filter((entry) => entry.matches);

      return {
        chapter,
        chapterIdx,
        scenes: visibleScenes,
        totalSceneCount: sceneEntries.length,
        matchedSceneCount: visibleScenes.length,
      };
    })
    .filter(
      (entry) => activeKeySet.size === 0 || entry.matchedSceneCount > 0,
    );

  return {
    activeFilterKeys: activeKeys,
    countsByKey,
    chapters,
    totalScenes,
    totalVisibleScenes,
    totalChapters: Array.isArray(manuscript) ? manuscript.length : 0,
    totalVisibleChapters: chapters.length,
  };
};
