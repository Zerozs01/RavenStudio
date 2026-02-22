import { useCallback } from "react";
import { createExportModalPayload, exportResearchItems } from "./contextActionUtils";

const useResearchContextExportActions = ({
  ipcRenderer,
  contextMenu,
  getSelectedItems,
  clearSelection,
  exportModal,
  setExportModal,
  resetExportModal,
  closeContextMenu,
  refreshResearchState,
  canBatchExportFromContext,
}) => {
  const handleExportFolder = useCallback(() => {
    if (!contextMenu.target) {
      closeContextMenu();
      return;
    }

    setExportModal(createExportModalPayload([contextMenu.target]));
    closeContextMenu();
  }, [closeContextMenu, contextMenu.target, setExportModal]);

  const handleExportSelected = useCallback(() => {
    const items = getSelectedItems();
    if (items.length === 0) return;

    setExportModal(createExportModalPayload(items));
    closeContextMenu();
  }, [closeContextMenu, getSelectedItems, setExportModal]);

  const handleExportFile = useCallback(() => {
    if (!contextMenu.target) {
      closeContextMenu();
      return;
    }

    if (canBatchExportFromContext()) {
      handleExportSelected();
      return;
    }

    setExportModal(createExportModalPayload([contextMenu.target]));
    closeContextMenu();
  }, [
    canBatchExportFromContext,
    closeContextMenu,
    contextMenu.target,
    handleExportSelected,
    setExportModal,
  ]);

  const performExport = useCallback(
    async (withTags) => {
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
    },
    [
      clearSelection,
      exportModal.items,
      ipcRenderer,
      refreshResearchState,
      resetExportModal,
    ]
  );

  return {
    handleExportFolder,
    handleExportSelected,
    handleExportFile,
    performExport,
  };
};

export default useResearchContextExportActions;
