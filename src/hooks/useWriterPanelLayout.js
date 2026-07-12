import { useEffect, useState } from "react";
import { useResizablePanel } from "./useResizablePanel";

const NOTES_HEIGHT_STORAGE_KEY = "raven-notes-panel-height";
const NOTES_HEIGHT_LAYOUT_V2_KEY = "raven-notes-panel-height-layout-v2";

export const useWriterPanelLayout = () => {
  const [rightSidebarWidth, setRightSidebarWidth] = useState(() => {
    try {
      const saved = localStorage.getItem("raven-right-sidebar-width-v3");
      return saved ? parseInt(saved, 10) : 280;
    } catch {
      return 280;
    }
  });

  const [notesPanelHeight, setNotesPanelHeight] = useState(() => {
    try {
      const saved = localStorage.getItem(NOTES_HEIGHT_STORAGE_KEY);
      const parsed = saved ? parseInt(saved, 10) : 150;
      const hasMigrated = localStorage.getItem(NOTES_HEIGHT_LAYOUT_V2_KEY) === "true";

      if (hasMigrated) return parsed;

      return Math.round(parsed * 1.05);
    } catch {
      return 158;
    }
  });

  useEffect(() => {
    localStorage.setItem("raven-right-sidebar-width-v3", String(rightSidebarWidth));
  }, [rightSidebarWidth]);

  useEffect(() => {
    localStorage.setItem(NOTES_HEIGHT_STORAGE_KEY, String(notesPanelHeight));
    localStorage.setItem(NOTES_HEIGHT_LAYOUT_V2_KEY, "true");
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
