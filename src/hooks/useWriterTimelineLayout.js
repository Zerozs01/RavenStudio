import { useCallback, useEffect, useRef } from "react";
import { useDocumentStore } from "../stores";

export const useWriterTimelineLayout = ({ currentDoc, updateDocumentById }) => {
  const saveTimerRef = useRef(null);
  const pendingTimelineSaveRef = useRef(null);
  const setCurrentDoc = useDocumentStore((state) => state.setCurrentDoc);

  const flushPendingTimelineLayoutSave = useCallback(async () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    const pendingSave = pendingTimelineSaveRef.current;
    if (!pendingSave) {
      return;
    }

    pendingTimelineSaveRef.current = null;

    try {
      await updateDocumentById(
        pendingSave.docId,
        (fullDoc) => ({
          ...fullDoc,
          timelineLayout: pendingSave.layout,
          updatedAt: new Date().toISOString(),
        }),
        { syncCurrentDoc: false }
      );
    } catch (err) {
      console.error("Failed to save timeline layout:", err);
    }
  }, [updateDocumentById]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }

    const handleFlushRequest = (event) => {
      const registerFlush = event?.detail?.registerFlush;
      if (typeof registerFlush !== "function") {
        return;
      }
      if (!pendingTimelineSaveRef.current) {
        return;
      }

      registerFlush(flushPendingTimelineLayoutSave());
    };

    window.addEventListener("raven:flush-pending-saves", handleFlushRequest);
    return () => {
      window.removeEventListener("raven:flush-pending-saves", handleFlushRequest);
    };
  }, [flushPendingTimelineLayoutSave]);

  useEffect(() => {
    return () => {
      void flushPendingTimelineLayoutSave();
    };
  }, [flushPendingTimelineLayoutSave]);

  const handleTimelineLayoutChange = useCallback(
    (newLayout) => {
      if (!currentDoc) return;

      const updated = {
        ...currentDoc,
        timelineLayout: newLayout,
        updatedAt: new Date().toISOString(),
      };
      setCurrentDoc(updated);

      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }

      pendingTimelineSaveRef.current = {
        docId: currentDoc.id,
        layout: newLayout,
      };

      saveTimerRef.current = setTimeout(() => {
        void flushPendingTimelineLayoutSave();
      }, 300);
    },
    [currentDoc, flushPendingTimelineLayoutSave, setCurrentDoc]
  );

  return { handleTimelineLayoutChange };
};

export default useWriterTimelineLayout;
