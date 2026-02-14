export const isEntityActive = (entity) => {
  if (!entity) return false;
  if (entity.isTrashed === true || entity.isTrashed === "true") return false;
  if (entity.isDeleted === true || entity.isDeleted === "true") return false;
  if (entity.trashedAt || entity.deletedAt) return false;
  return true;
};

export const makeEntityId = (prefix) => {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

