import { normalizeSceneSymbolBeats } from "./sceneMetadata";

const slugifySymbolId = (value = "") => {
  const slug = String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  return slug || "symbol";
};

const buildUniqueSymbolId = (label, usedIds) => {
  const base = `symbol_${slugifySymbolId(label)}`;
  if (!usedIds.has(base)) {
    usedIds.add(base);
    return base;
  }

  let suffix = 2;
  while (usedIds.has(`${base}_${suffix}`)) suffix += 1;
  const nextId = `${base}_${suffix}`;
  usedIds.add(nextId);
  return nextId;
};

export const normalizeSymbolRegistry = (registry = []) =>
  (Array.isArray(registry) ? registry : []).reduce((list, entry) => {
    const id = String(entry?.id || "").trim();
    const label = String(entry?.label || "").trim();
    if (!id || !label) return list;

    list.push({
      id,
      label,
      aliases: Array.isArray(entry?.aliases)
        ? [...new Set(entry.aliases.map((alias) => String(alias || "").trim()).filter(Boolean))]
        : [],
      appearanceCount: Math.max(0, Number.parseInt(entry?.appearanceCount, 10) || 0),
    });
    return list;
  }, []);

export const syncDocumentSymbolRegistry = (manuscript = [], existingRegistry = []) => {
  const normalizedRegistry = normalizeSymbolRegistry(existingRegistry);
  const registryById = new Map(normalizedRegistry.map((entry) => [entry.id, entry]));
  const registryByLabel = new Map(
    normalizedRegistry.map((entry) => [entry.label.toLowerCase(), entry]),
  );
  const usedIds = new Set(normalizedRegistry.map((entry) => entry.id));
  const nextRegistryById = new Map();

  const nextManuscript = (Array.isArray(manuscript) ? manuscript : []).map((chapter, chapterIdx) => {
    const scenes = Array.isArray(chapter?.scenes) ? chapter.scenes : [];
    const nextScenes = scenes.map((scene, sceneIdx) => {
      const normalizedBeats = normalizeSceneSymbolBeats(scene?.symbolBeats, scene?.symbols);

      const nextSymbolBeats = normalizedBeats.map((beat, beatIdx) => {
        const label = String(beat.label || "").trim();
        const explicitSymbolId = String(beat.symbolId || "").trim();
        const matchedRegistryEntry =
          (explicitSymbolId && registryById.get(explicitSymbolId)) ||
          registryByLabel.get(label.toLowerCase()) ||
          nextRegistryById.get(explicitSymbolId) ||
          [...nextRegistryById.values()].find(
            (entry) => entry.label.toLowerCase() === label.toLowerCase(),
          ) ||
          null;

        const symbolId =
          matchedRegistryEntry?.id ||
          explicitSymbolId ||
          buildUniqueSymbolId(label, usedIds);

        const previousAliases = matchedRegistryEntry?.aliases || [];
        const previousLabel = matchedRegistryEntry?.label;
        const aliases = [
          ...previousAliases,
          previousLabel && previousLabel !== label ? previousLabel : null,
        ].filter(Boolean);

        const currentRegistryEntry = nextRegistryById.get(symbolId);
        nextRegistryById.set(symbolId, {
          id: symbolId,
          label,
          aliases: [...new Set([...(currentRegistryEntry?.aliases || []), ...aliases])],
          appearanceCount: (currentRegistryEntry?.appearanceCount || 0) + 1,
        });

        return {
          ...beat,
          id: String(beat.id || "").trim() || `${symbolId}__${chapterIdx}_${sceneIdx}_${beatIdx}`,
          symbolId,
        };
      });

      return {
        ...scene,
        symbols: nextSymbolBeats.map((beat) => beat.label),
        symbolBeats: nextSymbolBeats,
      };
    });

    return {
      ...chapter,
      scenes: nextScenes,
    };
  });

  return {
    manuscript: nextManuscript,
    symbolRegistry: [...nextRegistryById.values()],
  };
};
