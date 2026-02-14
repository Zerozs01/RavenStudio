import { useCallback } from "react";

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
  ipcRenderer,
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
      ipcRenderer.invoke("vault:list", { category: "documents" }),
      ipcRenderer.invoke("vault:list", { category: "characters" }),
      ipcRenderer.invoke("vault:list", { category: "tags" }),
    ]);

    setDbDocuments(docs);
    setDbCharacters(chars);
    setDbTags(tags || []);

    return { docs, chars, tags };
  }, [ipcRenderer, setDbDocuments, setDbCharacters, setDbTags]);

  const loadVaultSecondary = useCallback(async () => {
    const [library, atlasItems, ideas, places, research, canvases] =
      await Promise.all([
        ipcRenderer.invoke("vault:list", { category: "archive" }),
        ipcRenderer.invoke("vault:list", { category: "atlas" }),
        ipcRenderer.invoke("vault:list", { category: "ideas" }),
        ipcRenderer.invoke("vault:list", { category: "places", force: true }),
        ipcRenderer.invoke("vault:list", { category: "research" }),
        ipcRenderer.invoke("vault:list", { category: "canvases" }),
      ]);

    setDbLibrary(library);
    setDbIdeas(ideas || []);
    setDbPlaces(places || []);
    setDbResearch(research || []);
    setDbAtlas(processAtlasItems(atlasItems || []));
    setDbCanvases(canvases || []);
  }, [
    ipcRenderer,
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
