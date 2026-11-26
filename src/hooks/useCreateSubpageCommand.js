import { useEffect } from "react";
import { useDocumentStore } from "../stores";
import { getIpcRenderer, isTauri } from "../utils/electronBridge";

/**
 * Handles `/page` and `/database` slash commands by creating Knowledge Graph nodes
 * in SQLite (`knowledge_nodes`) and linking them to the current document/scene.
 */
export const useCreateSubpageCommand = ({
  editorRef,
  saveVaultItem,
  loadVault,
}) => {
  const currentDoc = useDocumentStore((state) => state.currentDoc);

  useEffect(() => {
    const createKnowledgeNode = async (nodeType) => {
      if (!currentDoc) return;
      const ipc = getIpcRenderer();

      if (ipc && isTauri()) {
        const defaultTitle =
          nodeType === "database" ? "Untitled Database" : "Untitled Page";
        const res = await ipc.invoke("knowledge:create", {
          projectId: currentDoc.id,
          parentId: null,
          nodeType,
          title: defaultTitle,
          icon: nodeType === "database" ? "🗂️" : "📄",
          updatedBy: "user",
        });

        const node = res?.node;
        if (node?.id) {
          await ipc.invoke("crosslink:upsert", {
            sourceType: "scene",
            sourceId: currentDoc.id,
            targetType: "node",
            targetId: node.id,
            linkLabel: node.title,
          });

          if (editorRef) {
            const prefix = nodeType === "database" ? "🗂️" : "📄";
            editorRef
              .chain()
              .focus()
              .insertContent(`${prefix} [[${node.title}]] `)
              .run();
          }

          window.dispatchEvent(
            new CustomEvent("raven:open-knowledge-node", {
              detail: { nodeId: node.id },
            })
          );
          return;
        }
      }

      // Legacy fallback when not running in Tauri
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
      await saveVaultItem?.("documents", newPageId, newPage);
      await loadVault?.();
      if (editorRef) {
        editorRef.chain().focus().insertContent(`📄 ${newPage.title} `).run();
      }
    };

    const handleCreateSubpage = () => createKnowledgeNode("page");
    const handleCreateDatabase = () => createKnowledgeNode("database");

    window.addEventListener("raven:create-subpage", handleCreateSubpage);
    window.addEventListener("raven:create-database", handleCreateDatabase);
    return () => {
      window.removeEventListener("raven:create-subpage", handleCreateSubpage);
      window.removeEventListener("raven:create-database", handleCreateDatabase);
    };
  }, [currentDoc, editorRef, loadVault, saveVaultItem]);
};

export default useCreateSubpageCommand;
