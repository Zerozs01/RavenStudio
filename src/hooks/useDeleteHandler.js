/** @format */

export const useDeleteHandler = ({
  requestDeleteAction,
  deleteConfirm,
  setDeleteConfirm,
}) => {
  const requestDelete = async (type, chapterIdx, sceneIdx = null) => {
    setDeleteConfirm({ show: false, type, chapterIdx, sceneIdx });
    await requestDeleteAction(type, chapterIdx, sceneIdx);
  };

  const confirmDelete = async () => {
    const { type, chapterIdx, sceneIdx } = deleteConfirm;
    await requestDeleteAction(type, chapterIdx, sceneIdx);
    setDeleteConfirm({
      show: false,
      type: null,
      chapterIdx: null,
      sceneIdx: null,
    });
  };

  const deleteChapter = async (chapterIdx) => {
    requestDelete("chapter", chapterIdx);
  };

  const deleteScene = async (chapterIdx, sceneIdx) => {
    requestDelete("scene", chapterIdx, sceneIdx);
  };

  return { requestDelete, confirmDelete, deleteChapter, deleteScene };
};
