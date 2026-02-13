import { useEffect } from "react";

export const useCreateSubpageCommand = ({
  currentDoc,
  editorRef,
  saveVaultItem,
  loadVault,
}) => {
  useEffect(() => {
    const handleCreateSubpage = async () => {
      if (!currentDoc) return;

      const newPageId = crypto.randomUUID();
      const newPage = {
        id: newPageId,
        title: "Untitled Page",
        content: "",
        type: "document",
        parentId: currentDoc.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await saveVaultItem("documents", newPageId, newPage);
      await loadVault();

      if (editorRef) {
        editorRef.chain().focus().insertContent(`📄 ${newPage.title} `).run();
      }
    };

    window.addEventListener("raven:create-subpage", handleCreateSubpage);
    return () => window.removeEventListener("raven:create-subpage", handleCreateSubpage);
  }, [currentDoc, editorRef, loadVault, saveVaultItem]);
};

export default useCreateSubpageCommand;
