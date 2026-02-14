export const restoreTrashItemToManuscript = (manuscript, trashItem) => {
  if (!trashItem) return manuscript;

  if (trashItem.type === "chapter") {
    const insertIdx =
      trashItem.originalIndex !== undefined &&
      trashItem.originalIndex <= manuscript.length
        ? trashItem.originalIndex
        : manuscript.length;
    manuscript.splice(insertIdx, 0, trashItem.data);
    return manuscript;
  }

  if (trashItem.type === "scene") {
    let chapterIdx = manuscript.findIndex(
      (chapter) => chapter.title === trashItem.originalChapterTitle
    );
    if (chapterIdx === -1 && manuscript.length > 0) chapterIdx = 0;

    if (chapterIdx !== -1) {
      if (!manuscript[chapterIdx].scenes) manuscript[chapterIdx].scenes = [];
      manuscript[chapterIdx].scenes.push(trashItem.data);
    } else {
      manuscript.push({
        id: crypto.randomUUID(),
        title: "Restored Items",
        scenes: [trashItem.data],
      });
    }
  }

  return manuscript;
};

export default restoreTrashItemToManuscript;
