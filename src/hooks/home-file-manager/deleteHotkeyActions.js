const buildDeleteConfirmMessage = ({ selectionCount, isPermanentDelete }) =>
  isPermanentDelete
    ? `Permanently delete ${selectionCount} items?`
    : `Move ${selectionCount} items to Trash?`;

const buildTrashPatch = (fullDoc, nowIso) => ({
  ...fullDoc,
  isTrashed: true,
  trashedAt: nowIso,
  originalParentId:
    fullDoc.originalParentId !== undefined
      ? fullDoc.originalParentId
      : fullDoc.parentId ?? null,
  parentId: "trash",
  updatedAt: nowIso,
});

export const handleHomeDeleteHotkey = async ({
  selection = [],
  isPermanentDelete = false,
  ipcRenderer,
  deleteVaultItem,
  updateDocumentById,
  setSelection,
  loadVault,
  now = () => new Date().toISOString(),
} = {}) => {
  if (!selection.length || !ipcRenderer) return false;

  const nowIso = now();

  try {
    const confirmed = await ipcRenderer.invoke("dialog:confirm", {
      message: buildDeleteConfirmMessage({
        selectionCount: selection.length,
        isPermanentDelete,
      }),
    });

    if (!confirmed) return false;

    for (const itemId of selection) {
      if (isPermanentDelete) {
        await deleteVaultItem("documents", itemId);
        continue;
      }

      await updateDocumentById(itemId, (fullDoc) => buildTrashPatch(fullDoc, nowIso));
    }

    setSelection([]);
    await loadVault();
    return true;
  } finally {
    await ipcRenderer.invoke("window:focus");
  }
};

export { buildDeleteConfirmMessage, buildTrashPatch };

export default {
  handleHomeDeleteHotkey,
  buildDeleteConfirmMessage,
  buildTrashPatch,
};

