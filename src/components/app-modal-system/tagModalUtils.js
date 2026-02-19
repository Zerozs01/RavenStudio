export const resolveRenamedTagPayload = ({ dbTags = [], updatedTag, nowIso }) => {
  const current = (dbTags || []).find((tag) => tag.id === updatedTag?.id) || updatedTag || {};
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

export default {
  resolveRenamedTagPayload,
  applyRenamedTagToList,
};
