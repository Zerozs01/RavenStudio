const normalizeScenes = (scenes) => (Array.isArray(scenes) ? scenes : []);

export const moveSceneInManuscript = (
  manuscript = [],
  {
    fromChapterIdx,
    fromSceneIdx,
    toChapterIdx,
    toSceneIdx,
  } = {},
) => {
  if (!Array.isArray(manuscript)) {
    return { changed: false, manuscript };
  }

  const sourceChapter = manuscript[fromChapterIdx];
  const targetChapter = manuscript[toChapterIdx];
  if (!sourceChapter || !targetChapter) {
    return { changed: false, manuscript };
  }

  const sourceScenes = normalizeScenes(sourceChapter.scenes);
  const targetScenes = normalizeScenes(targetChapter.scenes);
  const movedScene = sourceScenes[fromSceneIdx];
  if (!movedScene) {
    return { changed: false, manuscript };
  }

  const isSameChapter = fromChapterIdx === toChapterIdx;
  let insertIdx = Number.isInteger(toSceneIdx) ? toSceneIdx : targetScenes.length;
  if (isSameChapter && fromSceneIdx < insertIdx) {
    insertIdx -= 1;
  }

  const maxInsertIdx = isSameChapter
    ? Math.max(0, sourceScenes.length - 1)
    : targetScenes.length;
  const boundedInsertIdx = Math.max(0, Math.min(insertIdx, maxInsertIdx));

  if (isSameChapter && fromSceneIdx === boundedInsertIdx) {
    return { changed: false, manuscript };
  }

  const nextManuscript = manuscript.map((chapter, chapterIdx) => {
    if (chapterIdx === fromChapterIdx && chapterIdx === toChapterIdx) {
      const nextScenes = [...sourceScenes];
      const [scene] = nextScenes.splice(fromSceneIdx, 1);
      nextScenes.splice(boundedInsertIdx, 0, scene);
      return {
        ...chapter,
        scenes: nextScenes,
      };
    }

    if (chapterIdx === fromChapterIdx) {
      const nextScenes = [...sourceScenes];
      nextScenes.splice(fromSceneIdx, 1);
      return {
        ...chapter,
        scenes: nextScenes,
      };
    }

    if (chapterIdx === toChapterIdx) {
      const nextScenes = [...targetScenes];
      nextScenes.splice(boundedInsertIdx, 0, movedScene);
      return {
        ...chapter,
        scenes: nextScenes,
      };
    }

    return chapter;
  });

  return {
    changed: true,
    manuscript: nextManuscript,
  };
};

export default {
  moveSceneInManuscript,
};
