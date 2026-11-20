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
import { useVaultLoaders } from "./vault-io/useVaultLoaders";
import { useVaultDocumentOps } from "./vault-io/useVaultDocumentOps";
import { useVaultTrashOps } from "./vault-io/useVaultTrashOps";
import { useVaultGlobalDeleteCleanup } from "./vault-io/useVaultGlobalDeleteCleanup";
import { deleteItem, getItem, getStorageBackend, saveItem } from "../utils/storageAdapter";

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
  const setSidebarOpen = useUIStore((state) => state.setSidebarOpen);
  const closeModals = useUIStore((state) => state.closeModals);

  const {
    loadVaultCritical,
    loadVaultSecondary,
    loadVault,
    loadCategory,
    loadVaultFast,
  } = useVaultLoaders({
    setDbDocuments,
    setDbTags,
    setDbLibrary,
    setDbIdeas,
    setDbResearch,
    setDbAtlas,
    setDbCanvases,
    setDbCharacters,
    setDbPlaces,
  });

  const saveToVault = useCallback(
    async (category, data) => {
      try {
        const id = data.id || `raven_${Date.now()}`;
        await saveItem(category, id, { ...data, id });
        await loadCategory(category);
        if (category === "documents") {
          await loadCategory("tags");
        }
      } catch (error) {
        console.error(`Error in saveToVault for category "${category}":`, error);
      } finally {
        if (typeof closeModals === "function") closeModals();
      }
    },
    [closeModals, loadCategory]
  );

  const saveVaultItem = useCallback(
    async (category, id, data) => {
      await saveItem(category, id, data);
    },
    []
  );

  const deleteVaultItem = useCallback(
    async (category, id) => {
      await deleteItem(category, id);
    },
    []
  );

  const deleteCharacterTimelineEntries = useCallback(
    async (characterIds = []) => {
      const ids = [...new Set((characterIds || []).filter(Boolean))];
      for (const characterId of ids) {
        await ipcRenderer.invoke("db:relTimeline:deleteByChar", { characterId });
      }
    },
    [ipcRenderer]
  );

  const getFullVaultItem = useCallback(
    async (category, id) => {
      const backend = await getStorageBackend();
      if (backend === "sqlite") {
        return getItem(category, id);
      }
      return ipcRenderer.invoke("vault:getFullItem", { category, id });
    },
    [ipcRenderer]
  );

  const exportVaultData = useCallback(
    async (filename, content) => {
      return await ipcRenderer.invoke("vault:export", { filename, content });
    },
    [ipcRenderer]
  );

  const { openDocument, updateDocumentById } = useVaultDocumentOps({
    currentDoc,
    flushPendingSave,
    setCurrentDoc,
    setContentSilent,
    setHasUnsavedChanges,
    setLastSavedContent,
    setSelectedScene,
    setSelectedChapter,
    setSidebarOpen,
    setActiveTab,
    getFullVaultItem,
    saveVaultItem,
    loadVault,
    setDbDocuments,
  });

  const {
    getAllProjectsTrash,
    restoreFromMainTrash,
    restoreAllFromProject,
    deleteFromMainTrash,
    deleteAllFromProject,
  } = useVaultTrashOps({
    currentDoc,
    setCurrentDoc,
    getFullVaultItem,
    saveVaultItem,
    loadVault,
  });

  const { runOrphanTagCleanup, deleteGlobalItemWithCleanup } =
    useVaultGlobalDeleteCleanup({
      loadVault,
      deleteVaultItem,
      getFullVaultItem,
      saveVaultItem,
      setDbTags,
      setDbPlaces,
      setDbCharacters,
      setDbDocuments,
      deleteCharacterTimelineEntries,
    });

  return {
    loadVaultCritical,
    loadVaultSecondary,
    loadVault,
    loadCategory,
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
