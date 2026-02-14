import { useMemo } from "react";
import {
  CATEGORY_DEFINITIONS,
  searchVocabulary,
  VOCABULARY_DATABASE,
} from "../../data/vocabularyData";

const useFilteredVocabulary = ({
  activeCategory,
  activeTone,
  searchQuery,
  maxIntensity,
  customWords,
}) => {
  const categories = useMemo(() => Object.entries(CATEGORY_DEFINITIONS), []);

  const filteredVocabulary = useMemo(() => {
    if (searchQuery.trim()) {
      const builtInResults = searchVocabulary(searchQuery, {
        tone: activeTone !== "all" ? activeTone : undefined,
        intensity: maxIntensity,
      });

      const queryLower = searchQuery.toLowerCase();
      const customResults = customWords
        .filter((item) => item.word?.toLowerCase().includes(queryLower))
        .filter((item) => {
          if (maxIntensity < 5 && item.intensity > maxIntensity) return false;
          if (activeTone !== "all") {
            const tone = item.tone || item.subType;
            if (tone !== activeTone && tone !== "neutral" && item.subType !== activeTone) {
              return false;
            }
          }
          return true;
        })
        .map((item) => ({
          ...item,
          tone: item.tone || item.subType || "gold",
        }));

      return [...builtInResults, ...customResults];
    }

    const categoryData = VOCABULARY_DATABASE[activeCategory] || {};
    const customCategoryWords = customWords.filter((item) => item.category === activeCategory);
    const customBySubType = customCategoryWords.reduce((acc, item) => {
      const subType = item.subType || item.tone || "general";
      if (!acc[subType]) acc[subType] = [];
      acc[subType].push(item);
      return acc;
    }, {});

    const subTypes = Array.from(
      new Set([...Object.keys(categoryData), ...Object.keys(customBySubType)])
    );
    if (subTypes.length === 0) return [];

    const results = subTypes.map((subType) => {
      const mergedItems = [...(categoryData[subType] || []), ...(customBySubType[subType] || [])];
      const filteredItems = mergedItems.filter((item) => {
        if (maxIntensity < 5 && item.intensity > maxIntensity) return false;
        if (activeTone !== "all") {
          if (item.tone && item.tone !== activeTone && item.tone !== "neutral") return false;
          if (!item.tone && subType !== activeTone) return false;
        }
        return true;
      });

      return {
        subType,
        label: subType.charAt(0).toUpperCase() + subType.slice(1).replace("_", " "),
        items: filteredItems,
      };
    });

    return results.filter((group) => group.items.length > 0);
  }, [activeCategory, activeTone, searchQuery, maxIntensity, customWords]);

  return {
    categories,
    filteredVocabulary,
  };
};

export default useFilteredVocabulary;
