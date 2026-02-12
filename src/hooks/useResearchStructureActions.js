import { useState } from "react";

export const useResearchStructureActions = ({
  ipcRenderer,
  currentPath,
  setCurrentPath,
  loadFiles,
  notifyVaultChange,
  setContextMenu,
}) => {
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");

  const handleNewFolderClick = () => {
    setNewFolderName("");
    setShowFolderModal(true);
  };

  const confirmNewFolder = async () => {
    if (!newFolderName.trim()) return;

    const pathString = currentPath.map((folder) => folder.name).join("/");
    const finalPath = pathString ? `${pathString}/${newFolderName.trim()}` : newFolderName.trim();

    await ipcRenderer.invoke("vault:save", {
      category: "research",
      id: finalPath,
      data: { isFolder: true },
    });

    setShowFolderModal(false);
    loadFiles();
  };

  const handleDelete = async (e, item) => {
    if (e) e.stopPropagation();

    const confirmed = await ipcRenderer.invoke("dialog:confirm", {
      message: `Move '${item.name}' to Trash?\n\n(You can restore it later from Trash)`,
    });

    if (!confirmed) return;

    const result = await ipcRenderer.invoke("vault:moveToTrash", { itemPath: item.id });
    if (result.success) {
      loadFiles();
      notifyVaultChange();
    } else {
      console.error("Failed to move to trash:", result.error);
    }
  };

  const enterFolder = (folder) => {
    setCurrentPath([...currentPath, { name: folder.name, id: folder.id }]);
  };

  const navigateUp = (index) => {
    if (index === -1) {
      setCurrentPath([]);
      return;
    }
    setCurrentPath(currentPath.slice(0, index + 1));
  };

  const handleContextMenu = (e, item) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      target: item,
      targetType: item.type,
    });
  };

  return {
    showFolderModal,
    setShowFolderModal,
    newFolderName,
    setNewFolderName,
    handleNewFolderClick,
    confirmNewFolder,
    handleDelete,
    enterFolder,
    navigateUp,
    handleContextMenu,
  };
};

export default useResearchStructureActions;
