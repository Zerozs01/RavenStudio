import { useCallback } from "react";
import { unstable_batchedUpdates } from "react-dom";

const findFirstScene = (manuscript = []) => {
  if (!Array.isArray(manuscript)) return null;

  for (let chapterIdx = 0; chapterIdx < manuscript.length; chapterIdx += 1) {
    const scenes = Array.isArray(manuscript[chapterIdx]?.scenes)
      ? manuscript[chapterIdx].scenes
      : [];
    if (scenes.length > 0) {
      return { chapterIdx, sceneIdx: 0, scene: scenes[0] };
    }
  }

  return null;
};

export const useVaultDocumentOps = ({
  currentDoc,
  flushPendingSave,
  setCurrentDoc,
  setContentSilent,
  setHasUnsavedChanges,
  setLastSavedContent,
  setSelectedScene,
  setSelectedChapter,
  setSidebarOpen,
  setActiveTab,
  getFullVaultItem,
  saveVaultItem,
  loadVault,
  setDbDocuments,
}) => {
  const openDocument = useCallback(
    async (doc) => {
      if (!doc) return;

      if (currentDoc && currentDoc.id !== doc.id && typeof flushPendingSave === "function") {
        await flushPendingSave();
      }

      const fullDoc = await getFullVaultItem("documents", doc.id);

      if (fullDoc) {
        unstable_batchedUpdates(() => {
          setCurrentDoc(fullDoc);
        const hasManuscript = Array.isArray(fullDoc.manuscript) && fullDoc.manuscript.length > 0;
        if (hasManuscript) {
          const firstScene = findFirstScene(fullDoc.manuscript);
          if (firstScene) {
            const sceneContent = firstScene.scene?.content || "";
            setSelectedScene({
              chapterIdx: firstScene.chapterIdx,
              sceneIdx: firstScene.sceneIdx,
            });
            setSelectedChapter(null);
            setContentSilent(sceneContent);
            setLastSavedContent(sceneContent);
          } else {
            setSelectedScene(null);
            setSelectedChapter(0);
            setContentSilent("");
            setLastSavedContent("");
          }
          setHasUnsavedChanges(false);
        } else {
          const restoredContent = fullDoc.content || "";
          setContentSilent(restoredContent);
          setHasUnsavedChanges(false);
          setLastSavedContent(restoredContent);
          setSelectedScene(null);
          setSelectedChapter(null);
        }
        if (typeof setSidebarOpen === "function") {
          setSidebarOpen(false);
        }
        setActiveTab("writing");
        });
        return fullDoc;
      }

      setCurrentDoc(doc);
      const hasManuscript = Array.isArray(doc.manuscript) && doc.manuscript.length > 0;
      if (hasManuscript) {
        const firstScene = findFirstScene(doc.manuscript);
        if (firstScene) {
          const sceneContent = firstScene.scene?.content || "";
          setSelectedScene({
            chapterIdx: firstScene.chapterIdx,
            sceneIdx: firstScene.sceneIdx,
          });
          setSelectedChapter(null);
          setContentSilent(sceneContent);
          setLastSavedContent(sceneContent);
        } else {
          setSelectedScene(null);
          setSelectedChapter(0);
          setContentSilent("");
          setLastSavedContent("");
        }
      } else {
        const restoredContent = doc.content || "";
        setContentSilent(restoredContent);
        setLastSavedContent(restoredContent);
        setSelectedScene(null);
        setSelectedChapter(null);
      }
      setHasUnsavedChanges(false);
      if (typeof setSidebarOpen === "function") {
        setSidebarOpen(false);
      }
      setActiveTab("writing");
      return doc;
    },
    [
      currentDoc,
      flushPendingSave,
      setCurrentDoc,
      setContentSilent,
      setHasUnsavedChanges,
      setLastSavedContent,
      setSelectedScene,
      setSelectedChapter,
      setSidebarOpen,
      setActiveTab,
      getFullVaultItem,
    ]
  );

  const updateDocumentById = useCallback(
    async (
      docId,
      patchOrUpdater,
      { refreshVault = false, syncCurrentDoc = true } = {}
    ) => {
      if (!docId) return null;

      const fullDoc = await getFullVaultItem("documents", docId);
      if (!fullDoc) return null;

      const now = new Date().toISOString();
      const nextDoc =
        typeof patchOrUpdater === "function"
          ? patchOrUpdater(fullDoc)
          : { ...fullDoc, ...(patchOrUpdater || {}) };

      if (!nextDoc) return null;

      const normalized = {
        ...nextDoc,
        id: nextDoc.id || docId,
        updatedAt: nextDoc.updatedAt || now,
      };

      await saveVaultItem("documents", docId, normalized);

      setDbDocuments((prev) =>
        prev.map((doc) =>
          String(doc.id) === String(docId)
            ? {
                ...doc,
                ...normalized,
              }
            : doc
        )
      );

      if (syncCurrentDoc && currentDoc?.id === docId) {
        setCurrentDoc(normalized);
      }

      if (refreshVault) {
        await loadVault();
      }

      return normalized;
    },
    [currentDoc?.id, getFullVaultItem, loadVault, saveVaultItem, setCurrentDoc, setDbDocuments]
  );

  return {
    openDocument,
    updateDocumentById,
  };
};

export default useVaultDocumentOps;
