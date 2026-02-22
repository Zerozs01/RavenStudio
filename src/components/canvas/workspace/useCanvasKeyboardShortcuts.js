import { useEffect } from "react";

const useCanvasKeyboardShortcuts = ({
  deleteSelectedNodes,
  handleSave,
  handleUndo,
  handleRedo,
  editingEdge,
  clearEditingEdge,
}) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Delete" || e.key === "Backspace") {
        if (!editingEdge) deleteSelectedNodes();
      }

      if (e.ctrlKey && e.key === "s") {
        e.preventDefault();
        handleSave();
      }

      if (e.ctrlKey && e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      }

      if ((e.ctrlKey && e.key === "y") || (e.ctrlKey && e.shiftKey && e.key === "z")) {
        e.preventDefault();
        handleRedo();
      }

      if (e.key === "Escape") {
        clearEditingEdge();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [
    clearEditingEdge,
    deleteSelectedNodes,
    editingEdge,
    handleRedo,
    handleSave,
    handleUndo,
  ]);
};

export default useCanvasKeyboardShortcuts;
