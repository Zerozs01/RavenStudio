import React, { useState } from "react";
import { showAlert } from "../utils/dialogs";
import AddWordModal from "./vocabulary/AddWordModal";
import VocabularyCategorySidebar from "./vocabulary/VocabularyCategorySidebar";
import VocabularyFooter from "./vocabulary/VocabularyFooter";
import VocabularyHeader from "./vocabulary/VocabularyHeader";
import VocabularyResultsPanel from "./vocabulary/VocabularyResultsPanel";
import VocabularyToolbar from "./vocabulary/VocabularyToolbar";
import useCopyWord from "./vocabulary/useCopyWord";
import useCustomVocabulary from "./vocabulary/useCustomVocabulary";
import useFilteredVocabulary from "./vocabulary/useFilteredVocabulary";
import { createVocabularyDraft } from "./vocabulary/vocabularyConstants";

const VocabularyManager = ({
  isOpen,
  onClose,
  onInsertWord,
  initialCategory = "actions",
  initialTone = "gold",
}) => {
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [activeTone, setActiveTone] = useState(initialTone);
  const [searchQuery, setSearchQuery] = useState("");
  const [maxIntensity, setMaxIntensity] = useState(5);
  const [expandedSubTypes, setExpandedSubTypes] = useState({});

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingWord, setEditingWord] = useState(null);
  const [newWord, setNewWord] = useState(() =>
    createVocabularyDraft({
      activeTone: initialTone,
      activeCategory: initialCategory,
    })
  );

  const { copiedWord, copyWord } = useCopyWord();
  const { customWords, upsertCustomWord } = useCustomVocabulary();

  const { categories, filteredVocabulary, isLoadingBuiltIn } = useFilteredVocabulary({
    activeCategory,
    activeTone,
    searchQuery,
    maxIntensity,
    customWords,
  });

  const handleWordClick = (word) => {
    if (onInsertWord) {
      onInsertWord(word);
    }
  };

  const toggleSubType = (subType) => {
    setExpandedSubTypes((previous) => ({
      ...previous,
      [subType]: !previous[subType],
    }));
  };

  const handleAddNew = () => {
    setEditingWord(null);
    setNewWord(
      createVocabularyDraft({
        activeTone,
        activeCategory,
      })
    );
    setIsAddModalOpen(true);
  };

  const handleSaveWord = async () => {
    const savedWord = upsertCustomWord({ draftWord: newWord, editingWord });
    if (!savedWord) return;

    setIsAddModalOpen(false);
    setEditingWord(null);

    await showAlert({
      title: "Lexicon Updated",
      message: `"${savedWord.word}" has been saved to your custom vocabulary.`,
      type: "info",
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#0d0d0d] border border-white/10 rounded-2xl shadow-2xl w-[900px] max-h-[85vh] flex flex-col overflow-hidden">
        <VocabularyHeader onAddNew={handleAddNew} onClose={onClose} />

        <VocabularyToolbar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          activeTone={activeTone}
          setActiveTone={setActiveTone}
          maxIntensity={maxIntensity}
          setMaxIntensity={setMaxIntensity}
        />

        <div className="flex flex-1 overflow-hidden">
          <VocabularyCategorySidebar
            categories={categories}
            activeCategory={activeCategory}
            setActiveCategory={setActiveCategory}
          />

          <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
            <VocabularyResultsPanel
              searchQuery={searchQuery}
              filteredVocabulary={filteredVocabulary}
              expandedSubTypes={expandedSubTypes}
              toggleSubType={toggleSubType}
              handleWordClick={handleWordClick}
              copyWord={copyWord}
              copiedWord={copiedWord}
              isLoadingBuiltIn={isLoadingBuiltIn}
            />
          </div>
        </div>

        <VocabularyFooter />
      </div>

      {isAddModalOpen && (
        <AddWordModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          word={newWord}
          onChange={setNewWord}
          onSave={handleSaveWord}
          isEditing={Boolean(editingWord)}
        />
      )}
    </div>
  );
};

export default VocabularyManager;
