let vocabularyModulePromise = null;

const loadVocabularyModule = async () => {
  if (!vocabularyModulePromise) {
    vocabularyModulePromise = import("./vocabularyData");
  }
  return vocabularyModulePromise;
};

export const loadVocabularyCategory = async (category) => {
  const vocabularyModule = await loadVocabularyModule();
  return vocabularyModule.VOCABULARY_DATABASE?.[category] || {};
};

export const searchVocabularyAsync = async (query, filters = {}) => {
  if (!query?.trim()) return [];
  const vocabularyModule = await loadVocabularyModule();
  return vocabularyModule.searchVocabulary(query, filters);
};

export const warmVocabularyCache = () => loadVocabularyModule();

export default {
  loadVocabularyCategory,
  searchVocabularyAsync,
  warmVocabularyCache,
};
