import { useEffect, useState } from "react";
import { useResizablePanel } from "./useResizablePanel";

export const useWriterPanelLayout = () => {
  const [rightSidebarWidth, setRightSidebarWidth] = useState(() => {
    try {
      const saved = localStorage.getItem("raven-right-sidebar-width");
      return saved ? parseInt(saved, 10) : 450;
    } catch {
      return 450;
    }
  });

  const [notesPanelHeight, setNotesPanelHeight] = useState(() => {
    try {
      const saved = localStorage.getItem("raven-notes-panel-height");
      return saved ? parseInt(saved, 10) : 150;
    } catch {
      return 150;
    }
  });

  useEffect(() => {
    localStorage.setItem("raven-right-sidebar-width", String(rightSidebarWidth));
  }, [rightSidebarWidth]);

  useEffect(() => {
    localStorage.setItem("raven-notes-panel-height", String(notesPanelHeight));
  }, [notesPanelHeight]);

  const rightSidebarResize = useResizablePanel({
    axis: "x",
    min: 200,
    max: 600,
    size: rightSidebarWidth,
    onResize: setRightSidebarWidth,
    cursor: "col-resize",
  });

  const notesResize = useResizablePanel({
    axis: "y",
    min: 80,
    max: 400,
    size: notesPanelHeight,
    onResize: setNotesPanelHeight,
    cursor: "ns-resize",
  });

  return {
    rightSidebarWidth,
    notesPanelHeight,
    rightSidebarResize,
    notesResize,
  };
};

export default useWriterPanelLayout;
