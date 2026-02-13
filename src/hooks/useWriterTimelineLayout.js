import { useCallback, useEffect, useRef } from "react";

export const useWriterTimelineLayout = ({ currentDoc, setCurrentDoc, updateDocumentById }) => {
  const saveTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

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

      saveTimerRef.current = setTimeout(() => {
        updateDocumentById(
          currentDoc.id,
          (fullDoc) => ({
            ...fullDoc,
            timelineLayout: newLayout,
            updatedAt: new Date().toISOString(),
          }),
          { syncCurrentDoc: false }
        ).catch((err) => console.error("Failed to save timeline layout:", err));
      }, 300);
    },
    [currentDoc, setCurrentDoc, updateDocumentById]
  );

  return { handleTimelineLayoutChange };
};

export default useWriterTimelineLayout;
