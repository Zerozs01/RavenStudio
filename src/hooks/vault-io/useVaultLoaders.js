import { useCallback } from "react";
import { listItems } from "../../utils/storageAdapter";
import { buildAtlasCategoryMap } from "../../utils/atlas";

// Track loaded categories globally in memory to avoid redundant IPC loads on tab switch
const loadedCategories = new Set();

export const useVaultLoaders = ({
  setDbDocuments,
  setDbTags,
  setDbLibrary,
  setDbIdeas,
  setDbResearch,
  setDbAtlas,
  setDbCanvases,
  setDbCharacters,
  setDbPlaces,
}) => {
  const loadVaultCritical = useCallback(async () => {
    const [docs, chars, tags] = await Promise.all([
      listItems("documents"),
      listItems("characters"),
      listItems("tags"),
    ]);

    setDbDocuments(docs);
    setDbCharacters(chars);
    setDbTags(tags || []);

    loadedCategories.add("documents");
    loadedCategories.add("characters");
    loadedCategories.add("tags");

    return { docs, chars, tags };
  }, [setDbDocuments, setDbCharacters, setDbTags]);

  const loadCategory = useCallback(async (category) => {
    // Skip loading if already loaded in this app session
    if (loadedCategories.has(category)) return;
    loadedCategories.add(category);

    try {
      if (category === "places") {
        const places = await listItems("places");
        setDbPlaces(places || []);
      } else if (category === "canvases") {
        const canvases = await listItems("canvases");
        setDbCanvases(canvases || []);
      } else if (category === "research") {
        const research = await listItems("research");
        setDbResearch(research || []);
      } else if (category === "archive" || category === "library") {
        const library = await listItems("archive");
        setDbLibrary(library || []);
      } else if (category === "ideas") {
        const ideas = await listItems("ideas");
        setDbIdeas(ideas || []);
      } else if (category === "atlas") {
        const atlasItems = await listItems("atlas");
        setDbAtlas(buildAtlasCategoryMap(atlasItems || []));
      } else if (category === "characters") {
        const chars = await listItems("characters");
        setDbCharacters(chars || []);
      } else if (category === "documents") {
        const docs = await listItems("documents");
        setDbDocuments(docs || []);
      } else if (category === "tags") {
        const tags = await listItems("tags");
        setDbTags(tags || []);
      }
    } catch (err) {
      console.warn(`Lazy-load for category "${category}" failed:`, err);
    }
  }, [
    setDbPlaces,
    setDbCanvases,
    setDbResearch,
    setDbLibrary,
    setDbIdeas,
    setDbAtlas,
    setDbCharacters,
    setDbDocuments,
    setDbTags,
  ]);

  const loadVaultSecondary = useCallback(async () => {
    await Promise.all([
      loadCategory("archive"),
      loadCategory("atlas"),
      loadCategory("ideas"),
      loadCategory("places"),
      loadCategory("research"),
      loadCategory("canvases"),
    ]);
  }, [loadCategory]);

  const loadVault = useCallback(async () => {
    // Clear the tracking set to force a full reload from storage
    loadedCategories.clear();
    await loadVaultCritical();
    await loadVaultSecondary();
  }, [loadVaultCritical, loadVaultSecondary]);

  const loadVaultFast = useCallback(() => {
    loadVaultCritical().catch((err) => {
      console.warn("Critical vault data load failed:", err);
    });
  }, [loadVaultCritical]);

  return {
    loadVaultCritical,
    loadVaultSecondary,
    loadVault,
    loadCategory,
    loadVaultFast,
  };
};

export default useVaultLoaders;
