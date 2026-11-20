/**
 * Place Store - จัดการ Place/Location State ทั้งหมด
 *
 * ใช้สำหรับ:
 * - Global places (dbPlaces)
 * - Project places (currentDoc.places)
 * - Place CRUD operations
 * - Import/Export between Global and Project
 * - Quick view popup state
 *
 * @format
 */

import { create } from "zustand";
import { useDocumentStore } from "./useDocumentStore";
import { getItem, listItems, saveItem, bulkSave } from "../utils/storageAdapter";
import {
  persistCurrentDocMutation,
  persistCurrentDocPatch,
} from "../utils/currentDocMutations";
import {
  removeImportedPlaceFromProjectDoc,
  removePlaceFromProjectDoc,
} from "../utils/projectEntityCleanup";

const getDocumentBindings = () => {
  const { currentDoc, setCurrentDoc } = useDocumentStore.getState();
  return { currentDoc, setCurrentDoc };
};

const isPlaceActive = (place) => {
  if (!place) return false;
  if (place.isTrashed === true || place.isTrashed === "true") return false;
  if (place.isDeleted === true || place.isDeleted === "true") return false;
  if (place.trashedAt || place.deletedAt) return false;
  return true;
};

export const usePlaceStore = create((set, get) => ({
  // === GLOBAL PLACES ===
  dbPlaces: [],
  isLoading: false,

  // === UI STATE ===
  quickViewPlace: null, // Place being viewed in quick popup
  showImportPlaceModal: false,
  deleteGlobalPlaceConfirm: null, // { place, inputValue }
  deleteProjectPlaceConfirm: null, // { place, inputValue }

  // === ACTIONS: Load ===

  loadPlaces: async ({ force = false } = {}) => {
    set({ isLoading: true });
    try {
      const places = await listItems("places", { force });
      set({ dbPlaces: places || [], isLoading: false });
    } catch (err) {
      console.error("Failed to load places:", err);
      set({ isLoading: false });
    }
  },

  setDbPlaces: (value) =>
    set((state) => ({
      dbPlaces: typeof value === "function" ? value(state.dbPlaces) : value,
    })),

  // === ACTIONS: UI State ===

  setQuickViewPlace: (place) => set({ quickViewPlace: place }),
  clearQuickViewPlace: () => set({ quickViewPlace: null }),

  setShowImportPlaceModal: (show) => set({ showImportPlaceModal: show }),

  setDeleteGlobalPlaceConfirm: (data) => set({ deleteGlobalPlaceConfirm: data }),
  clearDeleteGlobalPlaceConfirm: () => set({ deleteGlobalPlaceConfirm: null }),

  setDeleteProjectPlaceConfirm: (data) => set({ deleteProjectPlaceConfirm: data }),
  clearDeleteProjectPlaceConfirm: () => set({ deleteProjectPlaceConfirm: null }),

  // === ACTIONS: Project Places ===

  /**
   * Import global place to project
   */
  importGlobalPlace: async (globalPlace) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc) return;

    const importedPlace = {
      ...globalPlace,
      id: "proj_place_" + Date.now(),
      sourceGlobalId: globalPlace.id,
      isLocal: true,
      importedAt: new Date().toISOString(),
    };

    await persistCurrentDocPatch({
      currentDoc,
      setCurrentDoc,
      saveDocument: saveItem,
      patchOrUpdater: (doc) => ({
        ...doc,
        places: [...(doc.places || []), importedPlace],
      }),
    });
  },

  /**
   * Remove place from project (keeps Global copy if exists)
   */
  removePlaceFromProject: async (placeId) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    await persistCurrentDocMutation({
      currentDoc,
      setCurrentDoc,
      mutateDoc: (doc) => removePlaceFromProjectDoc(doc, placeId),
    });
  },

  /**
   * Export project place to Global database
   */
  exportPlaceToGlobal: async (projPlace) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc || (!projPlace?.id && !projPlace?.name)) {
      console.error("exportPlaceToGlobal: missing data", projPlace);
      return null;
    }

    // Create clean copy for global storage
    const globalPlace = {
      ...projPlace,
      id: "place_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9),
      sourceProjectId: currentDoc?.id,
      sourceProjectTitle: currentDoc?.title,
      isLocal: false,
      exportedAt: new Date().toISOString(),
    };

    // Remove project-specific markers
    delete globalPlace.sourceGlobalId;
    delete globalPlace.wasExported;
    delete globalPlace.exportedGlobalId;
    delete globalPlace.projectId;

    // Save to Global database
    await saveItem("places", globalPlace.id, globalPlace);

    // Update dbPlaces immediately
    set((state) => ({
      dbPlaces: [...state.dbPlaces, globalPlace],
    }));

    // Mark project place as exported
    const updatedPlaces = (currentDoc.places || []).map((p) => {
      if (p.id === projPlace.id || (p.name === projPlace.name && !p.id)) {
        return {
          ...p,
          wasExported: true,
          exportedGlobalId: globalPlace.id,
          exportedAt: new Date().toISOString(),
        };
      }
      return p;
    });

    await persistCurrentDocPatch({
      currentDoc,
      setCurrentDoc,
      saveDocument: saveItem,
      patchOrUpdater: (doc) => ({
        ...doc,
        places: updatedPlaces,
      }),
    });

    return globalPlace;
  },

  // === ACTIONS: Global Places ===

  /**
   * Delete global place (soft delete - move to trash)
   */
  deleteGlobalPlace: async (placeId) => {
    const { dbPlaces } = get();
    const place = dbPlaces.find((p) => p.id === placeId);
    if (!place) return;

    try {
      const { currentDoc, setCurrentDoc } = getDocumentBindings();
      const trashedPlace = {
        ...place,
        isTrashed: true,
        trashedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await saveItem("places", placeId, trashedPlace);

      const docs = await listItems("documents", { force: true });
      const docsToSave = [];

      for (const docMeta of docs || []) {
        const fullDoc = await getItem("documents", docMeta.id);
        if (!fullDoc?.id) continue;

        const cleanupResult = removeImportedPlaceFromProjectDoc(fullDoc, placeId);
        if (!cleanupResult.changed) continue;

        const updatedDoc = {
          ...cleanupResult.updatedDoc,
          updatedAt: new Date().toISOString(),
        };

        docsToSave.push({ id: fullDoc.id, data: updatedDoc });

        if (currentDoc?.id === fullDoc.id) {
          setCurrentDoc(updatedDoc);
        }
      }

      if (docsToSave.length > 0) {
        await bulkSave("documents", docsToSave);
      }

      const refreshed = await listItems("places", { force: true });
      set({ dbPlaces: refreshed || [] });
    } catch (err) {
      console.error("Failed to trash place:", err);
    }
  },

  // === HELPERS ===

  /**
   * Check if place has Global backup (imported or exported)
   */
  hasGlobalPlaceBackup: (place) => {
    const { dbPlaces } = get();

    if (place.sourceGlobalId) {
      return dbPlaces.some(
        (g) => g.id === place.sourceGlobalId && isPlaceActive(g)
      );
    }
    if (place.exportedGlobalId) {
      return dbPlaces.some(
        (g) => g.id === place.exportedGlobalId && isPlaceActive(g)
      );
    }
    return false;
  },

  /**
   * Check if exported place still exists in Global DB
   */
  isExportedPlaceStillExists: (place) => {
    const { dbPlaces } = get();
    if (!place.wasExported || !place.exportedGlobalId) return false;
    return dbPlaces.some(
      (g) => g.id === place.exportedGlobalId && isPlaceActive(g)
    );
  },

  /**
   * Check if place can be exported
   */
  canExportPlace: (place) => {
    const { isExportedPlaceStillExists } = get();

    // If imported from Global, can't export
    if (place.sourceGlobalId) return false;
    // If never exported, can export
    if (!place.wasExported) return true;
    // If was exported but Global copy was deleted, can re-export
    if (place.wasExported && !isExportedPlaceStillExists(place)) return true;
    return false;
  },

  /**
   * Get non-trashed global places
   */
  getActivePlaces: () => {
    const { dbPlaces } = get();
    return dbPlaces.filter((p) => isPlaceActive(p));
  },

  /**
   * Get trashed global places
   */
  getTrashedPlaces: () => {
    const { dbPlaces } = get();
    return dbPlaces.filter((p) => !isPlaceActive(p));
  },
}));

export default usePlaceStore;
