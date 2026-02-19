export const DEFAULT_ATLAS_CATEGORIES = ["standing", "sitting", "laying_down"];

export const normalizeAtlasCategory = (rawCategory) => {
  if (typeof rawCategory !== "string") return "";

  const normalized = rawCategory.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (!normalized) return "";

  if (normalized === "laying" || normalized === "lying" || normalized === "lay_down") {
    return "laying_down";
  }
  if (normalized === "layingdown" || normalized === "lyingdown") {
    return "laying_down";
  }

  return normalized;
};

export const buildAtlasCategoryMap = (atlasItems = []) => {
  const map = Object.fromEntries(DEFAULT_ATLAS_CATEGORIES.map((key) => [key, []]));

  for (const item of atlasItems || []) {
    if (!item) continue;

    const rawCategory = item.category ?? item.type;
    const categoryKey = normalizeAtlasCategory(rawCategory) || "uncategorized";
    if (!Array.isArray(map[categoryKey])) {
      map[categoryKey] = [];
    }

    map[categoryKey].push({
      ...item,
      category: categoryKey,
    });
  }

  return map;
};

export default {
  DEFAULT_ATLAS_CATEGORIES,
  normalizeAtlasCategory,
  buildAtlasCategoryMap,
};
