import { normalizeSceneSymbolBeats } from "./sceneMetadata";
import { normalizeSymbolRegistry } from "./symbolRegistry";

const SYMBOL_STAGE_ORDER = ["setup", "trigger", "payoff", "echo"];

const buildStageCounts = () => ({
  setup: 0,
  trigger: 0,
  payoff: 0,
  echo: 0,
});

const buildOccurrenceLabel = (chapterTitle, sceneTitle, chapterIdx, sceneIdx) =>
  `${chapterTitle || `Chapter ${chapterIdx + 1}`} -> ${sceneTitle || `Scene ${sceneIdx + 1}`}`;

export const buildProjectSymbolAnalytics = (manuscript = [], symbolRegistry = []) => {
  const registry = normalizeSymbolRegistry(symbolRegistry);
  const analyticsById = new Map(
    registry.map((entry) => [
      entry.id,
      {
        symbolId: entry.id,
        label: entry.label,
        aliases: entry.aliases || [],
        stageCounts: buildStageCounts(),
        occurrences: [],
        status: "unseen",
      },
    ]),
  );

  (Array.isArray(manuscript) ? manuscript : []).forEach((chapter, chapterIdx) => {
    (Array.isArray(chapter?.scenes) ? chapter.scenes : []).forEach((scene, sceneIdx) => {
      normalizeSceneSymbolBeats(scene?.symbolBeats, scene?.symbols).forEach((beat) => {
        const symbolId =
          String(beat.symbolId || "").trim() ||
          `local_${String(beat.label || "").trim().toLowerCase()}`;
        const existing =
          analyticsById.get(symbolId) ||
          {
            symbolId,
            label: beat.label,
            aliases: [],
            stageCounts: buildStageCounts(),
            occurrences: [],
            status: "unseen",
          };

        existing.label = existing.label || beat.label;
        existing.stageCounts[beat.stage] = (existing.stageCounts[beat.stage] || 0) + 1;
        existing.occurrences.push({
          symbolId,
          label: beat.label,
          stage: beat.stage,
          note: beat.note || "",
          chapterIdx,
          sceneIdx,
          chapterTitle: chapter?.title || "",
          sceneTitle: scene?.title || "",
          locationLabel: buildOccurrenceLabel(
            chapter?.title,
            scene?.title,
            chapterIdx,
            sceneIdx,
          ),
        });

        analyticsById.set(symbolId, existing);
      });
    });
  });

  return [...analyticsById.values()]
    .map((entry) => {
      const hasSetup = entry.stageCounts.setup > 0;
      const hasTrigger = entry.stageCounts.trigger > 0;
      const hasPayoff = entry.stageCounts.payoff > 0;
      const hasEcho = entry.stageCounts.echo > 0;

      let status = "unseen";
      if (hasPayoff) status = "resolved";
      else if (hasSetup || hasTrigger) status = "awaiting_payoff";
      else if (hasEcho) status = "echo_only";

      return {
        ...entry,
        status,
        dominantStage:
          SYMBOL_STAGE_ORDER.find((stage) => entry.stageCounts[stage] > 0) || null,
        latestOccurrence: entry.occurrences[entry.occurrences.length - 1] || null,
      };
    })
    .sort((left, right) => left.label.localeCompare(right.label));
};

export const getSceneSymbolInsights = (
  sceneSymbolBeats = [],
  manuscript = [],
  symbolRegistry = [],
) => {
  const analytics = buildProjectSymbolAnalytics(manuscript, symbolRegistry);
  const analyticsById = new Map(analytics.map((entry) => [entry.symbolId, entry]));

  return normalizeSceneSymbolBeats(sceneSymbolBeats).map((beat) => {
    const symbolId =
      String(beat.symbolId || "").trim() ||
      `local_${String(beat.label || "").trim().toLowerCase()}`;
    const summary = analyticsById.get(symbolId);

    return {
      beat,
      summary:
        summary ||
        {
          symbolId,
          label: beat.label,
          aliases: [],
          stageCounts: buildStageCounts(),
          occurrences: [],
          status: "unseen",
          dominantStage: null,
          latestOccurrence: null,
        },
    };
  });
};
