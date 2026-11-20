const SCENE_METRIC_LIMITS = {
  min: 0,
  max: 5,
};

export const SCENE_RATING_LIMITS = {
  min: 0,
  max: 10,
};

export const SCENE_METRIC_KEYS = [
  "tension",
  "infoPressure",
  "timePressure",
  "physicalPressure",
  "emotionBeat",
];

export const SCENE_METRIC_DEFINITIONS = [
  {
    key: "tension",
    label: "Tension",
    shortLabel: "Tension",
    badge: "T",
    color: "#f59e0b",
  },
  {
    key: "infoPressure",
    label: "Info Pressure",
    shortLabel: "Info",
    badge: "I",
    color: "#22d3ee",
  },
  {
    key: "timePressure",
    label: "Time Pressure",
    shortLabel: "Time",
    badge: "Ti",
    color: "#3b82f6",
  },
  {
    key: "physicalPressure",
    label: "Physical Pressure",
    shortLabel: "Body",
    badge: "P",
    color: "#8b5cf6",
  },
  {
    key: "emotionBeat",
    label: "Emotion Beat",
    shortLabel: "Emotion",
    badge: "E",
    color: "#a21caf",
  },
];

export const SCENE_SYMBOL_STAGE_DEFINITIONS = [
  {
    key: "setup",
    label: "Setup",
    shortLabel: "Set",
    color: "#f59e0b",
  },
  {
    key: "trigger",
    label: "Trigger",
    shortLabel: "Trig",
    color: "#3b82f6",
  },
  {
    key: "payoff",
    label: "Payoff",
    shortLabel: "Pay",
    color: "#8b5cf6",
  },
  {
    key: "echo",
    label: "Echo",
    shortLabel: "Echo",
    color: "#a21caf",
  },
];

export const createDefaultSceneMetrics = () => ({
  tension: 0,
  infoPressure: 0,
  timePressure: 0,
  physicalPressure: 0,
  emotionBeat: 0,
});

export const createDefaultSceneCharacterArcBeat = () => ({
  needPressure: false,
  lieExposed: false,
  truthHint: false,
  somaticCue: false,
  note: "",
});

export const createDefaultSceneSymbolBeat = () => ({
  id: "",
  symbolId: "",
  label: "",
  stage: "setup",
  note: "",
});

export const createDefaultSceneMetadata = () => ({
  metrics: createDefaultSceneMetrics(),
  rating: 0,
  symbols: [],
  symbolBeats: [],
  characterArcBeats: {},
});

const clampMetricValue = (value) => {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) return SCENE_METRIC_LIMITS.min;
  return Math.min(
    SCENE_METRIC_LIMITS.max,
    Math.max(SCENE_METRIC_LIMITS.min, parsed),
  );
};

export const normalizeSceneRating = (value) => {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) return SCENE_RATING_LIMITS.min;

  return Math.min(
    SCENE_RATING_LIMITS.max,
    Math.max(SCENE_RATING_LIMITS.min, parsed),
  );
};

export const normalizeSceneMetrics = (metrics = {}) => {
  const source =
    metrics && typeof metrics === "object" && !Array.isArray(metrics)
      ? metrics
      : {};

  return SCENE_METRIC_KEYS.reduce((normalized, key) => {
    normalized[key] = clampMetricValue(source[key]);
    return normalized;
  }, createDefaultSceneMetrics());
};

export const normalizeSceneSymbols = (symbols = []) => {
  const rawItems = Array.isArray(symbols)
    ? symbols
    : typeof symbols === "string"
      ? symbols.split(/[\n,]/)
      : [];

  const seen = new Set();
  return rawItems.reduce((list, entry) => {
    const value = String(entry || "").trim();
    if (!value) return list;

    const dedupeKey = value.toLowerCase();
    if (seen.has(dedupeKey)) return list;

    seen.add(dedupeKey);
    list.push(value);
    return list;
  }, []);
};

const slugifySymbolBeatId = (value = "") => {
  const slug = String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  return slug || "symbol";
};

const normalizeSceneSymbolStage = (stage) => {
  const value = String(stage || "").trim().toLowerCase();
  return SCENE_SYMBOL_STAGE_DEFINITIONS.some((entry) => entry.key === value)
    ? value
    : "setup";
};

