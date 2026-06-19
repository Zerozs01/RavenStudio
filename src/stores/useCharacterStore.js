/**
 * Character Store - จัดการ Character State ทั้งหมด
 *
 * ใช้สำหรับ:
 * - Global characters (dbCharacters)
 * - Project characters (currentDoc.characters)
 * - Character CRUD operations
 * - Import/Export between Global and Project
 *
 * @format
 */

import { create } from "zustand";
import { useDocumentStore } from "./useDocumentStore";
import { requireIpcRenderer } from "../utils/electronBridge";
import { getItem, listItems, saveItem, bulkSave } from "../utils/storageAdapter";
import {
  persistCurrentDocMutation,
  persistCurrentDocPatch,
} from "../utils/currentDocMutations";
import {
  removeCharacterFromProjectDoc,
  removeImportedCharacterFromProjectDoc,
} from "../utils/projectEntityCleanup";

const getDocumentBindings = () => {
  const { currentDoc, setCurrentDoc } = useDocumentStore.getState();
  return { currentDoc, setCurrentDoc };
};

const deleteCharacterTimelineEntries = async (characterIds = []) => {
  const ids = [...new Set((characterIds || []).filter(Boolean))];
  if (ids.length === 0) return;

  try {
    const ipcRenderer = requireIpcRenderer();
    for (const characterId of ids) {
      await ipcRenderer.invoke("db:relTimeline:deleteByChar", { characterId });
    }
  } catch (error) {
    console.warn("Failed to cleanup relationship timeline entries:", error);
  }
};

const isCharacterActive = (char) => {
  if (!char) return false;
  if (char.isTrashed === true || char.isTrashed === "true") return false;
  if (char.isDeleted === true || char.isDeleted === "true") return false;
  if (char.trashedAt || char.deletedAt) return false;
  return true;
};

