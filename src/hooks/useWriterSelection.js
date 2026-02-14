import { useCallback } from "react";
import { useDocumentStore } from "../stores";

export const useWriterSelection = ({
  selectedScene,
  content,
  getManuscript,
  contentRef,
  lastSavedContentRef,
  flushPendingSave,
  setSelectedChapter,
  setSelectedScene,
  setContentSilent,
  setHasUnsavedChanges,
  setViewMode,
  updateSceneMetadata,
}) => {
  const currentDoc = useDocumentStore((state) => state.currentDoc);

  const flushBeforeSelectionChange = useCallback(async () => {
    if (
      currentDoc &&
      selectedScene &&
      contentRef.current !== lastSavedContentRef.current
    ) {
      await flushPendingSave();
    }
  }, [contentRef, currentDoc, flushPendingSave, lastSavedContentRef, selectedScene]);

  const selectChapter = useCallback(
    async (chapterIdx) => {
      await flushBeforeSelectionChange();
      setSelectedChapter(chapterIdx);
      setSelectedScene(null);
      setViewMode("document");
    },
    [flushBeforeSelectionChange, setSelectedChapter, setSelectedScene, setViewMode]
  );

  const selectScene = useCallback(
    async (chapterIdx, sceneIdx) => {
      await flushBeforeSelectionChange();
      const manuscript = getManuscript();
      const scene = manuscript[chapterIdx]?.scenes?.[sceneIdx];
      if (!scene) return;

      setSelectedChapter(null);
      setSelectedScene({ chapterIdx, sceneIdx });
      setContentSilent(scene.content || "");
      setHasUnsavedChanges(false);
      setViewMode("document");
    },
    [
      flushBeforeSelectionChange,
      getManuscript,
      setSelectedChapter,
      setSelectedScene,
      setContentSilent,
      setHasUnsavedChanges,
      setViewMode,
    ]
  );

  const saveSceneContent = useCallback(async () => {
    if (!selectedScene || !currentDoc) return;
    await updateSceneMetadata(selectedScene.chapterIdx, selectedScene.sceneIdx, {
      content,
    });
  }, [content, currentDoc, selectedScene, updateSceneMetadata]);

  return {
    selectChapter,
    selectScene,
    saveSceneContent,
  };
};

export default useWriterSelection;
