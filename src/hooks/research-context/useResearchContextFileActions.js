import { useCallback } from "react";
import { saveResearchMetaPatch } from "./contextActionUtils";

const useResearchContextFileActions = ({
  ipcRenderer,
  saveToVault,
  loadVault,
  contextMenu,
  selectedIds,
  setFileRenameModal,
  fileRenameModal,
  resetFileRenameModal,
  setTagEditorModal,
  tagEditorModal,
  resetTagEditorModal,
  closeContextMenu,
  refreshResearchState,
}) => {
  const openFileRenameModal = useCallback(async () => {
    if (!contextMenu.target) return;

    const meta =
      (await ipcRenderer.invoke("vault:loadResearchMeta", {
        itemPath: contextMenu.target.id,
      })) || {};
    const currentName = meta.displayName || contextMenu.target.name;

    setFileRenameModal({
      visible: true,
      file: contextMenu.target,
      newName: currentName,
    });
    closeContextMenu();
  }, [closeContextMenu, contextMenu.target, ipcRenderer, setFileRenameModal]);

  const handleFileRename = useCallback(async () => {
    if (!fileRenameModal.file || !fileRenameModal.newName.trim()) return;

    await saveResearchMetaPatch({
      ipcRenderer,
      itemPath: fileRenameModal.file.id,
      patch: {
        displayName: fileRenameModal.newName.trim(),
      },
    });

    resetFileRenameModal();
    refreshResearchState();
  }, [
    fileRenameModal.file,
    fileRenameModal.newName,
    ipcRenderer,
    refreshResearchState,
    resetFileRenameModal,
  ]);

  const handleCreateTag = useCallback(
    async (tagData) => {
      const newTag = {
        ...tagData,
        id: `tag_${Date.now()}`,
      };
      await saveToVault("tags", newTag);
      await loadVault();
      return newTag;
    },
    [loadVault, saveToVault]
  );

  const openTagEditor = useCallback(() => {
    if (!contextMenu.target) {
      closeContextMenu();
      return;
    }

    const item = contextMenu.target;
    setTagEditorModal({
      visible: true,
      file: item,
      tags: item.tags || [],
    });
    closeContextMenu();
  }, [closeContextMenu, contextMenu.target, setTagEditorModal]);

  const saveFileTags = useCallback(async () => {
    if (!tagEditorModal.file) return;

    const item = tagEditorModal.file;
    await saveResearchMetaPatch({
      ipcRenderer,
      itemPath: item.id,
      patch: {
        tags: tagEditorModal.tags,
      },
    });

    resetTagEditorModal();
    refreshResearchState();
  }, [ipcRenderer, refreshResearchState, resetTagEditorModal, tagEditorModal.file, tagEditorModal.tags]);

  const canBatchExportFromContext = useCallback(
    () => contextMenu.target && selectedIds.has(contextMenu.target.id) && selectedIds.size > 1,
    [contextMenu.target, selectedIds]
  );

  return {
    openFileRenameModal,
    handleFileRename,
    handleCreateTag,
    openTagEditor,
    saveFileTags,
    canBatchExportFromContext,
  };
};

export default useResearchContextFileActions;