export const useCharacterStore = create((set, get) => ({
  // === GLOBAL CHARACTERS ===
  dbCharacters: [],
  isLoading: false,

  // === UI STATE ===
  editingProjectChar: null, // Character being edited in modal
  deleteCharConfirm: null, // { char, inputValue } for delete confirmation
  deleteGlobalCharConfirm: null, // { char, inputValue } for global delete
  showImportCharModal: false,

  // === ACTIONS: Load ===

  loadCharacters: async ({ force = false } = {}) => {
    set({ isLoading: true });
    try {
      const chars = await listItems("characters", { force });
      set({ dbCharacters: chars || [], isLoading: false });
    } catch (err) {
      console.error("Failed to load characters:", err);
      set({ isLoading: false });
    }
  },

  setDbCharacters: (value) =>
    set((state) => ({
      dbCharacters:
        typeof value === "function" ? value(state.dbCharacters) : value,
    })),

  // === ACTIONS: UI State ===

  setEditingProjectChar: (char) => set({ editingProjectChar: char }),
  clearEditingProjectChar: () => set({ editingProjectChar: null }),

  setDeleteCharConfirm: (value) =>
    set((state) => ({
      deleteCharConfirm:
        typeof value === "function" ? value(state.deleteCharConfirm) : value,
    })),
  clearDeleteCharConfirm: () => set({ deleteCharConfirm: null }),

  setDeleteGlobalCharConfirm: (value) =>
    set((state) => ({
      deleteGlobalCharConfirm:
        typeof value === "function"
          ? value(state.deleteGlobalCharConfirm)
          : value,
    })),
  clearDeleteGlobalCharConfirm: () => set({ deleteGlobalCharConfirm: null }),

  setShowImportCharModal: (show) => set({ showImportCharModal: show }),

  // === ACTIONS: Project Characters ===

  /**
   * Add new character to current project
   * @param {Object} currentDoc - Current document from useDocumentStore
   * @param {Object} charData - Character data to add
   * @param {Function} setCurrentDoc - Setter for currentDoc
   */
  addProjectCharacter: async (charData) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc) return null;

    const newId =
      "proj_char_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
    const newChar = {
      id: newId,
      ...charData,
      createdAt: new Date().toISOString(),
      isLocal: true,
    };

    await persistCurrentDocPatch({
      currentDoc,
      setCurrentDoc,
      saveDocument: saveItem,
      patchOrUpdater: (doc) => ({
        ...doc,
        characters: [...(doc.characters || []), newChar],
      }),
    });

    return newChar;
  },

  /**
   * Edit existing project character
   */
  editProjectCharacter: async (charId, charData) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc) return;

    await persistCurrentDocPatch({
      currentDoc,
      setCurrentDoc,
      saveDocument: saveItem,
      patchOrUpdater: (doc) => ({
        ...doc,
        characters: (doc.characters || []).map((character) =>
          character.id === charId
            ? { ...character, ...charData, updatedAt: new Date().toISOString() }
            : character,
        ),
      }),
    });
  },

  /**
   * Delete project character (requires confirmation for local chars)
   */
  deleteProjectCharacter: async (charId) => {
    if (!charId) {
      console.error("deleteProjectCharacter: missing currentDoc or charId");
      return;
    }

    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    const result = await persistCurrentDocMutation({
      currentDoc,
      setCurrentDoc,
      mutateDoc: (doc) => removeCharacterFromProjectDoc(doc, charId),
    });

    await deleteCharacterTimelineEntries(result?.removedCharacterIds);
  },

  /**
   * Remove imported character from project (no confirmation needed)
   */
  removeFromProject: async (charId) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    const result = await persistCurrentDocMutation({
      currentDoc,
      setCurrentDoc,
      mutateDoc: (doc) => removeCharacterFromProjectDoc(doc, charId),
    });

    await deleteCharacterTimelineEntries(result?.removedCharacterIds);

    setTimeout(() => window.focus(), 100);
  },

  // === ACTIONS: Import/Export ===

  /**
   * Import global character to project
   */
  importGlobalCharacter: async (globalChar) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc) return;

    const importedChar = {
      ...globalChar,
      id: "proj_char_" + Date.now(),
      sourceGlobalId: globalChar.id,
      isLocal: true,
      importedAt: new Date().toISOString(),
    };

    await persistCurrentDocPatch({
      currentDoc,
      setCurrentDoc,
      saveDocument: saveItem,
      patchOrUpdater: (doc) => ({
        ...doc,
        characters: [...(doc.characters || []), importedChar],
      }),
    });
    return importedChar;
  },

  /**
   * Export project character to Global database
   */
  exportToGlobalCharacter: async (projChar) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc || !projChar?.id) {
      console.error("exportToGlobalCharacter: missing data", projChar);
      return null;
    }

    // Create clean copy for global storage
    const globalChar = {
      ...projChar,
      id: "char_" + Date.now(),
      sourceProjectId: currentDoc?.id,
      sourceProjectTitle: currentDoc?.title,
      isLocal: false,
      exportedAt: new Date().toISOString(),
    };

    // Remove project-specific markers
    delete globalChar.sourceGlobalId;
    delete globalChar.wasExported;
    delete globalChar.exportedGlobalId;
    delete globalChar.isNew;

    // Save to Global database
    const saveResult = await saveItem("characters", globalChar.id, globalChar);
    if (!saveResult?.success) {
      console.error("Export to Global failed:", saveResult?.error);
      return null;
    }

    // Update dbCharacters immediately
    set((state) => ({
      dbCharacters: [...state.dbCharacters, globalChar],
    }));
    // Ensure store is synced with vault (handles cache/timing issues)
    await get().loadCharacters({ force: true });

    // Mark project character as exported
    const updatedChars = (currentDoc.characters || []).map((c) => {
      if (c.id === projChar.id) {
        return {
          ...c,
          wasExported: true,
          exportedGlobalId: globalChar.id,
          exportedAt: new Date().toISOString(),
        };
      }
      return c;
    });

    await persistCurrentDocPatch({
      currentDoc,
      setCurrentDoc,
      saveDocument: saveItem,
      patchOrUpdater: (doc) => ({
        ...doc,
        characters: updatedChars,
      }),
    });

    return globalChar;
  },

  // === ACTIONS: Global Characters ===

  /**
   * Delete global character (soft delete - move to trash)
   */
  deleteGlobalCharacter: async (charId) => {
    const { dbCharacters } = get();
    const char = dbCharacters.find((c) => c.id === charId);
    if (!char) return;

    try {
      const { currentDoc, setCurrentDoc } = getDocumentBindings();
      const trashedChar = {
        ...char,
        isTrashed: true,
        trashedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await saveItem("characters", charId, trashedChar);

      const docs = await listItems("documents", { force: true });
      const docsToSave = [];
      const timelineCleanupCharIds = [];

      for (const docMeta of docs || []) {
        const fullDoc = await getItem("documents", docMeta.id);
        if (!fullDoc?.id) continue;

        const cleanupResult = removeImportedCharacterFromProjectDoc(
          fullDoc,
          charId,
        );

        if (!cleanupResult.changed) continue;

        const updatedDoc = {
          ...cleanupResult.updatedDoc,
          updatedAt: new Date().toISOString(),
        };

        docsToSave.push({ id: fullDoc.id, data: updatedDoc });
        if (cleanupResult.removedCharacterIds && cleanupResult.removedCharacterIds.length > 0) {
          timelineCleanupCharIds.push(...cleanupResult.removedCharacterIds);
        }

        if (currentDoc?.id === fullDoc.id) {
          setCurrentDoc(updatedDoc);
        }
      }

      if (docsToSave.length > 0) {
        await bulkSave("documents", docsToSave);
      }

      if (timelineCleanupCharIds.length > 0) {
        await deleteCharacterTimelineEntries(timelineCleanupCharIds);
      }

      const refreshed = await listItems("characters", { force: true });
      set({ dbCharacters: refreshed || [] });
    } catch (err) {
      console.error("Failed to trash character:", err);
    }
  },

  /**
   * Rename a folder across all global characters
   */
  renameGlobalCharacterFolder: async (oldFolder, newFolder) => {
    const { dbCharacters } = get();
    const cleanOldFolder = oldFolder.trim();
    const cleanNewFolder = newFolder.trim();

    if (cleanOldFolder === cleanNewFolder || !cleanNewFolder) return;

    try {
      const charsToUpdate = dbCharacters.filter((c) => {
        const charFolder = (c.folder || "").trim() || "ตัวละครทั่วไป";
        return charFolder === cleanOldFolder;
      });

      const updatedDbChars = [...dbCharacters];
      const charsToSave = charsToUpdate.map((char) => ({
        id: char.id,
        data: {
          ...char,
          folder: cleanNewFolder,
          updatedAt: new Date().toISOString(),
        },
      }));

      if (charsToSave.length > 0) {
        await bulkSave("characters", charsToSave);
        charsToSave.forEach((item) => {
          const index = updatedDbChars.findIndex((c) => c.id === item.id);
          if (index !== -1) {
            updatedDbChars[index] = item.data;
          }
        });
      }

      set({ dbCharacters: updatedDbChars });

      // After updating global characters, sync changes to project characters
      // that were imported from these global characters.
      const { currentDoc, setCurrentDoc } = getDocumentBindings();
      const allDocs = await listItems("documents", { force: true });

      const updatedGlobalIds = charsToUpdate.map((c) => c.id);

      if (allDocs) {
        const docsToSave = [];
        for (const doc of allDocs) {
          if (!doc.characters || doc.characters.length === 0) continue;

          let docModified = false;
          const updatedProjChars = doc.characters.map((projChar) => {
            if (
              projChar.sourceGlobalId &&
              updatedGlobalIds.includes(projChar.sourceGlobalId)
            ) {
              docModified = true;
              return {
                ...projChar,
                folder: cleanNewFolder,
                updatedAt: new Date().toISOString(),
              };
            }
            return projChar;
          });

          if (docModified) {
            const updatedDoc = {
              ...doc,
              characters: updatedProjChars,
              updatedAt: new Date().toISOString(),
            };

            docsToSave.push({ id: doc.id, data: updatedDoc });

            // If the modified doc is the currently active doc, update the state
            if (currentDoc && currentDoc.id === doc.id) {
              setCurrentDoc(updatedDoc);
            }
          }
        }

        if (docsToSave.length > 0) {
          await bulkSave("documents", docsToSave);
        }
      }
    } catch (err) {
      console.error("Failed to rename folder:", err);
    }
  },

  // === HELPERS ===

  /**
   * Check if project character has backup in Global database
   */
  hasGlobalBackup: (char) => {
    const { dbCharacters } = get();

    // Check exportedGlobalId first (most recent)
    if (char.exportedGlobalId) {
      return dbCharacters.some(
        (g) => g.id === char.exportedGlobalId && isCharacterActive(g),
      );
    }
    // Then check sourceGlobalId (imported)
    if (char.sourceGlobalId) {
      return dbCharacters.some(
        (g) => g.id === char.sourceGlobalId && isCharacterActive(g),
      );
    }
    return false;
  },

  /**
   * Get non-trashed global characters
   */
  getActiveCharacters: () => {
    const { dbCharacters } = get();
    return dbCharacters.filter((c) => isCharacterActive(c));
  },

  /**
   * Get trashed global characters
   */
  getTrashedCharacters: () => {
    const { dbCharacters } = get();
    return dbCharacters.filter((c) => !isCharacterActive(c));
  },
}));

export default useCharacterStore;
