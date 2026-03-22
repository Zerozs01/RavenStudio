const SCENE_METRIC_LIMITS = {
  min: 0,
  max: 5,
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

export const createDefaultSceneMetrics = () => ({
  tension: 0,
  infoPressure: 0,
  timePressure: 0,
  physicalPressure: 0,
  emotionBeat: 0,
});

export const createDefaultSceneMetadata = () => ({
  metrics: createDefaultSceneMetrics(),
  symbols: [],
});

const clampMetricValue = (value) => {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) return SCENE_METRIC_LIMITS.min;
  return Math.min(
    SCENE_METRIC_LIMITS.max,
    Math.max(SCENE_METRIC_LIMITS.min, parsed),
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

export const normalizeSceneMetadata = (scene = {}) => ({
  metrics: normalizeSceneMetrics(scene?.metrics),
  symbols: normalizeSceneSymbols(scene?.symbols),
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

  const currentMetadata = normalizeSceneMetadata(scene);
  const nextMetrics = hasMetricsPatch
    ? normalizeSceneMetrics({
        ...currentMetadata.metrics,
        ...(updates.metrics || {}),
      })
    : currentMetadata.metrics;
  const nextSymbols = hasSymbolsPatch
    ? normalizeSceneSymbols(updates.symbols)
    : currentMetadata.symbols;

  return {
    ...scene,
    ...(updates || {}),
    metrics: nextMetrics,
    symbols: nextSymbols,
  };
};
