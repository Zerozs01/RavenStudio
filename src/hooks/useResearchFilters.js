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

const getSortableName = (item) => {
  if (!item) return "";
  if (item.type === "link") {
    return String(
      item.title || item.url?.split("/").pop()?.split("?")[0] || item.name || ""
    );
  }
  return String(item.name ?? item.title ?? "");
};

export const useResearchFilters = ({ currentContent, dbTags }) => {
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [currentFilters, setCurrentFilters] = useState(DEFAULT_RESEARCH_FILTERS);

  const filteredContent = useMemo(() => {
    const safeContent = Array.isArray(currentContent) ? currentContent : [];
    const safeDbTags = Array.isArray(dbTags) ? dbTags : [];
    let result = [...safeContent];

    if (currentFilters.fileTypes.length > 0) {
      result = result.filter((item) => {
        if (item.type === "folder") return true;
        const fileName = typeof item.name === "string" ? item.name : "";
        const ext = fileName.includes(".")
          ? fileName.split(".").pop()?.toLowerCase() || ""
          : "";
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

    if (currentFilters.includedTags.length > 0 || currentFilters.excludedTags.length > 0) {
      const tagIdByExactTitle = new Map();
      const tagIdByLowerTitle = new Map();
      for (const tag of safeDbTags) {
        if (tag?.title) {
          tagIdByExactTitle.set(tag.title, tag.id);
          tagIdByLowerTitle.set(tag.title.toLowerCase(), tag.id);
        }
      }

      const resolveTagId = (tagTitle) =>
        tagIdByExactTitle.get(tagTitle) ||
        tagIdByLowerTitle.get(tagTitle.toLowerCase()) ||
        tagTitle;

      if (currentFilters.includedTags.length > 0) {
        const includedTagIds = currentFilters.includedTags.map(resolveTagId);
        result = result.filter((item) => {
          if (item.type === "folder") return true;
          const itemTags = item.tags || [];
          return includedTagIds.every((tagId) => itemTags.includes(tagId));
        });
      }

      if (currentFilters.excludedTags.length > 0) {
        const excludedTagIds = currentFilters.excludedTags.map(resolveTagId);
        result = result.filter((item) => {
          if (item.type === "folder") return true;
          const itemTags = item.tags || [];
          return !excludedTagIds.some((tagId) => itemTags.includes(tagId));
        });
      }
    }

    const isDateSort =
      currentFilters.sortBy === "newest" || currentFilters.sortBy === "oldest";
    const timestampByItem = isDateSort ? new Map() : null;
    if (timestampByItem) {
      for (const item of result) {
        const rawDate = item.mtime || item.createdAt || item.modifiedAt || item.importedAt;
        timestampByItem.set(item, rawDate ? new Date(rawDate).getTime() : 0);
      }
    }

    const sortFn = (a, b) => {
      if (a.type === "folder" && b.type !== "folder") return -1;
      if (a.type !== "folder" && b.type === "folder") return 1;

      switch (currentFilters.sortBy) {
        case "name_asc":
          return getSortableName(a).localeCompare(getSortableName(b));
        case "name_desc":
          return getSortableName(b).localeCompare(getSortableName(a));
        case "newest":
          return timestampByItem.get(b) - timestampByItem.get(a);
        case "oldest":
          return timestampByItem.get(a) - timestampByItem.get(b);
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
