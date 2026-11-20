import { useCallback, useEffect, useRef, useState } from "react";
import { useDocumentStore } from "../stores";

export const useManualDocumentSave = ({
  selectedScene,
  content: propContent,
  updateDocumentById,
  setLastSavedContent,
  setHasUnsavedChanges,
}) => {
  const currentDoc = useDocumentStore((state) => state.currentDoc);
  const [saveStatus, setSaveStatus] = useState(null);
  const statusTimerRef = useRef(null);

  useEffect(
    () => () => {
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    },
    []
  );

  const saveCurrentDoc = useCallback(async () => {
    if (!currentDoc) return;

    const content = propContent ?? useDocumentStore.getState().content ?? "";
    setSaveStatus("saving");
    try {
      const hasSelectedScene =
        selectedScene &&
        currentDoc?.manuscript?.[selectedScene.chapterIdx]?.scenes?.[
          selectedScene.sceneIdx
        ];

      if (hasSelectedScene) {
        const { chapterIdx, sceneIdx } = selectedScene;
        await updateDocumentById(currentDoc.id, (fullDoc) => {
          const manuscript = [...(fullDoc.manuscript || [])];
          if (manuscript[chapterIdx]?.scenes?.[sceneIdx]) {
            manuscript[chapterIdx].scenes[sceneIdx] = {
              ...manuscript[chapterIdx].scenes[sceneIdx],
              content,
            };
          }

          return {
            ...fullDoc,
            manuscript,
            updatedAt: new Date().toISOString(),
          };
        });
        setLastSavedContent(content);
      } else {
        await updateDocumentById(currentDoc.id, (fullDoc) => ({
          ...fullDoc,
          content,
          updatedAt: new Date().toISOString(),
        }));
        setLastSavedContent(content);
      }

      setHasUnsavedChanges(false);
      setSaveStatus("success");
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
      statusTimerRef.current = setTimeout(() => setSaveStatus(null), 2000);
    } catch (err) {
      console.error("Save failed:", err);
      setSaveStatus("error");
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
      statusTimerRef.current = setTimeout(() => setSaveStatus(null), 3000);
    }
  }, [
    propContent,
    currentDoc,
    selectedScene,
    setHasUnsavedChanges,
    setLastSavedContent,
    updateDocumentById,
  ]);

  return { saveStatus, saveCurrentDoc };
};

export default useManualDocumentSave;
