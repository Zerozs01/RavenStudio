const hasSceneManuscript = (doc) =>
  Array.isArray(doc?.manuscript) && doc.manuscript.length > 0;

export const collectProjectsWithScenes = async ({
  documents = [],
  loadFullDocument,
}) => {
  if (!Array.isArray(documents) || documents.length === 0) {
    return [];
  }

  const resolver =
    typeof loadFullDocument === "function" ? loadFullDocument : async () => null;

  const hydrated = await Promise.all(
    documents.map(async (doc) => {
      if (!doc?.id) return null;
      if (hasSceneManuscript(doc)) return doc;

      try {
        const fullDoc = await resolver(doc.id);
        return hasSceneManuscript(fullDoc) ? fullDoc : null;
      } catch (error) {
        return null;
      }
    })
  );

  return hydrated.filter(Boolean);
};

export default {
  collectProjectsWithScenes,
};
