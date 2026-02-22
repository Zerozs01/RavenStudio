/** @format */

export const flattenResearchItemsContextual = (items = []) => {
  let result = [];
  for (const item of items) {
    result.push({ ...item, _source: "research", title: item.name });
    if (item.children && item.children.length > 0) {
      result = result.concat(flattenResearchItemsContextual(item.children));
    }
  }
  return result;
};

export const flattenResearchItemsForTags = (items = [], parentPath = []) => {
  const flattened = [];
  items.forEach((item) => {
    if (!item || !item.id) return;
    const tags = Array.isArray(item.tags) ? item.tags : [];
    flattened.push({
      id: item.id,
      title: item.displayName || item.name || item.originalName || item.id,
      itemType: item.type === "folder" ? "research_folder" : "research_file",
      tags,
      parentPath,
    });
    if (
      item.type === "folder" &&
      Array.isArray(item.children) &&
      item.children.length > 0
    ) {
      flattened.push(
        ...flattenResearchItemsForTags(item.children, [
          ...parentPath,
          { id: item.id, name: item.name || item.displayName || item.id },
        ]),
      );
    }
  });
  return flattened;
};
