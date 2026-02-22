import { useEffect, useState } from "react";
import { CUSTOM_WORDS_STORAGE_KEY } from "./vocabularyConstants";

const normalizeCustomWord = ({ draftWord, editingWord }) => {
  const cleanedWord = String(draftWord?.word || "").trim();
  if (!cleanedWord) return null;

  const now = new Date().toISOString();
  return {
    ...draftWord,
    id:
      editingWord?.id ||
      `custom_vocab_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    word: cleanedWord,
    tags: Array.isArray(draftWord?.tags)
      ? draftWord.tags.map((tag) => String(tag).trim()).filter(Boolean)
      : [],
    intensity: Number(draftWord?.intensity) || 3,
    source: "custom",
    createdAt: editingWord?.createdAt || now,
    updatedAt: now,
  };
};

const loadCustomWords = () => {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(CUSTOM_WORDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Failed to load custom vocabulary words", error);
    return [];
  }
};

const persistCustomWords = (words) => {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(CUSTOM_WORDS_STORAGE_KEY, JSON.stringify(words));
  } catch (error) {
    console.error("Failed to persist custom vocabulary words", error);
  }
};

const useCustomVocabulary = () => {
  const [customWords, setCustomWords] = useState([]);

  useEffect(() => {
    setCustomWords(loadCustomWords());
  }, []);

  useEffect(() => {
    persistCustomWords(customWords);
  }, [customWords]);

  const upsertCustomWord = ({ draftWord, editingWord }) => {
    const normalizedWord = normalizeCustomWord({ draftWord, editingWord });
    if (!normalizedWord) return null;

    setCustomWords((previous) => {
      if (editingWord?.id) {
        return previous.map((item) =>
          item.id === editingWord.id ? normalizedWord : item
        );
      }
      return [normalizedWord, ...previous];
    });

    return normalizedWord;
  };

  return {
    customWords,
    upsertCustomWord,
  };
};

export default useCustomVocabulary;
