/** @format */

export const resolveRenamedTagPayload = ({
  dbTags = [],
  updatedTag,
  nowIso,
}) => {
  const current =
    (dbTags || []).find((tag) => tag.id === updatedTag?.id) || updatedTag || {};
  return {
    ...current,
    title: updatedTag?.title?.trim?.() || current.title || "",
    updatedAt: nowIso,
  };
};

export const applyRenamedTagToList = (tags = [], renamedTag) => {
  const list = Array.isArray(tags) ? tags : [];
  const idx = list.findIndex((tag) => tag.id === renamedTag?.id);
  if (idx === -1) return [...list, renamedTag];
  const next = [...list];
  next[idx] = { ...next[idx], ...renamedTag };
  return next;
};

export const isDescendantTag = (tagId, potentialDescendantId, allTags) => {
  if (!potentialDescendantId || !tagId) return false;
  if (tagId === potentialDescendantId) return true;

  let currentId = potentialDescendantId;
  const loopGuard = new Set();

  while (currentId) {
    if (loopGuard.has(currentId)) break; // Prevent infinite loops in corrupted data
    loopGuard.add(currentId);

    const currentTag = allTags.find((t) => t.id === currentId);
    if (!currentTag || !currentTag.parentId) break;
    if (currentTag.parentId === tagId) return true;
    currentId = currentTag.parentId;
  }

  return false;
};

export const canDropTag = (draggedId, targetParentId, allTags) => {
  if (!draggedId) return false;
  if (draggedId === targetParentId) return false;

  // Target parent cannot be a descendant of the dragged tag
  if (isDescendantTag(draggedId, targetParentId, allTags)) return false;

  return true;
};

export default {
  resolveRenamedTagPayload,
  applyRenamedTagToList,
  isDescendantTag,
  canDropTag,
};
