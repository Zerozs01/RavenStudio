import { useCallback } from "react";
import { useDocumentStore } from "../stores";

export const useWriterSelection = ({
  selectedScene,
  content: propContent,
  getManuscript,
  contentRef,
  lastSavedContentRef,
  flushPendingSave,
  setSelectedChapter,
  setSelectedScene,
  setContentSilent,
  setHasUnsavedChanges,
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
    },
    [flushBeforeSelectionChange, setSelectedChapter, setSelectedScene]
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
    },
    [
      flushBeforeSelectionChange,
      getManuscript,
      setSelectedChapter,
      setSelectedScene,
      setContentSilent,
      setHasUnsavedChanges,
    ]
  );

  const inspectScene = useCallback(
    async (chapterIdx, sceneIdx) => {
      await flushBeforeSelectionChange();
      const manuscript = getManuscript();
      const scene = manuscript[chapterIdx]?.scenes?.[sceneIdx];
      if (!scene) return;

      setSelectedChapter(null);
      setSelectedScene({ chapterIdx, sceneIdx });
      setContentSilent(scene.content || "");
      setHasUnsavedChanges(false);
    },
    [
      flushBeforeSelectionChange,
      getManuscript,
      setSelectedChapter,
      setSelectedScene,
      setContentSilent,
      setHasUnsavedChanges,
    ]
  );

  const saveSceneContent = useCallback(async () => {
    if (!selectedScene || !currentDoc) return;
    const currentContent = propContent ?? contentRef?.current ?? useDocumentStore.getState().content;
    await updateSceneMetadata(selectedScene.chapterIdx, selectedScene.sceneIdx, {
      content: currentContent,
    });
  }, [propContent, contentRef, currentDoc, selectedScene, updateSceneMetadata]);

  return {
    selectChapter,
    selectScene,
    inspectScene,
    saveSceneContent,
  };
};

export default useWriterSelection;
