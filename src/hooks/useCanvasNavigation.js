/** @format */

import { debugLog } from "../utils/debug";

export const useCanvasNavigation = ({
  openDocument,
  setSelectedChapter,
  setSelectedScene,
  setContentSilent,
  setHasUnsavedChanges,
  setViewMode,
  setActiveTab,
}) => {
  const navigateToSceneFromCanvas = async (docId, chapterIdx, sceneIdx) => {
    try {
      debugLog("🎯 Canvas navigation:", { docId, chapterIdx, sceneIdx });
      const fullDoc = await openDocument({ id: docId });
      if (!fullDoc) {
        console.error("Document not found:", docId);
        return false;
      }

      const scene = fullDoc.manuscript?.[chapterIdx]?.scenes?.[sceneIdx];
      if (scene) {
        setSelectedChapter(null);
        setSelectedScene({ chapterIdx, sceneIdx });
        setContentSilent(scene.content || "");
        setHasUnsavedChanges(false);
        setViewMode("document");
        debugLog(
          "✅ Scene loaded:",
          scene.title,
          "content length:",
          (scene.content || "").length,
        );
      } else {
        console.warn("Scene not found at:", chapterIdx, sceneIdx);
      }

      setActiveTab("writing");
      return true;
    } catch (err) {
      console.error("Failed to navigate:", err);
      return false;
    }
  };

  return { navigateToSceneFromCanvas };
};
