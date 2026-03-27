/**
 * Binder Store - จัดการ Manuscript Binder State
 *
 * ใช้สำหรับ:
 * - Scene/Chapter selection
 * - Manuscript CRUD operations
 * - Drag & drop reordering
 * - Binder UI state (renaming, expanded, etc.)
 * - Project trash management
 *
 * @format
 */

import { create } from "zustand";
import { useDocumentStore } from "./useDocumentStore";
import { persistCurrentDocMutation } from "../utils/currentDocMutations";
import {
  createDefaultSceneMetadata,
  mergeSceneMetadata,
} from "../utils/sceneMetadata";
import { syncDocumentSymbolRegistry } from "../utils/symbolRegistry";
import {
  createDefaultChapterMetadata,
  mergeChapterMetadata,
} from "../utils/chapterMetadata";
import { moveSceneInManuscript } from "../utils/binderManuscript";

const getDocumentBindings = () => {
  const { currentDoc, setCurrentDoc } = useDocumentStore.getState();
  return { currentDoc, setCurrentDoc };
};

const persistBinderDocMutation = async (mutateDoc) => {
  const { currentDoc, setCurrentDoc } = getDocumentBindings();
  return persistCurrentDocMutation({
    currentDoc,
    setCurrentDoc,
    mutateDoc: (doc) => {
      const result = mutateDoc(doc);
      const normalizedResult =
        result && typeof result === "object" && !Array.isArray(result)
          ? result
          : { updatedDoc: result };

      if (!normalizedResult?.updatedDoc?.manuscript) {
        return normalizedResult;
      }

      const synced = syncDocumentSymbolRegistry(
        normalizedResult.updatedDoc.manuscript,
        normalizedResult.updatedDoc.symbolRegistry,
      );

      return {
        ...normalizedResult,
        updatedDoc: {
          ...normalizedResult.updatedDoc,
          manuscript: synced.manuscript,
          symbolRegistry: synced.symbolRegistry,
        },
      };
    },
  });
};

