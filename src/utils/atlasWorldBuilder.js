export const WORLD_TEMPLATE_KIND = "world_template";
export const WORLD_TEMPLATE_CATEGORY = "world_builder";

export const WORLD_BUILDER_LAYER_DEFINITIONS = [
  { key: "physical", label: "Physical", accent: "#f59e0b" },
  { key: "resource", label: "Resource", accent: "#22d3ee" },
  { key: "social", label: "Social", accent: "#3b82f6" },
  { key: "culture", label: "Culture", accent: "#8b5cf6" },
  { key: "tech", label: "Tech", accent: "#a855f7" },
  { key: "emotional", label: "Emotional", accent: "#ec4899" },
];

const toCleanText = (value) => String(value || "").trim();

export const normalizeWorldBuilder = (value) => {
  const source = value && typeof value === "object" ? value : {};

  return {
    physical: toCleanText(source.physical),
    resource: toCleanText(source.resource),
    social: toCleanText(source.social),
    culture: toCleanText(source.culture),
    tech: toCleanText(source.tech),
    emotional: toCleanText(source.emotional),
    trap: toCleanText(source.trap),
    dilemma: toCleanText(source.dilemma),
    constraintLoop: toCleanText(source.constraintLoop),
  };
};

export const isWorldTemplate = (item) =>
  Boolean(
    item &&
      (item.kind === WORLD_TEMPLATE_KIND ||
        item.category === WORLD_TEMPLATE_CATEGORY ||
        item.type === WORLD_TEMPLATE_CATEGORY),
  );

export const getFilledWorldBuilderLayerCount = (worldBuilder) => {
  const normalized = normalizeWorldBuilder(worldBuilder);
  return WORLD_BUILDER_LAYER_DEFINITIONS.reduce(
    (count, layer) => count + (normalized[layer.key] ? 1 : 0),
    0,
  );
};

export const hasWorldBuilderContent = (worldBuilder) => {
  const normalized = normalizeWorldBuilder(worldBuilder);
  return Boolean(
    getFilledWorldBuilderLayerCount(normalized) ||
      normalized.trap ||
      normalized.dilemma ||
      normalized.constraintLoop,
  );
};

export default {
  WORLD_TEMPLATE_KIND,
  WORLD_TEMPLATE_CATEGORY,
  WORLD_BUILDER_LAYER_DEFINITIONS,
  normalizeWorldBuilder,
  isWorldTemplate,
  getFilledWorldBuilderLayerCount,
  hasWorldBuilderContent,
};
