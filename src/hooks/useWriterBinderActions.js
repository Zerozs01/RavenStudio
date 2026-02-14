import { useCallback } from "react";

export const useWriterBinderActions = ({
  getManuscriptAction,
  getSelectedSceneObjAction,
  addChapterAction,
  addSceneAction,
  renameChapterAction,
  renameSceneAction,
  moveChapterAction,
  moveSceneAction,
  restoreFromProjectTrashAction,
  deleteFromProjectTrashAction,
  updateSceneMetadataAction,
  removeFromProjectAction,
  removePlaceFromProjectAction,
  exportPlaceToGlobalAction,
  hasGlobalBackup,
  hasGlobalPlaceBackup,
  canExportPlace,
  currentDoc,
  setResearchBrowserModal,
  updateDocumentById,
}) => {
  const getManuscript = useCallback(() => getManuscriptAction(), [getManuscriptAction]);

  const getSelectedSceneObj = useCallback(
    () => getSelectedSceneObjAction(),
    [getSelectedSceneObjAction]
  );

  const addChapter = useCallback(() => addChapterAction(), [addChapterAction]);

  const addScene = useCallback((chapterIdx) => addSceneAction(chapterIdx), [addSceneAction]);

  const renameChapter = useCallback(
    (chapterIdx, newTitle) => renameChapterAction(chapterIdx, newTitle),
    [renameChapterAction]
  );

  const renameScene = useCallback(
    (chapterIdx, sceneIdx, newTitle) => renameSceneAction(chapterIdx, sceneIdx, newTitle),
    [renameSceneAction]
  );

  const moveChapter = useCallback((fromIdx, toIdx) => moveChapterAction(fromIdx, toIdx), [
    moveChapterAction,
  ]);

  const moveScene = useCallback(
    (fromChapterIdx, fromSceneIdx, toChapterIdx, toSceneIdx) =>
      moveSceneAction(fromChapterIdx, fromSceneIdx, toChapterIdx, toSceneIdx),
    [moveSceneAction]
  );

  const restoreFromProjectTrash = useCallback(
    (trashItem) => restoreFromProjectTrashAction(trashItem),
    [restoreFromProjectTrashAction]
  );

  const deleteFromProjectTrash = useCallback(
    (trashItem) => deleteFromProjectTrashAction(trashItem),
    [deleteFromProjectTrashAction]
  );

  const updateSceneMetadata = useCallback(
    (chapterIdx, sceneIdx, updates) => updateSceneMetadataAction(chapterIdx, sceneIdx, updates),
    [updateSceneMetadataAction]
  );

  const removeFromProject = useCallback((charId) => removeFromProjectAction(charId), [
    removeFromProjectAction,
  ]);

  const removePlaceFromProject = useCallback((placeId) => removePlaceFromProjectAction(placeId), [
    removePlaceFromProjectAction,
  ]);

  const exportPlaceToGlobal = useCallback((place) => exportPlaceToGlobalAction(place), [
    exportPlaceToGlobalAction,
  ]);

  const hasGlobalBackupMemo = useCallback((char) => hasGlobalBackup(char), [hasGlobalBackup]);

  const hasGlobalPlaceBackupMemo = useCallback(
    (place) => hasGlobalPlaceBackup(place),
    [hasGlobalPlaceBackup]
  );

  const canExportPlaceMemo = useCallback((place) => canExportPlace(place), [canExportPlace]);

  const handleAddResearch = useCallback(() => {
    if (!currentDoc || !setResearchBrowserModal) return;

    setResearchBrowserModal({
      isOpen: true,
      mode: "project",
      insertCallback: async (payload, imageName, item) => {
        if (!currentDoc) return;

        const normalizeItem = (raw, fallbackName) => {
          const name = raw?.name || raw?.title || fallbackName || "Research Image";
          const url = raw?.url || raw?.path || (typeof raw === "string" ? raw : null);
          return {
            id: `res_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            name,
            url: url && url.startsWith("http") ? url : null,
            path: url && !url.startsWith("http") ? url : raw?.path || null,
            createdAt: new Date().toISOString(),
          };
        };

        let newItems = [];
        if (payload && payload.type === "folder" && Array.isArray(payload.items)) {
          newItems = payload.items.map((entry) => normalizeItem(entry));
        } else if (payload) {
          newItems = [normalizeItem({ ...item, url: payload }, imageName)];
        }

        if (newItems.length === 0) return;

        await updateDocumentById(currentDoc.id, (fullDoc) => ({
          ...fullDoc,
          research: [...(fullDoc.research || []), ...newItems],
          updatedAt: new Date().toISOString(),
        }));
      },
    });
  }, [currentDoc, setResearchBrowserModal, updateDocumentById]);

  return {
    getManuscript,
    getSelectedSceneObj,
    addChapter,
    addScene,
    renameChapter,
    renameScene,
    moveChapter,
    moveScene,
    restoreFromProjectTrash,
    deleteFromProjectTrash,
    updateSceneMetadata,
    removeFromProject,
    removePlaceFromProject,
    exportPlaceToGlobal,
    hasGlobalBackupMemo,
    hasGlobalPlaceBackupMemo,
    canExportPlaceMemo,
    handleAddResearch,
  };
};

export default useWriterBinderActions;
