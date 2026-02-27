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
import { listItems, saveItem } from "../utils/storageAdapter";

const getDocumentBindings = () => {
  const { currentDoc, setCurrentDoc } = useDocumentStore.getState();
  return { currentDoc, setCurrentDoc };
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

    const updatedDoc = {
      ...currentDoc,
      characters: [...(currentDoc.characters || []), newChar],
      updatedAt: new Date().toISOString(),
    };

    setCurrentDoc(updatedDoc);
    await saveItem("documents", currentDoc.id, updatedDoc);

    return newChar;
  },

  /**
   * Edit existing project character
   */
  editProjectCharacter: async (charId, charData) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc) return;

    const updatedChars = (currentDoc.characters || []).map((c) =>
      c.id === charId
        ? { ...c, ...charData, updatedAt: new Date().toISOString() }
        : c,
    );

    const updatedDoc = {
      ...currentDoc,
      characters: updatedChars,
      updatedAt: new Date().toISOString(),
    };

    setCurrentDoc(updatedDoc);
    await saveItem("documents", currentDoc.id, updatedDoc);
  },

  /**
   * Delete project character (requires confirmation for local chars)
   */
  deleteProjectCharacter: async (charId) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc || !charId) {
      console.error("deleteProjectCharacter: missing currentDoc or charId");
      return;
    }

    const updatedChars = (currentDoc.characters || []).filter(
      (c) => c.id !== charId,
    );

    const updatedDoc = {
      ...currentDoc,
      characters: updatedChars,
      updatedAt: new Date().toISOString(),
    };

    setCurrentDoc(updatedDoc);
    await saveItem("documents", currentDoc.id, updatedDoc);
  },

  /**
   * Remove imported character from project (no confirmation needed)
   */
  removeFromProject: async (charId) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc) return;

    const updatedChars = (currentDoc.characters || []).filter(
      (c) => c.id !== charId,
    );

    const updatedDoc = {
      ...currentDoc,
      characters: updatedChars,
      updatedAt: new Date().toISOString(),
    };

    setCurrentDoc(updatedDoc);
    await saveItem("documents", currentDoc.id, updatedDoc);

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

    const updatedDoc = {
      ...currentDoc,
      characters: [...(currentDoc.characters || []), importedChar],
      updatedAt: new Date().toISOString(),
    };

    setCurrentDoc(updatedDoc);
    await saveItem("documents", currentDoc.id, updatedDoc);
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

    const updatedDoc = {
      ...currentDoc,
      characters: updatedChars,
      updatedAt: new Date().toISOString(),
    };

    setCurrentDoc(updatedDoc);
    await saveItem("documents", currentDoc.id, updatedDoc);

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
      const trashedChar = {
        ...char,
        isTrashed: true,
        trashedAt: new Date().toISOString(),
      };

      await saveItem("characters", charId, trashedChar);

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

      for (const char of charsToUpdate) {
        const updatedChar = {
          ...char,
          folder: cleanNewFolder,
          updatedAt: new Date().toISOString(),
        };
        await saveItem("characters", char.id, updatedChar);

        const index = updatedDbChars.findIndex((c) => c.id === char.id);
        if (index !== -1) {
          updatedDbChars[index] = updatedChar;
        }
      }

      set({ dbCharacters: updatedDbChars });

      // After updating global characters, sync changes to project characters
      // that were imported from these global characters.
      const { listItems: listDocs, saveItem: saveDoc } =
        await import("../utils/storageAdapter");
      const { currentDoc, setCurrentDoc } = getDocumentBindings();
      const allDocs = await listDocs("documents", { force: true });

      const updatedGlobalIds = charsToUpdate.map((c) => c.id);

      if (allDocs) {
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

            await saveDoc("documents", doc.id, updatedDoc);

            // If the modified doc is the currently active doc, update the state
            if (currentDoc && currentDoc.id === doc.id) {
              setCurrentDoc(updatedDoc);
            }
          }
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
