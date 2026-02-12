/**
 * useVaultIO
 *
 * Centralizes Vault I/O operations used by App.jsx.
 */

import { useCallback } from "react";

export const useVaultIO = ({
  ipcRenderer,
  // Vault lists
  setDbDocuments,
  setDbCharacters,
  setDbTags,
  setDbLibrary,
  setDbIdeas,
  setDbPlaces,
  setDbResearch,
  setDbAtlas,
  setDbCanvases,
  // Document/session state
  currentDoc,
  setCurrentDoc,
  flushPendingSave,
  setContentSilent,
  setHasUnsavedChanges,
  setLastSavedContent,
  setSelectedScene,
  setSelectedChapter,
  setActiveTab,
  closeModals,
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
        ipcRenderer.invoke("vault:list", { category: "places" }),
        ipcRenderer.invoke("vault:list", { category: "research" }),
        ipcRenderer.invoke("vault:list", { category: "canvases" }),
      ]);

    const processedAtlas = { standing: [], sitting: [], laying_down: [] };
    (atlasItems || []).forEach((item) => {
      if (processedAtlas[item.category]) processedAtlas[item.category].push(item);
    });

    setDbLibrary(library);
    setDbIdeas(ideas || []);
    setDbPlaces(places || []);
    setDbResearch(research || []);
    setDbAtlas(processedAtlas);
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

  const saveToVault = useCallback(
    async (category, data) => {
      const id = data.id || `raven_${Date.now()}`;
      await ipcRenderer.invoke("vault:save", { category, id, data: { ...data, id } });
      await loadVault();
      if (typeof closeModals === "function") closeModals();
    },
    [closeModals, ipcRenderer, loadVault]
  );

  const openDocument = useCallback(
    async (doc) => {
      if (!doc) return;

      if (currentDoc && currentDoc.id !== doc.id && typeof flushPendingSave === "function") {
        await flushPendingSave();
      }

      const fullDoc = await ipcRenderer.invoke("vault:getFullItem", {
        category: "documents",
        id: doc.id,
      });

      if (fullDoc) {
        setCurrentDoc(fullDoc);
        const hasManuscript = Array.isArray(fullDoc.manuscript) && fullDoc.manuscript.length > 0;
        if (hasManuscript) {
          setContentSilent("");
          setHasUnsavedChanges(false);
          setLastSavedContent("");
        } else {
          const restoredContent = fullDoc.content || "";
          setContentSilent(restoredContent);
          setHasUnsavedChanges(false);
          setLastSavedContent(restoredContent);
        }
        setSelectedScene(null);
        setSelectedChapter(null);
        setActiveTab("writing");
        return fullDoc;
      }

      setCurrentDoc(doc);
      const restoredContent = doc.content || "";
      setContentSilent(restoredContent);
      setHasUnsavedChanges(false);
      setLastSavedContent(restoredContent);
      setSelectedScene(null);
      setSelectedChapter(null);
      setActiveTab("writing");
      return doc;
    },
    [
      currentDoc,
      flushPendingSave,
      ipcRenderer,
      setCurrentDoc,
      setContentSilent,
      setHasUnsavedChanges,
      setLastSavedContent,
      setSelectedScene,
      setSelectedChapter,
      setActiveTab,
    ]
  );

  const runOrphanTagCleanup = useCallback(async () => {
    const docs = await ipcRenderer.invoke("vault:list", { category: "documents" });
    const ideas = await ipcRenderer.invoke("vault:list", { category: "ideas" });
    let tags = await ipcRenderer.invoke("vault:list", { category: "tags" });

    let cleanedCount = 0;

    let hasOrphanSubTags = true;
    while (hasOrphanSubTags) {
      hasOrphanSubTags = false;
      const validTagIds = (tags || []).map((t) => t.id);

      for (const tag of tags || []) {
        if (tag.parentId && !validTagIds.includes(tag.parentId)) {
          await ipcRenderer.invoke("vault:delete", { category: "tags", id: tag.id });
          tags = tags.filter((t) => t.id !== tag.id);
          cleanedCount += 1;
          hasOrphanSubTags = true;
          break;
        }
      }
    }

    const validTagIds = (tags || []).map((t) => t.id);
    for (const doc of docs || []) {
      if (doc.tags && doc.tags.length > 0) {
        const filteredTags = doc.tags.filter((tagId) => validTagIds.includes(tagId));
        if (filteredTags.length !== doc.tags.length) {
          const fullDoc = await ipcRenderer.invoke("vault:getFullItem", {
            category: "documents",
            id: doc.id,
          });
          if (fullDoc) {
            const cleanedDoc = { ...fullDoc, tags: filteredTags };
            await ipcRenderer.invoke("vault:save", {
              category: "documents",
              id: doc.id,
              data: cleanedDoc,
            });
            cleanedCount += 1;
          }
        }
      }
    }

    for (const idea of ideas || []) {
      if (idea.tags && idea.tags.length > 0) {
        const filteredTags = idea.tags.filter((tagId) => validTagIds.includes(tagId));
        if (filteredTags.length !== idea.tags.length) {
          const fullIdea = await ipcRenderer.invoke("vault:getFullItem", {
            category: "ideas",
            id: idea.id,
          });
          if (fullIdea) {
            const cleanedIdea = { ...fullIdea, tags: filteredTags };
            await ipcRenderer.invoke("vault:save", {
              category: "ideas",
              id: idea.id,
              data: cleanedIdea,
            });
            cleanedCount += 1;
          }
        }
      }
    }

    await loadVault();
    return cleanedCount;
  }, [ipcRenderer, loadVault]);

  return {
    loadVaultCritical,
    loadVaultSecondary,
    loadVault,
    loadVaultFast,
    saveToVault,
    openDocument,
    runOrphanTagCleanup,
  };
};

export default useVaultIO;