const normalizeSceneSymbolBeatEntry = (entry = {}, index = 0) => {
  if (typeof entry === "string") {
    const label = String(entry || "").trim();
    return label
      ? {
          id: slugifySymbolBeatId(label),
          symbolId: "",
          label,
          stage: "setup",
          note: "",
        }
      : null;
  }

  const source =
    entry && typeof entry === "object" && !Array.isArray(entry) ? entry : {};
  const label = String(source.label || source.name || "").trim();
  if (!label) return null;

  return {
    id: String(source.id || "").trim() || `${slugifySymbolBeatId(label)}_${index}`,
    symbolId: String(source.symbolId || "").trim(),
    label,
    stage: normalizeSceneSymbolStage(source.stage),
    note: String(source.note || "").trim(),
  };
};

export const normalizeSceneSymbolBeats = (symbolBeats, fallbackSymbols = []) => {
  const hasExplicitSymbolBeatArray = Array.isArray(symbolBeats);
  const source = hasExplicitSymbolBeatArray ? symbolBeats : [];
  const normalized = [];
  const seen = new Set();

  source.forEach((entry, index) => {
    const normalizedEntry = normalizeSceneSymbolBeatEntry(entry, index);
    if (!normalizedEntry) return;

    const dedupeKey = normalizedEntry.id.toLowerCase();
    if (seen.has(dedupeKey)) return;

    seen.add(dedupeKey);
    normalized.push(normalizedEntry);
  });

  if (normalized.length > 0 || hasExplicitSymbolBeatArray) return normalized;

  return normalizeSceneSymbols(fallbackSymbols).map((label, index) => ({
    id: `${slugifySymbolBeatId(label)}_${index}`,
    symbolId: "",
    label,
    stage: "setup",
    note: "",
  }));
};

export const syncSceneSymbolBeatsWithSymbols = (
  currentSymbolBeats = [],
  symbols = [],
) => {
  const normalizedSymbols = normalizeSceneSymbols(symbols);
  const current = normalizeSceneSymbolBeats(currentSymbolBeats);
  const byLabel = new Map(
    current.map((entry) => [entry.label.trim().toLowerCase(), entry]),
  );

  return normalizedSymbols.map((label, index) => {
    const existing = byLabel.get(label.toLowerCase());
    return existing
      ? {
          ...existing,
          label,
        }
      : {
          id: `${slugifySymbolBeatId(label)}_${index}`,
          symbolId: "",
          label,
          stage: "setup",
          note: "",
        };
  });
};

const normalizeSceneCharacterArcEntry = (entry = {}) => {
  const source =
    entry && typeof entry === "object" && !Array.isArray(entry) ? entry : {};

  return {
    needPressure: Boolean(source.needPressure),
    lieExposed: Boolean(source.lieExposed),
    truthHint: Boolean(source.truthHint),
    somaticCue: Boolean(source.somaticCue),
    note: String(source.note || "").trim(),
  };
};

const hasCharacterArcSignal = (entry = {}) =>
  Boolean(
    entry.needPressure ||
      entry.lieExposed ||
      entry.truthHint ||
      entry.somaticCue ||
      entry.note,
  );

export const normalizeSceneCharacterArcBeats = (characterArcBeats = {}) => {
  const source =
    characterArcBeats &&
    typeof characterArcBeats === "object" &&
    !Array.isArray(characterArcBeats)
      ? characterArcBeats
      : {};

  return Object.entries(source).reduce((normalized, [characterId, entry]) => {
    const cleanId = String(characterId || "").trim();
    if (!cleanId) return normalized;

    const normalizedEntry = normalizeSceneCharacterArcEntry(entry);
    if (!hasCharacterArcSignal(normalizedEntry)) return normalized;

    normalized[cleanId] = normalizedEntry;
    return normalized;
  }, {});
};

