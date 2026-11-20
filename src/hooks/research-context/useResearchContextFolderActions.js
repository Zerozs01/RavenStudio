import { useCallback } from "react";
import {
  buildFolderStats,
  buildRenamedPath,
  saveResearchMetaPatch,
} from "./contextActionUtils";

const useResearchContextFolderActions = ({
  ipcRenderer,
  contextMenu,
  renameModal,
  setRenameModal,
  resetRenameModal,
  subFolderModal,
  setSubFolderModal,
  resetSubFolderModal,
  setPropertiesModal,
  colorPickerModal,
  setColorPickerModal,
  resetColorPickerModal,
  closeContextMenu,
  refreshResearchState,
  onRequestDeleteFolder,
}) => {
  const openRenameModal = useCallback(() => {
    if (contextMenu.target) {
      setRenameModal({
        visible: true,
        folder: contextMenu.target,
        newName: contextMenu.target.name,
      });
    }
    closeContextMenu();
  }, [closeContextMenu, contextMenu.target, setRenameModal]);

  const handleRename = useCallback(async () => {
    if (!renameModal.folder || !renameModal.newName.trim()) return;

    const oldPath = renameModal.folder.id;
    const newPath = buildRenamedPath(oldPath, renameModal.newName);

    await ipcRenderer.invoke("vault:move", {
      category: "research",
      oldId: oldPath,
      newId: newPath,
    });
    resetRenameModal();
    refreshResearchState();
  }, [ipcRenderer, refreshResearchState, renameModal.folder, renameModal.newName, resetRenameModal]);

  const handleNewSubFolder = useCallback(() => {
    if (!contextMenu.target) return;
    setSubFolderModal({
      visible: true,
      parentFolder: contextMenu.target,
      name: "",
    });
    closeContextMenu();
  }, [closeContextMenu, contextMenu.target, setSubFolderModal]);

  const confirmNewSubFolder = useCallback(async () => {
    if (!subFolderModal.parentFolder || !subFolderModal.name.trim()) return;

    const parentPath = subFolderModal.parentFolder.id;
    const newFolderPath = `${parentPath}/${subFolderModal.name.trim()}`;

    await ipcRenderer.invoke("vault:save", {
      category: "research",
      id: newFolderPath,
      data: { isFolder: true },
    });

    resetSubFolderModal();
    refreshResearchState();
  }, [
    ipcRenderer,
    refreshResearchState,
    resetSubFolderModal,
    subFolderModal.name,
    subFolderModal.parentFolder,
  ]);

  const openPropertiesModal = useCallback(() => {
    if (!contextMenu.target) return;

    const folder = contextMenu.target;
    setPropertiesModal({ visible: true, folder, stats: buildFolderStats(folder) });
    closeContextMenu();
  }, [closeContextMenu, contextMenu.target, setPropertiesModal]);

  const handleDeleteFolder = useCallback(async () => {
    if (!contextMenu.target) return;

    if (onRequestDeleteFolder) {
      onRequestDeleteFolder(contextMenu.target);
      closeContextMenu();
      return;
    }

    const confirmed = await ipcRenderer.invoke("dialog:confirm", {
      message: `Move folder "${contextMenu.target.name}" to Trash?\n\n(All contents will be moved. You can restore it later.)`,
    });

    if (confirmed) {
      const result = await ipcRenderer.invoke("vault:moveToTrash", {
        itemPath: contextMenu.target.id,
      });
      if (result.success) {
        refreshResearchState();
      } else {
        console.error("Failed to move folder to trash:", result.error);
      }
    }
    closeContextMenu();
  }, [
    closeContextMenu,
    contextMenu.target,
    ipcRenderer,
    onRequestDeleteFolder,
    refreshResearchState,
  ]);

  const openColorPicker = useCallback(() => {
    if (!contextMenu.target || contextMenu.targetType !== "folder") {
      closeContextMenu();
      return;
    }

    setColorPickerModal({
      visible: true,
      folder: contextMenu.target,
      color: contextMenu.target.color || null,
    });
    closeContextMenu();
  }, [closeContextMenu, contextMenu.target, contextMenu.targetType, setColorPickerModal]);

  const saveFolderColor = useCallback(
    async (color) => {
      if (!colorPickerModal.folder) return;

      const folder = colorPickerModal.folder;
      await saveResearchMetaPatch({
        ipcRenderer,
        itemPath: folder.id,
        patch: { color },
      });

      resetColorPickerModal();
      refreshResearchState();
    },
    [colorPickerModal.folder, ipcRenderer, refreshResearchState, resetColorPickerModal]
  );

  return {
    openRenameModal,
    handleRename,
    handleNewSubFolder,
    confirmNewSubFolder,
    openPropertiesModal,
    handleDeleteFolder,
    openColorPicker,
    saveFolderColor,
  };
};

export default useResearchContextFolderActions;
