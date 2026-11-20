const stampUpdatedDoc = (currentDoc, nextDoc) => {
  if (!currentDoc || !nextDoc) {
    return null;
  }

  return {
    ...nextDoc,
    id: nextDoc.id || currentDoc.id,
    updatedAt: new Date().toISOString(),
  };
};

export const buildSceneContentAutosaveDoc = ({
  currentDoc,
  chapterIdx,
  sceneIdx,
  content,
}) => {
  if (!currentDoc?.manuscript?.[chapterIdx]?.scenes?.[sceneIdx]) {
    return null;
  }

  const manuscript = (currentDoc.manuscript || []).map((chapter, currentChapterIdx) => {
    if (currentChapterIdx !== chapterIdx) {
      return chapter;
    }

    return {
      ...chapter,
      scenes: (chapter.scenes || []).map((scene, currentSceneIdx) =>
        currentSceneIdx === sceneIdx ? { ...scene, content } : scene
      ),
    };
  });

  return stampUpdatedDoc(currentDoc, {
    ...currentDoc,
    manuscript,
  });
};

export const buildDocumentContentAutosaveDoc = ({ currentDoc, content }) =>
  stampUpdatedDoc(currentDoc, {
    ...currentDoc,
    content,
  });

export default {
  buildSceneContentAutosaveDoc,
  buildDocumentContentAutosaveDoc,
};
