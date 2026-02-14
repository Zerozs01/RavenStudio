import { useMemo, useState } from "react";

export const DEFAULT_HOME_FILTERS = {
  sortBy: "name_asc",
};

const normalizeText = (value) => String(value || "").trim();

const toTimestamp = (item) => {
  const raw = item?.updatedAt || item?.createdAt || item?.updated_at || item?.created_at;
  const parsed = Date.parse(raw || "");
  return Number.isNaN(parsed) ? 0 : parsed;
};

const compareByNameAsc = (a, b) =>
  normalizeText(a?.title).localeCompare(normalizeText(b?.title), undefined, {
    sensitivity: "base",
    numeric: true,
  });

const compareByNameDesc = (a, b) => compareByNameAsc(b, a);

const compareByNewest = (a, b) => toTimestamp(b) - toTimestamp(a);
const compareByOldest = (a, b) => toTimestamp(a) - toTimestamp(b);

const useHomeFilters = (docs = []) => {
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [currentFilters, setCurrentFilters] = useState(DEFAULT_HOME_FILTERS);

  const visibleDocs = useMemo(() => {
    const result = Array.isArray(docs) ? [...docs] : [];

    switch (currentFilters.sortBy) {
      case "name_desc":
        return result.sort(compareByNameDesc);
      case "newest":
        return result.sort(compareByNewest);
      case "oldest":
        return result.sort(compareByOldest);
      case "name_asc":
      default:
        return result.sort(compareByNameAsc);
    }
  }, [docs, currentFilters.sortBy]);

  const hasActiveFilters = currentFilters.sortBy !== DEFAULT_HOME_FILTERS.sortBy;

  return {
    filterPanelOpen,
    setFilterPanelOpen,
    currentFilters,
    setCurrentFilters,
    visibleDocs,
    hasActiveFilters,
  };
};

export default useHomeFilters;
