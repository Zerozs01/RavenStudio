import { useCallback } from "react";
import { restoreTrashItemToManuscript } from "./trashUtils";

export const useVaultTrashOps = ({
  currentDoc,
  setCurrentDoc,
  getFullVaultItem,
  saveVaultItem,
  loadVault,
}) => {
  const getAllProjectsTrash = useCallback((docs = []) => {
    const result = [];
    for (const doc of docs) {
      if (!doc?.id) continue;
      if (!Array.isArray(doc.trash) || doc.trash.length === 0) continue;
      if (doc.isTrashed || doc.isTrashed === "true") continue;
      result.push({
        projectId: doc.id,
        projectTitle: doc.title,
        projectIcon: doc.icon || "📄",
        trashItems: doc.trash,
      });
    }
    return result;
  }, []);

  const restoreFromMainTrash = useCallback(
    async (projectId, trashItemId) => {
      const fullProject = await getFullVaultItem("documents", projectId);
      if (!fullProject) return null;

      const manuscript = Array.isArray(fullProject.manuscript)
        ? [...fullProject.manuscript]
        : [];
      const projectTrash = Array.isArray(fullProject.trash) ? [...fullProject.trash] : [];
      const trashIdx = projectTrash.findIndex((item) => item.id === trashItemId);
      if (trashIdx === -1) return null;

      const [trashItem] = projectTrash.splice(trashIdx, 1);
      restoreTrashItemToManuscript(manuscript, trashItem);

      const updatedDoc = {
        ...fullProject,
        manuscript,
        trash: projectTrash,
        updatedAt: new Date().toISOString(),
      };

      await saveVaultItem("documents", projectId, updatedDoc);
      if (currentDoc?.id === projectId) {
        setCurrentDoc(updatedDoc);
      }
      await loadVault();
      return updatedDoc;
    },
    [currentDoc?.id, getFullVaultItem, loadVault, saveVaultItem, setCurrentDoc]
  );

  const restoreAllFromProject = useCallback(
    async (projectId) => {
      const fullProject = await getFullVaultItem("documents", projectId);
      if (!fullProject) return null;

      const manuscript = Array.isArray(fullProject.manuscript)
        ? [...fullProject.manuscript]
        : [];
      const projectTrash = Array.isArray(fullProject.trash) ? [...fullProject.trash] : [];
      if (projectTrash.length === 0) return null;

      for (const trashItem of projectTrash) {
        restoreTrashItemToManuscript(manuscript, trashItem);
      }

      const updatedDoc = {
        ...fullProject,
        manuscript,
        trash: [],
        updatedAt: new Date().toISOString(),
      };

      await saveVaultItem("documents", projectId, updatedDoc);
      if (currentDoc?.id === projectId) {
        setCurrentDoc(updatedDoc);
      }
      await loadVault();
      return updatedDoc;
    },
    [currentDoc?.id, getFullVaultItem, loadVault, saveVaultItem, setCurrentDoc]
  );

  const deleteFromMainTrash = useCallback(
    async (projectId, trashItemId) => {
      const fullProject = await getFullVaultItem("documents", projectId);
      if (!fullProject) return null;

      const projectTrash = Array.isArray(fullProject.trash) ? [...fullProject.trash] : [];
      const filteredTrash = projectTrash.filter((item) => item.id !== trashItemId);
      if (filteredTrash.length === projectTrash.length) return null;

      const updatedDoc = {
        ...fullProject,
        trash: filteredTrash,
        updatedAt: new Date().toISOString(),
      };

      await saveVaultItem("documents", projectId, updatedDoc);
      if (currentDoc?.id === projectId) {
        setCurrentDoc(updatedDoc);
      }
      await loadVault();
      return updatedDoc;
    },
    [currentDoc?.id, getFullVaultItem, loadVault, saveVaultItem, setCurrentDoc]
  );

  const deleteAllFromProject = useCallback(
    async (projectId) => {
      const fullProject = await getFullVaultItem("documents", projectId);
      if (!fullProject) return null;

      const projectTrash = Array.isArray(fullProject.trash) ? fullProject.trash : [];
      if (projectTrash.length === 0) return null;

      const updatedDoc = {
        ...fullProject,
        trash: [],
        updatedAt: new Date().toISOString(),
      };

      await saveVaultItem("documents", projectId, updatedDoc);
      if (currentDoc?.id === projectId) {
        setCurrentDoc(updatedDoc);
      }
      await loadVault();
      return updatedDoc;
    },
    [currentDoc?.id, getFullVaultItem, loadVault, saveVaultItem, setCurrentDoc]
  );

  return {
    getAllProjectsTrash,
    restoreFromMainTrash,
    restoreAllFromProject,
    deleteFromMainTrash,
    deleteAllFromProject,
  };
};

export default useVaultTrashOps;
