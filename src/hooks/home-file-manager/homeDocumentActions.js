export const DRAG_MULTI_DOC_MIME = "application/raven-doc-ids";

let activeDragDocIds = null;

export const setActiveDragDocIds = (ids) => {
  activeDragDocIds = Array.isArray(ids) ? ids : null;
};

export const clearActiveDragDocIds = ({ immediate = false } = {}) => {
  if (immediate) {
    activeDragDocIds = null;
    return;
  }
  setTimeout(() => {
    activeDragDocIds = null;
  }, 500);
};

export const parseDraggedDocumentIds = (dataTransfer) => {
  const rawMultiIds = dataTransfer?.getData?.(DRAG_MULTI_DOC_MIME);
  if (rawMultiIds) {
    try {
      const parsed = JSON.parse(rawMultiIds);
      if (Array.isArray(parsed)) {
        const ids = parsed.filter((id) => typeof id === "string" && id.length > 0);
        if (ids.length > 0) return ids;
      }
    } catch {
      // Fallback to single-id payload below.
    }
  }

  const singleId = dataTransfer?.getData?.("application/raven-doc");
  if (singleId) return [singleId];

  const plainText = dataTransfer?.getData?.("text/plain");
  if (plainText) {
    try {
      const parsed = JSON.parse(plainText);
      if (parsed?.type === "raven-doc" && Array.isArray(parsed.ids)) {
        const ids = parsed.ids.filter((id) => typeof id === "string" && id.length > 0);
        if (ids.length > 0) return ids;
      }
      if (parsed?.type === "raven-doc" && typeof parsed.singleId === "string") {
        return [parsed.singleId];
      }
    } catch {
      // Fallback
    }
  }

  if (activeDragDocIds && activeDragDocIds.length > 0) {
    return activeDragDocIds;
  }

  return [];
};

export const buildDragDocumentIds = ({ selection = [], draggedId }) => {
  const draggedIds = selection.includes(draggedId) ? selection : [draggedId];
  return [...new Set(draggedIds.filter(Boolean))];
};

export const toggleSelectionById = (selection = [], docId) =>
  selection.includes(docId)
    ? selection.filter((id) => id !== docId)
    : [...selection, docId];

export const appendFolderToPath = (currentPath = [], doc) => {
  if (!doc?.id) return currentPath;
  return [...currentPath, { id: doc.id, title: doc.title }];
};

const createsDocumentCycle = ({
  draggedId,
  targetParentId,
  documentIndex,
}) => {
  let currentParentId = targetParentId ?? null;

  while (currentParentId) {
    if (String(currentParentId) === String(draggedId)) return true;
    currentParentId = documentIndex.get(String(currentParentId))?.parentId ?? null;
  }

  return false;
};

export const moveDocumentsToParent = async ({
  draggedIds = [],
  targetParentId = null,
  excludeId,
  dbDocuments = [],
  updateDocumentById,
  now = () => new Date().toISOString(),
} = {}) => {
  if (typeof updateDocumentById !== "function") return 0;

  const normalizedTargetParentId = targetParentId ?? null;
  const documentIndex = new Map(
    (dbDocuments || [])
      .filter((doc) => doc?.id)
      .map((doc) => [String(doc.id), doc]),
  );
  const uniqueIds = [...new Set((draggedIds || []).filter(Boolean))].filter(
    (id) => String(id) !== String(excludeId)
  );

  let updatedCount = 0;

  for (const draggedId of uniqueIds) {
    const draggedDoc = documentIndex.get(String(draggedId));
    if (!draggedDoc) continue;

    const fromParentId = draggedDoc.parentId ?? null;
    if (String(fromParentId || "") === String(normalizedTargetParentId || "")) continue;
    if (String(draggedId) === String(normalizedTargetParentId)) continue;
    if (
      createsDocumentCycle({
        draggedId,
        targetParentId: normalizedTargetParentId,
        documentIndex,
      })
    ) {
      continue;
    }

    await updateDocumentById(draggedId, {
      parentId: normalizedTargetParentId,
      updatedAt: now(),
    });
    updatedCount += 1;
  }

  return updatedCount;
};

export default {
  DRAG_MULTI_DOC_MIME,
  parseDraggedDocumentIds,
  buildDragDocumentIds,
  toggleSelectionById,
  appendFolderToPath,
  setActiveDragDocIds,
  clearActiveDragDocIds,
  moveDocumentsToParent,
};