export const mergeSceneCharacterArcBeats = (
  currentCharacterArcBeats = {},
  updates = {},
) => {
  const current = normalizeSceneCharacterArcBeats(currentCharacterArcBeats);
  const patch =
    updates && typeof updates === "object" && !Array.isArray(updates)
      ? updates
      : {};
  const merged = { ...current };

  Object.entries(patch).forEach(([characterId, entry]) => {
    const cleanId = String(characterId || "").trim();
    if (!cleanId) return;

    if (entry == null) {
      delete merged[cleanId];
      return;
    }

    const nextEntry = normalizeSceneCharacterArcEntry({
      ...(merged[cleanId] || createDefaultSceneCharacterArcBeat()),
      ...(entry || {}),
    });

    if (!hasCharacterArcSignal(nextEntry)) {
      delete merged[cleanId];
      return;
    }

    merged[cleanId] = nextEntry;
  });

  return normalizeSceneCharacterArcBeats(merged);
};

export const normalizeSceneMetadata = (scene = {}) => ({
  metrics: normalizeSceneMetrics(scene?.metrics),
  rating: normalizeSceneRating(scene?.rating),
  symbols: normalizeSceneSymbols(scene?.symbols),
  symbolBeats: normalizeSceneSymbolBeats(scene?.symbolBeats, scene?.symbols),
  characterArcBeats: normalizeSceneCharacterArcBeats(scene?.characterArcBeats),
});

export const getSceneMetricEntries = (metrics = {}) => {
  const normalizedMetrics = normalizeSceneMetrics(metrics);
  return SCENE_METRIC_DEFINITIONS.map((definition) => ({
    ...definition,
    value: normalizedMetrics[definition.key],
  }));
};

export const formatSceneMetricsInline = (metrics = {}) =>
  getSceneMetricEntries(metrics)
    .map((entry) => `${entry.label} ${entry.value}/5`)
    .join(" | ");

export const formatSceneSymbolsInline = (symbols = []) => {
  const normalizedSymbols = normalizeSceneSymbols(symbols);
  return normalizedSymbols.length > 0 ? normalizedSymbols.join(", ") : "";
};

export const formatSceneSymbolBeatsInline = (
  symbolBeats = [],
  fallbackSymbols = [],
) => {
  const normalizedSymbolBeats = normalizeSceneSymbolBeats(
    symbolBeats,
    fallbackSymbols,
  );

  return normalizedSymbolBeats
    .map((entry) => `${entry.label} [${normalizeSceneSymbolStage(entry.stage)}]`)
    .join(", ");
};

export const mergeSceneMetadata = (scene = {}, updates = {}) => {
  const hasMetricsPatch =
    updates &&
    typeof updates === "object" &&
    !Array.isArray(updates) &&
    "metrics" in updates;
  const hasSymbolsPatch =
    updates &&
    typeof updates === "object" &&
    !Array.isArray(updates) &&
    "symbols" in updates;
  const hasSymbolBeatsPatch =
    updates &&
    typeof updates === "object" &&
    !Array.isArray(updates) &&
    "symbolBeats" in updates;
  const hasCharacterArcPatch =
    updates &&
    typeof updates === "object" &&
    !Array.isArray(updates) &&
    "characterArcBeats" in updates;
  const hasRatingPatch =
    updates &&
    typeof updates === "object" &&
    !Array.isArray(updates) &&
    "rating" in updates;

  const currentMetadata = normalizeSceneMetadata(scene);
  const nextMetrics = hasMetricsPatch
    ? normalizeSceneMetrics({
        ...currentMetadata.metrics,
        ...(updates.metrics || {}),
      })
    : currentMetadata.metrics;
  const nextSymbolBeats = hasSymbolBeatsPatch
    ? normalizeSceneSymbolBeats(updates.symbolBeats, currentMetadata.symbols)
    : hasSymbolsPatch
      ? syncSceneSymbolBeatsWithSymbols(
          currentMetadata.symbolBeats,
          updates.symbols,
        )
      : currentMetadata.symbolBeats;
  const nextSymbols = nextSymbolBeats.map((entry) => entry.label);
  const nextCharacterArcBeats = hasCharacterArcPatch
    ? mergeSceneCharacterArcBeats(
        currentMetadata.characterArcBeats,
        updates.characterArcBeats,
      )
    : currentMetadata.characterArcBeats;
  const nextRating = hasRatingPatch
    ? normalizeSceneRating(updates.rating)
    : currentMetadata.rating;

  return {
    ...scene,
    ...(updates || {}),
    metrics: nextMetrics,
    rating: nextRating,
    symbols: nextSymbols,
    symbolBeats: nextSymbolBeats,
    characterArcBeats: nextCharacterArcBeats,
  };
};
