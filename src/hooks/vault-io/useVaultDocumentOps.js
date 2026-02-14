import { useCallback } from "react";

export const useVaultDocumentOps = ({
  ipcRenderer,
  currentDoc,
  flushPendingSave,
  setCurrentDoc,
  setContentSilent,
  setHasUnsavedChanges,
  setLastSavedContent,
  setSelectedScene,
  setSelectedChapter,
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

      const fullDoc = await ipcRenderer.invoke("vault:getFullItem", {
        category: "documents",
        id: doc.id,
      });

      if (fullDoc) {
        setCurrentDoc(fullDoc);
        const hasManuscript = Array.isArray(fullDoc.manuscript) && fullDoc.manuscript.length > 0;
        if (hasManuscript) {
          setContentSilent("");
          setHasUnsavedChanges(false);
          setLastSavedContent("");
        } else {
          const restoredContent = fullDoc.content || "";
          setContentSilent(restoredContent);
          setHasUnsavedChanges(false);
          setLastSavedContent(restoredContent);
        }
        setSelectedScene(null);
        setSelectedChapter(null);
        setActiveTab("writing");
        return fullDoc;
      }

      setCurrentDoc(doc);
      const restoredContent = doc.content || "";
      setContentSilent(restoredContent);
      setHasUnsavedChanges(false);
      setLastSavedContent(restoredContent);
      setSelectedScene(null);
      setSelectedChapter(null);
      setActiveTab("writing");
      return doc;
    },
    [
      currentDoc,
      flushPendingSave,
      ipcRenderer,
      setCurrentDoc,
      setContentSilent,
      setHasUnsavedChanges,
      setLastSavedContent,
      setSelectedScene,
      setSelectedChapter,
      setActiveTab,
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
          doc.id === docId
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
