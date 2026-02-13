/**
 * useVaultIO
 *
 * Centralizes Vault I/O operations used by App.jsx.
 */

import { useCallback } from "react";
import {
  useBinderStore,
  useCharacterStore,
  useDocumentStore,
  usePlaceStore,
  useUIStore,
  useVaultStore,
} from "../stores";

export const useVaultIO = ({
  ipcRenderer,
  flushPendingSave,
  setLastSavedContent,
}) => {
  const setDbDocuments = useVaultStore((state) => state.setDbDocuments);
  const setDbTags = useVaultStore((state) => state.setDbTags);
  const setDbLibrary = useVaultStore((state) => state.setDbLibrary);
  const setDbIdeas = useVaultStore((state) => state.setDbIdeas);
  const setDbResearch = useVaultStore((state) => state.setDbResearch);
  const setDbAtlas = useVaultStore((state) => state.setDbAtlas);
  const setDbCanvases = useVaultStore((state) => state.setDbCanvases);
  const setDbCharacters = useCharacterStore((state) => state.setDbCharacters);
  const setDbPlaces = usePlaceStore((state) => state.setDbPlaces);

  const currentDoc = useDocumentStore((state) => state.currentDoc);
  const setCurrentDoc = useDocumentStore((state) => state.setCurrentDoc);
  const setContentSilent = useDocumentStore((state) => state.setContentSilent);
  const setHasUnsavedChanges = useDocumentStore((state) => state.setHasUnsavedChanges);

  const setSelectedScene = useBinderStore((state) => state.setSelectedScene);
  const setSelectedChapter = useBinderStore((state) => state.setSelectedChapter);
  const setActiveTab = useUIStore((state) => state.setActiveTab);
  const closeModals = useUIStore((state) => state.closeModals);

  const restoreTrashItemToManuscript = (manuscript, trashItem) => {
    if (!trashItem) return manuscript;

    if (trashItem.type === "chapter") {
      const insertIdx =
        trashItem.originalIndex !== undefined &&
        trashItem.originalIndex <= manuscript.length
          ? trashItem.originalIndex
          : manuscript.length;
      manuscript.splice(insertIdx, 0, trashItem.data);
      return manuscript;
    }

    if (trashItem.type === "scene") {
      let chapterIdx = manuscript.findIndex(
        (chapter) => chapter.title === trashItem.originalChapterTitle
      );
      if (chapterIdx === -1 && manuscript.length > 0) chapterIdx = 0;

      if (chapterIdx !== -1) {
        if (!manuscript[chapterIdx].scenes) manuscript[chapterIdx].scenes = [];
        manuscript[chapterIdx].scenes.push(trashItem.data);
      } else {
        manuscript.push({
          id: crypto.randomUUID(),
          title: "Restored Items",
          scenes: [trashItem.data],
        });
      }
    }

    return manuscript;
  };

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

  const saveVaultItem = useCallback(
    async (category, id, data) => {
      await ipcRenderer.invoke("vault:save", { category, id, data });
    },
    [ipcRenderer]
  );

  const deleteVaultItem = useCallback(
    async (category, id) => {
      await ipcRenderer.invoke("vault:delete", { category, id });
    },
    [ipcRenderer]
  );

  const getFullVaultItem = useCallback(
    async (category, id) => {
      return ipcRenderer.invoke("vault:getFullItem", { category, id });
    },
    [ipcRenderer]
  );

  const exportVaultData = useCallback(
    async (filename, content) => {
      await ipcRenderer.invoke("vault:export", { filename, content });
    },
    [ipcRenderer]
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

  const getAllProjectsTrash = useCallback((docs = []) => {
    const result = [];
    for (const doc of docs) {
      if (!doc?.id) continue;
      if (!Array.isArray(doc.trash) || doc.trash.length === 0) continue;
      if (doc.isTrashed || doc.isTrashed === "true") continue;
      result.push({
        projectId: doc.id,
        projectTitle: doc.title,
        projectIcon: doc.icon || "📄",
        trashItems: doc.trash,
      });
    }
    return result;
  }, []);

  const restoreFromMainTrash = useCallback(
    async (projectId, trashItemId) => {
      const fullProject = await getFullVaultItem("documents", projectId);
      if (!fullProject) return null;

      const manuscript = Array.isArray(fullProject.manuscript)
        ? [...fullProject.manuscript]
        : [];
      const projectTrash = Array.isArray(fullProject.trash)
        ? [...fullProject.trash]
        : [];
      const trashIdx = projectTrash.findIndex((item) => item.id === trashItemId);
      if (trashIdx === -1) return null;

      const [trashItem] = projectTrash.splice(trashIdx, 1);
      restoreTrashItemToManuscript(manuscript, trashItem);

      const updatedDoc = {
        ...fullProject,
        manuscript,
        trash: projectTrash,
        updatedAt: new Date().toISOString(),
      };

      await saveVaultItem("documents", projectId, updatedDoc);
      if (currentDoc?.id === projectId) {
        setCurrentDoc(updatedDoc);
      }
      await loadVault();
      return updatedDoc;
    },
    [currentDoc?.id, getFullVaultItem, loadVault, saveVaultItem, setCurrentDoc]
  );

  const restoreAllFromProject = useCallback(
    async (projectId) => {
      const fullProject = await getFullVaultItem("documents", projectId);
      if (!fullProject) return null;

      const manuscript = Array.isArray(fullProject.manuscript)
        ? [...fullProject.manuscript]
        : [];
      const projectTrash = Array.isArray(fullProject.trash)
        ? [...fullProject.trash]
        : [];
      if (projectTrash.length === 0) return null;

      for (const trashItem of projectTrash) {
        restoreTrashItemToManuscript(manuscript, trashItem);
      }

      const updatedDoc = {
        ...fullProject,
        manuscript,
        trash: [],
        updatedAt: new Date().toISOString(),
      };

      await saveVaultItem("documents", projectId, updatedDoc);
      if (currentDoc?.id === projectId) {
        setCurrentDoc(updatedDoc);
      }
      await loadVault();
      return updatedDoc;
    },
    [currentDoc?.id, getFullVaultItem, loadVault, saveVaultItem, setCurrentDoc]
  );

  const deleteFromMainTrash = useCallback(
    async (projectId, trashItemId) => {
      const fullProject = await getFullVaultItem("documents", projectId);
      if (!fullProject) return null;

      const projectTrash = Array.isArray(fullProject.trash)
        ? [...fullProject.trash]
        : [];
      const filteredTrash = projectTrash.filter((item) => item.id !== trashItemId);
      if (filteredTrash.length === projectTrash.length) return null;

      const updatedDoc = {
        ...fullProject,
        trash: filteredTrash,
        updatedAt: new Date().toISOString(),
      };

      await saveVaultItem("documents", projectId, updatedDoc);
      if (currentDoc?.id === projectId) {
        setCurrentDoc(updatedDoc);
      }
      await loadVault();
      return updatedDoc;
    },
    [currentDoc?.id, getFullVaultItem, loadVault, saveVaultItem, setCurrentDoc]
  );

  const deleteAllFromProject = useCallback(
    async (projectId) => {
      const fullProject = await getFullVaultItem("documents", projectId);
      if (!fullProject) return null;

      const projectTrash = Array.isArray(fullProject.trash)
        ? fullProject.trash
        : [];
      if (projectTrash.length === 0) return null;

      const updatedDoc = {
        ...fullProject,
        trash: [],
        updatedAt: new Date().toISOString(),
      };

      await saveVaultItem("documents", projectId, updatedDoc);
      if (currentDoc?.id === projectId) {
        setCurrentDoc(updatedDoc);
      }
      await loadVault();
      return updatedDoc;
    },
    [currentDoc?.id, getFullVaultItem, loadVault, saveVaultItem, setCurrentDoc]
  );

  const updateDocumentById = useCallback(
    async (
      docId,
      patchOrUpdater,
      { refreshVault = false, syncCurrentDoc = true } = {}
    ) => {
      if (!docId) return null;

      const fullDoc = await getFullVaultItem("documents", docId);
      if (!fullDoc) return null;

      const now = new Date().toISOString();
      const nextDoc =
        typeof patchOrUpdater === "function"
          ? patchOrUpdater(fullDoc)
          : { ...fullDoc, ...(patchOrUpdater || {}) };

      if (!nextDoc) return null;

      const normalized = {
        ...nextDoc,
        id: nextDoc.id || docId,
        updatedAt: nextDoc.updatedAt || now,
      };

      await saveVaultItem("documents", docId, normalized);

      setDbDocuments((prev) =>
        prev.map((doc) =>
          doc.id === docId
            ? {
                ...doc,
                ...normalized,
              }
            : doc
        )
      );

      if (syncCurrentDoc && currentDoc?.id === docId) {
        setCurrentDoc(normalized);
      }

      if (refreshVault) {
        await loadVault();
      }

      return normalized;
    },
    [currentDoc?.id, getFullVaultItem, loadVault, saveVaultItem, setCurrentDoc, setDbDocuments]
  );

  const deleteGlobalItemWithCleanup = useCallback(
    async ({ target, documents = [], tags = [], notifyVaultChange } = {}) => {
      if (!target) return false;

      const now = new Date().toISOString();
      const isTag = target._type === "tag";
      const isCanvas = target.type === "canvas";

      try {
        if (isTag) {
          const rootTagId = target.id;
          const tagsToDelete = new Set([rootTagId]);
          const queue = [rootTagId];

          // Collect descendants recursively to prevent orphan sub-tags.
          while (queue.length > 0) {
            const parentId = queue.shift();
            const childIds = (tags || [])
              .filter((tag) => tag.parentId === parentId)
              .map((tag) => tag.id);
            for (const childId of childIds) {
              if (!tagsToDelete.has(childId)) {
                tagsToDelete.add(childId);
                queue.push(childId);
              }
            }
          }

          const deletedTagIds = Array.from(tagsToDelete);
          for (const tagId of deletedTagIds) {
            await deleteVaultItem("tags", tagId);
          }

          // Remove deleted tags from all documents safely (read full doc before write).
          for (const docMeta of documents || []) {
            const docTags = Array.isArray(docMeta?.tags) ? docMeta.tags : [];
            if (!docTags.some((tagId) => tagsToDelete.has(tagId))) continue;

            const fullDoc = await getFullVaultItem("documents", docMeta.id);
            if (!fullDoc) continue;

            const updatedDoc = {
              ...fullDoc,
              tags: (fullDoc.tags || []).filter((tagId) => !tagsToDelete.has(tagId)),
              updatedAt: now,
            };
            await saveVaultItem("documents", docMeta.id, updatedDoc);
          }

          setDbTags((prev) => prev.filter((tag) => !tagsToDelete.has(tag.id)));
        } else if (isCanvas) {
          const trashedCanvas = {
            ...target,
            isTrashed: true,
            trashedAt: now,
            updatedAt: now,
          };
          await saveVaultItem("canvases", target.id, trashedCanvas);
        } else if (target._type === "place") {
          const trashedPlace = {
            ...target,
            isTrashed: true,
            trashedAt: now,
            updatedAt: now,
          };
          await saveVaultItem("places", target.id, trashedPlace);
          setDbPlaces((prev) =>
            prev.map((place) => (place.id === target.id ? trashedPlace : place))
          );
        } else if (target._type === "character") {
          const trashedCharacter = {
            ...target,
            isTrashed: true,
            trashedAt: now,
            updatedAt: now,
          };
          await saveVaultItem("characters", target.id, trashedCharacter);
          setDbCharacters((prev) =>
            prev.map((char) => (char.id === target.id ? trashedCharacter : char))
          );
        } else {
          // Document soft-delete: load full doc first to avoid overwriting with metadata-only payload.
          const fullDoc = await getFullVaultItem("documents", target.id);
          const sourceDoc =
            fullDoc ||
            (documents || []).find((doc) => doc.id === target.id) ||
            target;
          if (!sourceDoc?.id) return false;

          const trashedDoc = {
            ...sourceDoc,
            isTrashed: true,
            trashedAt: now,
            originalParentId:
              sourceDoc.originalParentId !== undefined
                ? sourceDoc.originalParentId
                : sourceDoc.parentId ?? null,
            updatedAt: now,
          };

          await saveVaultItem("documents", sourceDoc.id, trashedDoc);
          setDbDocuments((prev) =>
            prev.map((doc) => (doc.id === sourceDoc.id ? { ...doc, ...trashedDoc } : doc))
          );
        }

        await loadVault();
        if (typeof notifyVaultChange === "function") {
          notifyVaultChange();
        }
        return true;
      } catch (err) {
        console.error("Delete failed:", err);
        return false;
      }
    },
    [
      deleteVaultItem,
      getFullVaultItem,
      loadVault,
      saveVaultItem,
      setDbCharacters,
      setDbDocuments,
      setDbPlaces,
      setDbTags,
    ]
  );

  return {
    loadVaultCritical,
    loadVaultSecondary,
    loadVault,
    loadVaultFast,
    saveToVault,
    saveVaultItem,
    deleteVaultItem,
    getFullVaultItem,
    exportVaultData,
    openDocument,
    runOrphanTagCleanup,
    getAllProjectsTrash,
    restoreFromMainTrash,
    restoreAllFromProject,
    deleteFromMainTrash,
    deleteAllFromProject,
    updateDocumentById,
    deleteGlobalItemWithCleanup,
  };
};

export default useVaultIO;
