export const CHAPTER_RATING_LIMITS = {
  min: 0,
  max: 10,
};

export const createDefaultChapterMetadata = () => ({
  chapterRating: 0,
});

export const normalizeChapterRating = (value) => {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) return CHAPTER_RATING_LIMITS.min;

  return Math.min(
    CHAPTER_RATING_LIMITS.max,
    Math.max(CHAPTER_RATING_LIMITS.min, parsed),
  );
};

export const mergeChapterMetadata = (chapter = {}, updates = {}) => {
  const hasRatingPatch =
    updates &&
    typeof updates === "object" &&
    !Array.isArray(updates) &&
    "chapterRating" in updates;

  return {
    ...chapter,
    ...(updates || {}),
    chapterRating: hasRatingPatch
      ? normalizeChapterRating(updates.chapterRating)
      : normalizeChapterRating(chapter?.chapterRating),
  };
};

export default {
  CHAPTER_RATING_LIMITS,
  createDefaultChapterMetadata,
  normalizeChapterRating,
  mergeChapterMetadata,
};
