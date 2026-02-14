import { useCallback } from "react";
import { listItems } from "../../utils/storageAdapter";

const processAtlasItems = (atlasItems = []) => {
  const processedAtlas = { standing: [], sitting: [], laying_down: [] };
  atlasItems.forEach((item) => {
    if (processedAtlas[item.category]) {
      processedAtlas[item.category].push(item);
    }
  });
  return processedAtlas;
};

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

    return { docs, chars, tags };
  }, [setDbDocuments, setDbCharacters, setDbTags]);

  const loadVaultSecondary = useCallback(async () => {
    const [library, atlasItems, ideas, places, research, canvases] =
      await Promise.all([
        listItems("archive"),
        listItems("atlas"),
        listItems("ideas"),
        listItems("places", { force: true }),
        listItems("research"),
        listItems("canvases"),
      ]);

    setDbLibrary(library);
    setDbIdeas(ideas || []);
    setDbPlaces(places || []);
    setDbResearch(research || []);
    setDbAtlas(processAtlasItems(atlasItems || []));
    setDbCanvases(canvases || []);
  }, [
    setDbLibrary,
    setDbIdeas,
    setDbPlaces,
    setDbResearch,
    setDbAtlas,
    setDbCanvases,
  ]);

  const loadVault = useCallback(async () => {
    await loadVaultCritical();
    await loadVaultSecondary();
  }, [loadVaultCritical, loadVaultSecondary]);

  const loadVaultFast = useCallback(() => {
    loadVaultCritical().then(() => {
      loadVaultSecondary().catch((err) => {
        console.warn("Secondary vault data load failed:", err);
      });
    });
  }, [loadVaultCritical, loadVaultSecondary]);

  return {
    loadVaultCritical,
    loadVaultSecondary,
    loadVault,
    loadVaultFast,
  };
};

export default useVaultLoaders;
