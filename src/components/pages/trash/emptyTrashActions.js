export const performEmptyTrash = async ({
  dbDocuments = [],
  dbIdeas = [],
  dbTags = [],
  deleteVaultItem,
  getFullVaultItem,
  saveVaultItem,
  currentDoc,
  setCurrentDoc,
  loadVault,
  now = () => new Date().toISOString(),
} = {}) => {
  const summary = {
    deletedDocuments: 0,
    deletedIdeas: 0,
    deletedTags: 0,
    clearedProjectTrash: 0,
  };

  if (
    typeof deleteVaultItem !== "function" ||
    typeof getFullVaultItem !== "function" ||
    typeof saveVaultItem !== "function" ||
    typeof loadVault !== "function"
  ) {
    return summary;
  }

  const trashedDocs = dbDocuments.filter((doc) => doc.isTrashed);
  const trashedIdeas = dbIdeas.filter((idea) => idea.isTrashed);
  const trashedTags = dbTags.filter((tag) => tag.isTrashed);

  for (const doc of trashedDocs) {
    await deleteVaultItem("documents", doc.id);
    summary.deletedDocuments += 1;
  }
  for (const idea of trashedIdeas) {
    await deleteVaultItem("ideas", idea.id);
    summary.deletedIdeas += 1;
  }
  for (const tag of trashedTags) {
    await deleteVaultItem("tags", tag.id);
    summary.deletedTags += 1;
  }

  // Must fetch full project payload before writing, never trust metadata-only rows.
  const projectsWithTrash = dbDocuments.filter(
    (doc) => Array.isArray(doc.trash) && doc.trash.length > 0 && !doc.isTrashed
  );
  for (const projectMeta of projectsWithTrash) {
    const fullProject = await getFullVaultItem("documents", projectMeta.id);
    if (!fullProject) continue;

    const clearedProject = {
      ...fullProject,
      trash: [],
      updatedAt: now(),
    };

    await saveVaultItem("documents", projectMeta.id, clearedProject);
    if (currentDoc?.id === projectMeta.id && typeof setCurrentDoc === "function") {
      setCurrentDoc(clearedProject);
    }
    summary.clearedProjectTrash += 1;
  }

  await loadVault();
  return summary;
};

export default {
  performEmptyTrash,
};

