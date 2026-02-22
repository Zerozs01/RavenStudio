export const EMPTY_RESEARCH_CONTEXT_MENU = {
  visible: false,
  x: 0,
  y: 0,
  target: null,
  targetType: null,
};

export const buildRenamedPath = (oldPath, newName) => {
  const pathParts = String(oldPath || "").split("/");
  pathParts[pathParts.length - 1] = String(newName || "").trim();
  return pathParts.join("/");
};

export const countNestedResearchItems = (items = []) => {
  let count = 0;
  for (const item of items) {
    count += 1;
    if (item.type === "folder" && item.children) {
      count += countNestedResearchItems(item.children);
    }
  }
  return count;
};

export const buildFolderStats = (folder) => ({
  name: folder.name,
  path: folder.id,
  itemCount: folder.children ? countNestedResearchItems(folder.children) : 0,
  type: "Folder",
});

export const createExportModalPayload = (items = []) => {
  const hasFolder = items.some((item) => item.type === "folder");
  const type =
    items.length === 1
      ? items[0]?.type === "folder"
        ? "folder"
        : "file"
      : hasFolder
        ? "mixed"
        : "file";

  return { visible: true, items, type };
};

export const saveResearchMetaPatch = async ({ ipcRenderer, itemPath, patch }) => {
  const existingMeta =
    (await ipcRenderer.invoke("vault:loadResearchMeta", { itemPath })) || {};

  await ipcRenderer.invoke("vault:saveResearchMeta", {
    itemPath,
    meta: { ...existingMeta, ...patch },
  });
};

export const exportResearchItems = async ({
  ipcRenderer,
  items,
  destination,
  withTags,
}) => {
  const exportedIds = [];

  for (const item of items) {
    const isFolder = item.type === "folder";
    const result = isFolder
      ? await ipcRenderer.invoke("vault:exportFolder", {
          category: "research",
          folderPath: item.id,
          destination,
          withTags,
        })
      : await ipcRenderer.invoke("vault:exportFile", {
          category: "research",
          filePath: item.id,
          destination,
          withTags,
        });

    if (result.success) {
      await ipcRenderer.invoke("vault:delete", { category: "research", id: item.id });
      exportedIds.push(item.id);
    }
  }

  return exportedIds;
};
