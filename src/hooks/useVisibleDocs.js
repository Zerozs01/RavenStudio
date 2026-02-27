/** @format */

import { useCallback } from "react";
import { useDocumentStore, useVaultStore } from "../stores";

export const useVisibleDocs = ({
  dbDocuments: dbDocumentsOverride,
  currentPath: currentPathOverride,
} = {}) => {
  const dbDocumentsFromStore = useVaultStore((state) => state.dbDocuments);
  const currentPathFromStore = useDocumentStore((state) => state.currentPath);

  const dbDocuments = dbDocumentsOverride ?? dbDocumentsFromStore;
  const currentPath = currentPathOverride ?? currentPathFromStore;

  return useCallback(() => {
    const currentId =
      currentPath.length > 0 ? currentPath[currentPath.length - 1].id : null;

    return dbDocuments.filter((doc) => {
      if (!doc || !doc.id) return false; // Skip docs without valid id
      if (doc.isTrashed || doc.isTrashed === "true") return false;
      return (
        doc.parentId === currentId || (!doc.parentId && currentId === null)
      );
    });
  }, [currentPath, dbDocuments]);
};

export default useVisibleDocs;
