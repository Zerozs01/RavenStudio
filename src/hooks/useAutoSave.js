/**
 * useAutoSave
 *
 * Centralized auto-save + force-save logic for writer content.
 * Keeps timer/refs isolated and exposes flush + refs to the caller.
 */

import { useEffect, useRef, useCallback } from "react";
import { useDocumentStore } from "../stores";
import { debugLog } from "../utils/debug";

export const useAutoSave = ({
  content,
  selectedScene,
  getManuscript,
  setHasUnsavedChanges,
  hasUnsavedChanges,
  ipcRenderer,
  debounceMs = 1000,
  snapshotIntervalMs = 10 * 60 * 1000,
}) => {
  const currentDoc = useDocumentStore((state) => state.currentDoc);
  const setCurrentDoc = useDocumentStore((state) => state.setCurrentDoc);
  const autoSaveTimerRef = useRef(null);
  const lastSavedContentRef = useRef("");
  const lastSnapshotTimeRef = useRef(0);
  const contentRef = useRef(content);

  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  // Debounced auto-save (selected scene only)
  useEffect(() => {
    if (!selectedScene || !currentDoc) return;
    if (content === lastSavedContentRef.current) return;

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    if (!hasUnsavedChanges) {
      setHasUnsavedChanges(true);
    }

    autoSaveTimerRef.current = setTimeout(async () => {
      try {
        const manuscript = [...getManuscript()];
        const { chapterIdx, sceneIdx } = selectedScene;

        if (manuscript[chapterIdx]?.scenes?.[sceneIdx]) {
          manuscript[chapterIdx].scenes[sceneIdx].content = content;

          const updatedDoc = {
            ...currentDoc,
            manuscript,
            updatedAt: new Date().toISOString(),
          };

          await ipcRenderer.invoke("vault:save", {
            category: "documents",
            id: currentDoc.id,
            data: updatedDoc,
          });

          const now = Date.now();
          if (now - lastSnapshotTimeRef.current > snapshotIntervalMs) {
            await ipcRenderer.invoke("vault:createSnapshot", {
              docId: currentDoc.id,
              data: updatedDoc,
            });
            lastSnapshotTimeRef.current = now;
            debugLog("Snapshot created at", new Date().toLocaleTimeString());
          }

          lastSavedContentRef.current = content;
          setCurrentDoc(updatedDoc);
          setHasUnsavedChanges(false);

          debugLog("Auto-saved at", new Date().toLocaleTimeString());
        }
      } catch (err) {
        console.error("Auto-save failed:", err);
      }
    }, debounceMs);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [
    content,
    currentDoc,
    selectedScene,
    getManuscript,
    setCurrentDoc,
    setHasUnsavedChanges,
    hasUnsavedChanges,
    ipcRenderer,
    debounceMs,
    snapshotIntervalMs,
  ]);

  const flushPendingSave = useCallback(async () => {
    if (!currentDoc) return;

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }

    try {
      const hasSelectedScene =
        selectedScene &&
        currentDoc?.manuscript?.[selectedScene.chapterIdx]?.scenes?.[
          selectedScene.sceneIdx
        ];

      if (hasSelectedScene) {
        const manuscript = [...getManuscript()];
        const { chapterIdx, sceneIdx } = selectedScene;
        manuscript[chapterIdx].scenes[sceneIdx].content = contentRef.current;

        const updatedDoc = {
          ...currentDoc,
          manuscript,
          updatedAt: new Date().toISOString(),
        };

        await ipcRenderer.invoke("vault:save", {
          category: "documents",
          id: currentDoc.id,
          data: updatedDoc,
        });
        setCurrentDoc(updatedDoc);
      } else {
        const updatedDoc = {
          ...currentDoc,
          content: contentRef.current,
          updatedAt: new Date().toISOString(),
        };

        await ipcRenderer.invoke("vault:save", {
          category: "documents",
          id: currentDoc.id,
          data: updatedDoc,
        });
        setCurrentDoc(updatedDoc);
      }

      lastSavedContentRef.current = contentRef.current;
      setHasUnsavedChanges(false);
    } catch (err) {
      console.error("Force save failed:", err);
    }
  }, [
    currentDoc,
    selectedScene,
    getManuscript,
    ipcRenderer,
    setCurrentDoc,
    setHasUnsavedChanges,
  ]);

  const setLastSavedContent = useCallback((value) => {
    lastSavedContentRef.current = value;
  }, []);

  return {
    contentRef,
    lastSavedContentRef,
    setLastSavedContent,
    flushPendingSave,
  };
};

export default useAutoSave;
