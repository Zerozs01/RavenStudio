import { useMemo, useState } from "react";

const DEFAULT_RESEARCH_FILTERS = {
  sortBy: "name_asc",
  rating: 0,
  ratingMin: 0,
  ratingMax: 5,
  unratedOnly: false,
  includedTags: [],
  excludedTags: [],
  fileTypes: [],
};

export const useResearchFilters = ({ currentContent, dbTags }) => {
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [currentFilters, setCurrentFilters] = useState(DEFAULT_RESEARCH_FILTERS);

  const filteredContent = useMemo(() => {
    let result = [...currentContent];

    if (currentFilters.fileTypes.length > 0) {
      result = result.filter((item) => {
        if (item.type === "folder") return true;
        const ext = item.name.split(".").pop()?.toLowerCase() || "";
        return currentFilters.fileTypes.includes(ext);
      });
    }

    if (currentFilters.unratedOnly) {
      result = result.filter((item) => item.type === "folder" || !item.rating || item.rating === 0);
    } else if (currentFilters.rating > 0) {
      result = result.filter((item) => item.type === "folder" || item.rating === currentFilters.rating);
    } else if (currentFilters.ratingMin > 0 || currentFilters.ratingMax < 5) {
      result = result.filter((item) => {
        if (item.type === "folder") return true;
        const rating = item.rating || 0;
        return rating >= currentFilters.ratingMin && rating <= currentFilters.ratingMax;
      });
    }

    if (currentFilters.includedTags.length > 0) {
      const includedTagIds = currentFilters.includedTags.map((tagTitle) => {
        const found = dbTags.find(
          (tag) => tag.title === tagTitle || tag.title?.toLowerCase() === tagTitle.toLowerCase()
        );
        return found?.id || tagTitle;
      });

      result = result.filter((item) => {
        if (item.type === "folder") return true;
        const itemTags = item.tags || [];
        return includedTagIds.every((tagId) => itemTags.includes(tagId));
      });
    }

    if (currentFilters.excludedTags.length > 0) {
      const excludedTagIds = currentFilters.excludedTags.map((tagTitle) => {
        const found = dbTags.find(
          (tag) => tag.title === tagTitle || tag.title?.toLowerCase() === tagTitle.toLowerCase()
        );
        return found?.id || tagTitle;
      });

      result = result.filter((item) => {
        if (item.type === "folder") return true;
        const itemTags = item.tags || [];
        return !excludedTagIds.some((tagId) => itemTags.includes(tagId));
      });
    }

    const getTimestamp = (item) => {
      if (item.mtime) return new Date(item.mtime).getTime();
      if (item.createdAt) return new Date(item.createdAt).getTime();
      if (item.modifiedAt) return new Date(item.modifiedAt).getTime();
      if (item.importedAt) return new Date(item.importedAt).getTime();
      return 0;
    };

    const sortFn = (a, b) => {
      if (a.type === "folder" && b.type !== "folder") return -1;
      if (a.type !== "folder" && b.type === "folder") return 1;

      switch (currentFilters.sortBy) {
        case "name_asc":
          return a.name.localeCompare(b.name);
        case "name_desc":
          return b.name.localeCompare(a.name);
        case "newest":
          return getTimestamp(b) - getTimestamp(a);
        case "oldest":
          return getTimestamp(a) - getTimestamp(b);
        case "rating_high":
          return (b.rating || 0) - (a.rating || 0);
        case "rating_low":
          return (a.rating || 0) - (b.rating || 0);
        default:
          return 0;
      }
    };

    return result.sort(sortFn);
  }, [currentContent, currentFilters, dbTags]);

  const hasActiveFilters =
    currentFilters.fileTypes.length > 0 ||
    currentFilters.includedTags.length > 0 ||
    currentFilters.rating > 0;

  return {
    filterPanelOpen,
    setFilterPanelOpen,
    currentFilters,
    setCurrentFilters,
    filteredContent,
    hasActiveFilters,
  };
};

export default useResearchFilters;
