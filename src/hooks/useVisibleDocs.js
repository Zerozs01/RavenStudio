import { useCallback } from "react";

export const useVisibleDocs = ({ dbDocuments, currentPath }) =>
  useCallback(() => {
    const currentId =
      currentPath.length > 0 ? currentPath[currentPath.length - 1].id : null;

    return dbDocuments.filter((doc) => {
      if (doc.isTrashed || doc.isTrashed === "true") return false;
      return doc.parentId === currentId || (!doc.parentId && currentId === null);
    });
  }, [currentPath, dbDocuments]);

export default useVisibleDocs;
