import { useEffect } from "react";
import { RESEARCH_FOLDER_COLORS } from "../utils/researchModalDefaults";
import useResearchContextModals from "./research-context/useResearchContextModals";
import {
  EMPTY_RESEARCH_CONTEXT_MENU,
  buildFolderStats,
  buildRenamedPath,
  createExportModalPayload,
  exportResearchItems,
  saveResearchMetaPatch,
} from "./research-context/contextActionUtils";

export const useResearchContextActions = ({
  ipcRenderer,
  saveToVault,
  loadVault,
  loadFiles,
  notifyVaultChange,
  contextMenu,
  setContextMenu,
  selectedIds,
  getSelectedItems,
  clearSelection,
}) => {
  const {
    renameModal,
    setRenameModal,
    resetRenameModal,
    fileRenameModal,
    setFileRenameModal,
    resetFileRenameModal,
    propertiesModal,
    setPropertiesModal,
    subFolderModal,
    setSubFolderModal,
    resetSubFolderModal,
    tagEditorModal,
    setTagEditorModal,
    resetTagEditorModal,
    colorPickerModal,
    setColorPickerModal,
    resetColorPickerModal,
    exportModal,
    setExportModal,
    resetExportModal,
  } = useResearchContextModals();

  const closeContextMenu = () => setContextMenu(EMPTY_RESEARCH_CONTEXT_MENU);
  const refreshResearchState = () => {
    loadFiles();
    notifyVaultChange();
  };

  useEffect(() => {
    const handleClick = () => closeContextMenu();
    if (!contextMenu.visible) return undefined;

    window.addEventListener("click", handleClick);
    window.addEventListener("contextmenu", handleClick);
    return () => {
      window.removeEventListener("click", handleClick);
      window.removeEventListener("contextmenu", handleClick);
    };
  }, [contextMenu.visible]);

  const openRenameModal = () => {
    if (contextMenu.target) {
      setRenameModal({
        visible: true,
        folder: contextMenu.target,
        newName: contextMenu.target.name,
      });
    }
    closeContextMenu();
  };

  const handleRename = async () => {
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
  };

  const openFileRenameModal = async () => {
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
  };

  const handleFileRename = async () => {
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
  };

  const handleNewSubFolder = () => {
    if (!contextMenu.target) return;
    setSubFolderModal({
      visible: true,
      parentFolder: contextMenu.target,
      name: "",
    });
    closeContextMenu();
  };

  const confirmNewSubFolder = async () => {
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
  };

  const openPropertiesModal = () => {
    if (!contextMenu.target) return;

    const folder = contextMenu.target;
    setPropertiesModal({ visible: true, folder, stats: buildFolderStats(folder) });
    closeContextMenu();
  };

  const handleDeleteFolder = async () => {
    if (!contextMenu.target) return;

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
  };

  const handleExportFolder = () => {
    if (!contextMenu.target) {
      closeContextMenu();
      return;
    }

    setExportModal(createExportModalPayload([contextMenu.target]));
    closeContextMenu();
  };

  const handleExportSelected = () => {
    const items = getSelectedItems();
    if (items.length === 0) return;

    setExportModal(createExportModalPayload(items));
    closeContextMenu();
  };

  const handleExportFile = () => {
    if (!contextMenu.target) {
      closeContextMenu();
      return;
    }

    if (selectedIds.has(contextMenu.target.id) && selectedIds.size > 1) {
      handleExportSelected();
      return;
    }

    setExportModal(createExportModalPayload([contextMenu.target]));
    closeContextMenu();
  };

  const performExport = async (withTags) => {
    if (exportModal.items.length === 0) {
      resetExportModal();
      return;
    }

    const destination = await ipcRenderer.invoke("dialog:openDirectory");
    if (!destination) {
      resetExportModal();
      return;
    }

    const itemsToExport = exportModal.items;
    resetExportModal();

    try {
      const exportedIds = await exportResearchItems({
        ipcRenderer,
        items: itemsToExport,
        destination,
        withTags,
      });

      if (exportedIds.length > 0) {
        refreshResearchState();
        clearSelection();
      }
    } catch (err) {
      console.error("Bulk export error:", err);
    }
  };

  const handleCreateTag = async (tagData) => {
    const newTag = {
      ...tagData,
      id: `tag_${Date.now()}`,
    };
    await saveToVault("tags", newTag);
    await loadVault();
    return newTag;
  };

  const openTagEditor = () => {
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
  };

  const saveFileTags = async () => {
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
  };

  const openColorPicker = () => {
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
  };

  const saveFolderColor = async (color) => {
    if (!colorPickerModal.folder) return;

    const folder = colorPickerModal.folder;
    await saveResearchMetaPatch({
      ipcRenderer,
      itemPath: folder.id,
      patch: { color },
    });

    resetColorPickerModal();
    refreshResearchState();
  };

  return {
    renameModal,
    setRenameModal,
    fileRenameModal,
    setFileRenameModal,
    propertiesModal,
    setPropertiesModal,
    subFolderModal,
    setSubFolderModal,
    tagEditorModal,
    setTagEditorModal,
    colorPickerModal,
    setColorPickerModal,
    exportModal,
    setExportModal,
    closeContextMenu,
    openRenameModal,
    handleRename,
    openFileRenameModal,
    handleFileRename,
    handleNewSubFolder,
    confirmNewSubFolder,
    openPropertiesModal,
    handleDeleteFolder,
    handleExportFolder,
    handleExportFile,
    handleExportSelected,
    performExport,
    handleCreateTag,
    openTagEditor,
    saveFileTags,
    openColorPicker,
    saveFolderColor,
    folderColors: RESEARCH_FOLDER_COLORS,
  };
};

export default useResearchContextActions;
