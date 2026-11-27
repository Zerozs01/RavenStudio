import { useEffect } from "react";

const useCanvasKeyboardShortcuts = ({
  deleteSelectedNodes,
  groupSelectedNodes,
  ungroupSelectedNodes,
  handleSave,
  handleUndo,
  handleRedo,
  editingEdge,
  clearEditingEdge,
  activeTool = "select",
  setActiveTool,
  toggleCanvasMode,
}) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      // 1) Guard: Don't trigger single-key tool switching if user is typing in any text editor
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      const isInputFocused =
        activeTag === "input" ||
        activeTag === "textarea" ||
        document.activeElement?.isContentEditable ||
        Boolean(document.activeElement?.closest(".tiptap"));

      const isMod = e.ctrlKey || e.metaKey;
      const keyLower = e.key.toLowerCase();
      const isKey = (char, code) => keyLower === char || e.code === code;

      if (isInputFocused) {
        // Only allow standard save inside input
        if (isMod && isKey("s", "KeyS")) {
          e.preventDefault();
          handleSave();
        }
        return;
      }

      // 2) Single-Key Tool Switching (Figma style)
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        const key = e.key.toLowerCase();
        switch (key) {
          case "v":
            setActiveTool?.("select");
            break;
          case "h":
            setActiveTool?.("hand");
            break;
          case "k":
            setActiveTool?.("scale");
            break;
          case "f":
            setActiveTool?.("frame");
            break;
          case "r":
            setActiveTool?.("shape_rect");
            break;
          case "o":
            setActiveTool?.("shape_circle");
            break;
          case "l":
            setActiveTool?.(e.shiftKey ? "shape_arrow" : "shape_line");
            break;
          case "p":
            setActiveTool?.("draw");
            break;
          case "t":
            if (!e.shiftKey) setActiveTool?.("text");
            break;
          case "e":
            setActiveTool?.("entity");
            break;
          case "n":
            setActiveTool?.("note");
            break;
          case "tab":
            e.preventDefault();
            toggleCanvasMode?.();
            break;
          default:
            break;
        }
      }

      // 3) Combined Shortcuts
      if (e.shiftKey && e.key.toLowerCase() === "t") {
        e.preventDefault();
        setActiveTool?.("template");
      }

      if (e.key === "Delete" || e.key === "Backspace") {
        if (!editingEdge) deleteSelectedNodes();
      }

      if (isMod && isKey("s", "KeyS")) {
        e.preventDefault();
        handleSave();
      }

      if (isMod && isKey("z", "KeyZ") && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      }

      if ((isMod && isKey("y", "KeyY")) || (isMod && e.shiftKey && isKey("z", "KeyZ"))) {
        e.preventDefault();
        handleRedo();
      }

      if (isMod && isKey("g", "KeyG")) {
        e.preventDefault();
        if (e.shiftKey) {
          ungroupSelectedNodes?.();
        } else {
          groupSelectedNodes?.();
        }
      }

      if (e.key === "Escape") {
        clearEditingEdge?.();
        setActiveTool?.("select");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    clearEditingEdge,
    deleteSelectedNodes,
    groupSelectedNodes,
    ungroupSelectedNodes,
    editingEdge,
    handleRedo,
    handleSave,
    handleUndo,
    setActiveTool,
    toggleCanvasMode,
  ]);
};

export default useCanvasKeyboardShortcuts;

