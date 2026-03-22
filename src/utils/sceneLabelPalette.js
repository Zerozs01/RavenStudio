export const SCENE_LABEL_OPTIONS = [
  {
    key: "none",
    value: null,
    fill: "#64748b",
    border: "rgba(148,163,184,0.24)",
    glow: "rgba(148,163,184,0.08)",
    edge: "rgba(148,163,184,0.5)",
  },
  {
    key: "red",
    value: "red",
    fill: "#facc15",
    border: "rgba(250,204,21,0.38)",
    glow: "rgba(250,204,21,0.14)",
    edge: "#facc15",
  },
  {
    key: "yellow",
    value: "yellow",
    fill: "#fb923c",
    border: "rgba(251,146,60,0.4)",
    glow: "rgba(251,146,60,0.14)",
    edge: "#fb923c",
  },
  {
    key: "green",
    value: "green",
    fill: "#22d3ee",
    border: "rgba(34,211,238,0.4)",
    glow: "rgba(34,211,238,0.14)",
    edge: "#22d3ee",
  },
  {
    key: "blue",
    value: "blue",
    fill: "#3b82f6",
    border: "rgba(59,130,246,0.4)",
    glow: "rgba(59,130,246,0.14)",
    edge: "#3b82f6",
  },
  {
    key: "purple",
    value: "purple",
    fill: "#8b5cf6",
    border: "rgba(139,92,246,0.42)",
    glow: "rgba(139,92,246,0.16)",
    edge: "#8b5cf6",
  },
  {
    key: "magenta",
    value: "magenta",
    fill: "#d946ef",
    border: "rgba(217,70,239,0.42)",
    glow: "rgba(217,70,239,0.16)",
    edge: "#d946ef",
  },
];

export const SCENE_LABEL_MAP = SCENE_LABEL_OPTIONS.reduce((map, option) => {
  map[option.key] = option;
  if (option.value) {
    map[option.value] = option;
  }
  return map;
}, {});

export const getSceneLabelStyle = (label) =>
  SCENE_LABEL_MAP[label || "none"] || SCENE_LABEL_MAP.none;

export const SCENE_LABEL_COLOR_MAP = SCENE_LABEL_OPTIONS.reduce(
  (map, option) => {
    if (option.value) {
      map[option.value] = option.fill;
    }
    return map;
  },
  {},
);

export default {
  SCENE_LABEL_OPTIONS,
  SCENE_LABEL_MAP,
  SCENE_LABEL_COLOR_MAP,
  getSceneLabelStyle,
};