export const useBinderStore = create((set, get) => ({
  // === SELECTION STATE ===
  selectedScene: null, // { chapterIdx, sceneIdx }
  selectedChapter: null, // chapterIdx only

  // === UI STATE ===
  isRenamingBinder: null, // { type: 'chapter'|'scene', chapterIdx, sceneIdx }
  renameValue: "",
  expandedChapters: {}, // { [chapterIdx]: boolean } - Binder collapse state
  viewExpandedChapters: {}, // { [chapterIdx]: boolean } - Corkboard/Outliner view
  deleteConfirm: { show: false, type: null, chapterIdx: null, sceneIdx: null },

  // === SCENE ALCHEMY MODAL ===
  alchemyModal: {
    visible: false,
    scene: null,
    chapterIdx: null,
    sceneIdx: null,
  },

  // === ACTIONS: Selection ===

  selectScene: (chapterIdx, sceneIdx, manuscript, setContent) => {
    const scene = manuscript?.[chapterIdx]?.scenes?.[sceneIdx];
    if (scene) {
      set({
        selectedChapter: null,
        selectedScene: { chapterIdx, sceneIdx },
      });
      if (setContent) {
        setContent(scene.content || "");
      }
    }
  },

  selectChapter: (chapterIdx) => {
    set({
      selectedChapter: chapterIdx,
      selectedScene: null,
    });
  },

  clearSelection: () =>
    set({
      selectedScene: null,
      selectedChapter: null,
    }),

  setSelectedScene: (scene) => set({ selectedScene: scene }),
  setSelectedChapter: (chapter) => set({ selectedChapter: chapter }),

  // === ACTIONS: Renaming ===

  startRenaming: (type, chapterIdx, sceneIdx = null, currentValue = "") => {
    set({
      isRenamingBinder: { type, chapterIdx, sceneIdx },
      renameValue: currentValue,
    });
  },

  setIsRenamingBinder: (value) => set({ isRenamingBinder: value }),

  setRenameValue: (value) => set({ renameValue: value }),

  cancelRenaming: () =>
    set({
      isRenamingBinder: null,
      renameValue: "",
    }),

  // === ACTIONS: Manuscript CRUD ===

  /**
   * Add new chapter to manuscript
   */
  addChapter: async () => {
    await persistBinderDocMutation((doc) => {
      const manuscript = doc.manuscript || [];
      const newChapter = {
        id: "chapter_" + Date.now(),
        title: "New Chapter",
        ...createDefaultChapterMetadata(),
        scenes: [
          {
            id: "scene_" + Date.now(),
            title: "Untitled",
            content: "",
            ...createDefaultSceneMetadata(),
          },
        ],
      };

      return {
        updatedDoc: {
          ...doc,
          manuscript: [...manuscript, newChapter],
        },
      };
    });
  },

  /**
   * Add new scene to chapter
   */
  addScene: async (chapterIdx) => {
    const result = await persistBinderDocMutation((doc) => {
      const manuscript = [...(doc.manuscript || [])];
      if (!manuscript[chapterIdx]) return { changed: false };

      const newScene = {
        id: "scene_" + Date.now(),
        title: "Untitled",
        content: "",
        ...createDefaultSceneMetadata(),
      };

      manuscript[chapterIdx].scenes = [
        ...(manuscript[chapterIdx].scenes || []),
        newScene,
      ];

      return {
        updatedDoc: {
          ...doc,
          manuscript,
        },
        meta: {
          newScene,
          sceneIdx: (manuscript[chapterIdx].scenes || []).length - 1,
        },
      };
    });

    if (!result.changed) return;

    return {
      chapterIdx,
      sceneIdx: result.meta?.sceneIdx,
      scene: result.meta?.newScene,
    };
  },

  /**
   * Rename chapter
   */
  renameChapter: async (chapterIdx, newTitle) => {
    await persistBinderDocMutation((doc) => {
      const manuscript = [...(doc.manuscript || [])];
      if (!manuscript[chapterIdx]) return { changed: false };

      manuscript[chapterIdx] = {
        ...manuscript[chapterIdx],
        title: newTitle,
      };

      return {
        updatedDoc: {
          ...doc,
          manuscript,
        },
      };
    });

    set({ isRenamingBinder: null, renameValue: "" });
  },

  /**
   * Rename scene
   */
  renameScene: async (chapterIdx, sceneIdx, newTitle) => {
    await persistBinderDocMutation((doc) => {
      const manuscript = [...(doc.manuscript || [])];
      if (!manuscript[chapterIdx]?.scenes?.[sceneIdx]) {
        return { changed: false };
      }

      const updatedScenes = [...manuscript[chapterIdx].scenes];
      updatedScenes[sceneIdx] = {
        ...updatedScenes[sceneIdx],
        title: newTitle,
      };

      manuscript[chapterIdx] = {
        ...manuscript[chapterIdx],
        scenes: updatedScenes,
      };

      return {
        updatedDoc: {
          ...doc,
          manuscript,
        },
      };
    });

    set({ isRenamingBinder: null, renameValue: "" });
  },

  // === ACTIONS: Delete (Move to Project Trash) ===

  /**
   * Request delete - moves to project trash
   */
  requestDelete: async (type, chapterIdx, sceneIdx = null) => {
    const { selectedScene, selectedChapter } = get();

    // Deselect if deleting selected item
    if (
      type === "scene" &&
      selectedScene?.chapterIdx === chapterIdx &&
      selectedScene?.sceneIdx === sceneIdx
    ) {
      set({ selectedScene: null });
    }
    if (type === "chapter") {
      if (selectedChapter === chapterIdx) set({ selectedChapter: null });
      if (selectedScene?.chapterIdx === chapterIdx)
        set({ selectedScene: null });
    }

    await persistBinderDocMutation((doc) => {
      const manuscript = [...(doc.manuscript || [])];
      const projectTrash = doc.trash ? [...doc.trash] : [];

      if (type === "chapter" && manuscript[chapterIdx]) {
        const trashedItem = {
          id: crypto.randomUUID(),
          type: "chapter",
          data: manuscript[chapterIdx],
          trashedAt: new Date().toISOString(),
          originalIndex: chapterIdx,
        };
        projectTrash.unshift(trashedItem);
        manuscript.splice(chapterIdx, 1);
      } else if (
        type === "scene" &&
        manuscript[chapterIdx]?.scenes?.[sceneIdx]
      ) {
        const scene = manuscript[chapterIdx].scenes[sceneIdx];
        const trashedItem = {
          id: crypto.randomUUID(),
          type: "scene",
          data: scene,
          trashedAt: new Date().toISOString(),
          originalChapterIdx: chapterIdx,
          originalChapterTitle: manuscript[chapterIdx].title,
        };
        projectTrash.unshift(trashedItem);
        manuscript[chapterIdx].scenes.splice(sceneIdx, 1);
      } else {
        return { changed: false };
      }

      return {
        updatedDoc: {
          ...doc,
          manuscript,
          trash: projectTrash,
        },
      };
    });

    setTimeout(() => window.focus(), 100);
  },

  // === ACTIONS: Project Trash ===

  /**
   * Restore item from project trash
   */
  restoreFromProjectTrash: async (trashItem) => {
    await persistBinderDocMutation((doc) => {
      const manuscript = [...(doc.manuscript || [])];
      const projectTrash = doc.trash ? [...doc.trash] : [];
      const trashIdx = projectTrash.findIndex((t) => t.id === trashItem.id);

      if (trashIdx === -1) return { changed: false };

      if (trashItem.type === "chapter") {
        const insertIdx =
          trashItem.originalIndex !== undefined &&
          trashItem.originalIndex <= manuscript.length
            ? trashItem.originalIndex
            : manuscript.length;
        manuscript.splice(insertIdx, 0, trashItem.data);
      } else if (trashItem.type === "scene") {
        let targetChapterIdx = manuscript.findIndex(
          (c) => c.title === trashItem.originalChapterTitle,
        );
        if (targetChapterIdx === -1 && manuscript.length > 0) {
          targetChapterIdx = 0;
        }

        if (targetChapterIdx !== -1) {
          if (!manuscript[targetChapterIdx].scenes) {
            manuscript[targetChapterIdx].scenes = [];
          }
          manuscript[targetChapterIdx].scenes.push(trashItem.data);
        } else {
          manuscript.push({
            id: crypto.randomUUID(),
            title: "Restored Items",
            scenes: [trashItem.data],
          });
        }
      }

      projectTrash.splice(trashIdx, 1);

      return {
        updatedDoc: {
          ...doc,
          manuscript,
          trash: projectTrash,
        },
      };
    });
  },

  /**
   * Permanently delete from project trash
   */
  deleteFromProjectTrash: async (trashItem) => {
    await persistBinderDocMutation((doc) => {
      const projectTrash = doc.trash ? [...doc.trash] : [];
      const trashIdx = projectTrash.findIndex((t) => t.id === trashItem.id);
      if (trashIdx === -1) return { changed: false };

      projectTrash.splice(trashIdx, 1);

      return {
        updatedDoc: {
          ...doc,
          trash: projectTrash,
        },
      };
    });
  },

  // === ACTIONS: Drag & Drop ===

  /**
   * Move chapter to new position
   */
  moveChapter: async (fromIdx, toIdx) => {
    if (fromIdx === toIdx) return;

    await persistBinderDocMutation((doc) => {
      const manuscript = [...(doc.manuscript || [])];
      const [moved] = manuscript.splice(fromIdx, 1);
      if (!moved) return { changed: false };
      manuscript.splice(toIdx, 0, moved);

      return {
        updatedDoc: {
          ...doc,
          manuscript,
        },
      };
    });
  },

  /**
   * Move scene to new position
   */
  moveScene: async (fromChapterIdx, fromSceneIdx, toChapterIdx, toSceneIdx) => {
    await persistBinderDocMutation((doc) => {
      const { manuscript, changed } = moveSceneInManuscript(doc.manuscript, {
        fromChapterIdx,
        fromSceneIdx,
        toChapterIdx,
        toSceneIdx,
      });
      if (!changed) return { changed: false };

      return {
        updatedDoc: {
          ...doc,
          manuscript,
        },
      };
    });
  },

  // === ACTIONS: Chapter Metadata ===

  /**
   * Update chapter metadata (characters, relationship summary, etc.)
   */
  updateChapterMetadata: async (chapterIdx, updates) => {
    await persistBinderDocMutation((doc) => {
      const manuscript = [...(doc.manuscript || [])];
      if (!manuscript[chapterIdx]) return { changed: false };

      manuscript[chapterIdx] = {
        ...mergeChapterMetadata(manuscript[chapterIdx], updates),
      };

      return {
        updatedDoc: {
          ...doc,
          manuscript,
        },
      };
    });
  },

  // === ACTIONS: Scene Metadata ===

  /**
   * Update scene metadata (label, status, synopsis, etc.)
   */
  updateSceneMetadata: async (chapterIdx, sceneIdx, updates) => {
    await persistBinderDocMutation((doc) => {
      const manuscript = [...(doc.manuscript || [])];
      if (!manuscript[chapterIdx]?.scenes?.[sceneIdx]) {
        return { changed: false };
      }

      const updatedScenes = [...manuscript[chapterIdx].scenes];
      updatedScenes[sceneIdx] = mergeSceneMetadata(
        updatedScenes[sceneIdx],
        updates,
      );

      manuscript[chapterIdx] = {
        ...manuscript[chapterIdx],
        scenes: updatedScenes,
      };

      return {
        updatedDoc: {
          ...doc,
          manuscript,
        },
      };
    });
  },

  // === ACTIONS: UI State ===

  setExpandedChapters: (value) =>
    set((state) => ({
      expandedChapters:
        typeof value === "function" ? value(state.expandedChapters) : value,
    })),

  toggleChapterExpanded: (chapterIdx) =>
    set((state) => ({
      expandedChapters: {
        ...state.expandedChapters,
        [chapterIdx]: state.expandedChapters[chapterIdx] === false,
      },
    })),

  setChapterExpanded: (chapterIdx, expanded) =>
    set((state) => ({
      expandedChapters: {
        ...state.expandedChapters,
        [chapterIdx]: expanded,
      },
    })),

  toggleViewChapterExpanded: (chapterIdx) =>
    set((state) => ({
      viewExpandedChapters: {
        ...state.viewExpandedChapters,
        [chapterIdx]: state.viewExpandedChapters[chapterIdx] === false,
      },
    })),

  setDeleteConfirm: (value) => set({ deleteConfirm: value }),

  setAlchemyModal: (data) => set({ alchemyModal: data }),
  closeAlchemyModal: () =>
    set({
      alchemyModal: {
        visible: false,
        scene: null,
        chapterIdx: null,
        sceneIdx: null,
      },
    }),

  // === HELPERS ===

  /**
   * Get manuscript from currentDoc
   */
  getManuscript: () => {
    const { currentDoc } = getDocumentBindings();
    if (!currentDoc) return [];
    return (
      currentDoc.manuscript || [
        {
          id: "chapter_1",
          title: "Chapter 1",
          ...createDefaultChapterMetadata(),
          scenes: [
            {
              id: "scene_1",
              title: "Untitled",
              content: "",
              ...createDefaultSceneMetadata(),
            },
          ],
        },
      ]
    );
  },

  /**
   * Get currently selected scene object
   */
  getSelectedSceneObj: () => {
    const { currentDoc } = getDocumentBindings();
    const { selectedScene } = get();
    if (!selectedScene || !currentDoc) return null;

    const manuscript = currentDoc.manuscript || [];
    return (
      manuscript[selectedScene.chapterIdx]?.scenes?.[selectedScene.sceneIdx] ||
      null
    );
  },

  /**
   * Check if chapter is expanded
   */
  isChapterExpanded: (chapterIdx) => {
    const { expandedChapters } = get();
    return expandedChapters[chapterIdx] !== false; // Default to true
  },

  /**
   * Check if chapter is expanded in view mode
   */
  isViewChapterExpanded: (chapterIdx) => {
    const { viewExpandedChapters } = get();
    return viewExpandedChapters[chapterIdx] !== false; // Default to true
  },
}));

export default useBinderStore;
