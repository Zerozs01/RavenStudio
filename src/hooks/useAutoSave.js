/**
 * useAutoSave
 *
 * Centralized auto-save + force-save logic for writer content.
 * Keeps timer/refs isolated and exposes flush + refs to the caller.
 * Optimized to decouple keystroke events from parent re-renders via useDocumentStore.subscribe.
 */

import { useEffect, useRef, useCallback } from "react";
import { useDocumentStore } from "../stores";
import { debugLog } from "../utils/debug";
import {
  buildDocumentContentAutosaveDoc,
  buildSceneContentAutosaveDoc,
} from "../utils/autoSaveDoc";
import { saveItem } from "../utils/storageAdapter";

export const useAutoSave = ({
  content: propContent,
  selectedScene,
  setHasUnsavedChanges,
  ipcRenderer,
  debounceMs = 1000,
  snapshotIntervalMs = 10 * 60 * 1000,
}) => {
  const currentDoc = useDocumentStore((state) => state.currentDoc);
  const setCurrentDoc = useDocumentStore((state) => state.setCurrentDoc);
  const autoSaveTimerRef = useRef(null);
  const lastSavedContentRef = useRef("");
  const lastSnapshotTimeRef = useRef(0);
  const contentRef = useRef(propContent ?? useDocumentStore.getState().content ?? "");
  const selectedSceneRef = useRef(selectedScene);
  const currentDocRef = useRef(currentDoc);

  useEffect(() => {
    selectedSceneRef.current = selectedScene;
  }, [selectedScene]);

  useEffect(() => {
    currentDocRef.current = currentDoc;
  }, [currentDoc]);

  // Keep contentRef updated if passed as prop
  useEffect(() => {
    if (propContent !== undefined) {
      contentRef.current = propContent;
    }
  }, [propContent]);

  const triggerAutoSave = useCallback((newContent) => {
    contentRef.current = newContent;
    const scene = selectedSceneRef.current;
    const doc = currentDocRef.current;
    if (!scene || !doc) return;
    if (newContent === lastSavedContentRef.current) return;

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    setHasUnsavedChanges(true);

    autoSaveTimerRef.current = setTimeout(async () => {
      try {
        const latestDoc = currentDocRef.current;
        const latestScene = selectedSceneRef.current;
        if (!latestDoc || !latestScene) return;

        const { chapterIdx, sceneIdx } = latestScene;
        const savedSnapshot = contentRef.current;
        const updatedDoc = buildSceneContentAutosaveDoc({
          currentDoc: latestDoc,
          chapterIdx,
          sceneIdx,
          content: savedSnapshot,
        });

        if (updatedDoc) {
          await saveItem("documents", latestDoc.id, updatedDoc, { skipMirror: true });

          const now = Date.now();
          if (now - lastSnapshotTimeRef.current > snapshotIntervalMs) {
            const sceneObj = latestDoc?.manuscript?.[chapterIdx]?.scenes?.[sceneIdx];
            const targetId = sceneObj?.id ? `${latestDoc.id}:${sceneObj.id}` : latestDoc.id;
            await ipcRenderer?.invoke("snapshot:create", {
              targetType: sceneObj?.id ? "scene" : "node",
              targetId,
              triggerSource: "auto_interval",
              contentSnapshot: savedSnapshot,
            });
            lastSnapshotTimeRef.current = now;
            debugLog("Snapshot created at", new Date().toLocaleTimeString());
          }

          lastSavedContentRef.current = savedSnapshot;
          setCurrentDoc(updatedDoc);
          if (contentRef.current === savedSnapshot) {
            setHasUnsavedChanges(false);
          }

          debugLog("Auto-saved at", new Date().toLocaleTimeString());
        }
      } catch (err) {
        console.error("Auto-save failed:", err);
      }
    }, debounceMs);
  }, [debounceMs, snapshotIntervalMs, ipcRenderer, setCurrentDoc, setHasUnsavedChanges]);

  // Legacy / Prop mode: if propContent is provided, trigger auto-save on prop update
  useEffect(() => {
    if (propContent !== undefined) {
      triggerAutoSave(propContent);
    }
  }, [propContent, triggerAutoSave]);

  // Store-subscription mode: if propContent is NOT passed, listen directly to store changes without re-rendering parent
  useEffect(() => {
    if (propContent !== undefined) return;
    const unsubscribe = useDocumentStore.subscribe((state, prevState) => {
      if (state.content !== prevState?.content && state.content !== undefined) {
        triggerAutoSave(state.content);
      }
    });
    return () => unsubscribe();
  }, [propContent, triggerAutoSave]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

  const flushPendingSave = useCallback(async () => {
    const doc = currentDocRef.current;
    if (!doc) return;

    const hadPendingTimer = Boolean(autoSaveTimerRef.current);
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }

    if (!hadPendingTimer && contentRef.current === lastSavedContentRef.current) {
      return;
    }

    try {
      const scene = selectedSceneRef.current;
      const hasSelectedScene =
        scene &&
        doc?.manuscript?.[scene.chapterIdx]?.scenes?.[scene.sceneIdx];

      if (hasSelectedScene) {
        const { chapterIdx, sceneIdx } = scene;
        const updatedDoc = buildSceneContentAutosaveDoc({
          currentDoc: doc,
          chapterIdx,
          sceneIdx,
          content: contentRef.current,
        });

        if (!updatedDoc) {
          return;
        }

        await saveItem("documents", doc.id, updatedDoc);
        setCurrentDoc(updatedDoc);
      } else {
        const updatedDoc = buildDocumentContentAutosaveDoc({
          currentDoc: doc,
          content: contentRef.current,
        });

        if (!updatedDoc) {
          return;
        }

        await saveItem("documents", doc.id, updatedDoc);
        setCurrentDoc(updatedDoc);
      }

      lastSavedContentRef.current = contentRef.current;
      setHasUnsavedChanges(false);
    } catch (err) {
      console.error("Force save failed:", err);
    }
  }, [setCurrentDoc, setHasUnsavedChanges]);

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
