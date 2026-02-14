import React, { useEffect, useState } from "react";
import { ChevronDown, ChevronRight, Plus, Search, Sparkles, X } from "lucide-react";
import { showAlert } from "../utils/dialogs";
import AddWordModal from "./vocabulary/AddWordModal";
import VocabWordCard from "./vocabulary/VocabWordCard";
import useFilteredVocabulary from "./vocabulary/useFilteredVocabulary";
import {
  CATEGORY_ICONS,
  CUSTOM_WORDS_STORAGE_KEY,
  INTENSITY_COLORS,
  INTENSITY_LABELS,
  TONE_OPTIONS,
} from "./vocabulary/vocabularyConstants";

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
  const [copiedWord, setCopiedWord] = useState(null);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingWord, setEditingWord] = useState(null);
  const [newWord, setNewWord] = useState({
    word: "",
    tone: "gold",
    intensity: 3,
    category: "actions",
    subType: "gold",
    tags: [],
  });
  const [customWords, setCustomWords] = useState([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(CUSTOM_WORDS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        setCustomWords(parsed);
      }
    } catch (error) {
      console.error("Failed to load custom vocabulary words", error);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(CUSTOM_WORDS_STORAGE_KEY, JSON.stringify(customWords));
    } catch (error) {
      console.error("Failed to persist custom vocabulary words", error);
    }
  }, [customWords]);

  const { categories, filteredVocabulary } = useFilteredVocabulary({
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

  const handleCopyWord = async (word, event) => {
    event.stopPropagation();

    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(word);
      } else {
        const tempInput = document.createElement("textarea");
        tempInput.value = word;
        tempInput.setAttribute("readonly", "");
        tempInput.style.position = "absolute";
        tempInput.style.left = "-9999px";
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand("copy");
        document.body.removeChild(tempInput);
      }

      setCopiedWord(word);
      setTimeout(() => setCopiedWord(null), 1500);
    } catch (error) {
      console.error("Failed to copy vocabulary word", error);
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
    setNewWord({
      word: "",
      tone: activeTone === "all" ? "gold" : activeTone,
      intensity: 3,
      category: activeCategory,
      subType: activeTone === "all" ? "gold" : activeTone,
      tags: [],
    });
    setIsAddModalOpen(true);
  };

  const handleSaveWord = async () => {
    const cleanedWord = newWord.word.trim();
    if (!cleanedWord) return;

    const now = new Date().toISOString();
    const normalizedWord = {
      ...newWord,
      id: editingWord?.id || `custom_vocab_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      word: cleanedWord,
      tags: Array.isArray(newWord.tags)
        ? newWord.tags.map((tag) => String(tag).trim()).filter(Boolean)
        : [],
      intensity: Number(newWord.intensity) || 3,
      source: "custom",
      createdAt: editingWord?.createdAt || now,
      updatedAt: now,
    };

    setCustomWords((previous) => {
      if (editingWord?.id) {
        return previous.map((item) => (item.id === editingWord.id ? normalizedWord : item));
      }
      return [normalizedWord, ...previous];
    });

    setIsAddModalOpen(false);
    setEditingWord(null);

    await showAlert({
      title: "Lexicon Updated",
      message: `"${cleanedWord}" has been saved to your custom vocabulary.`,
      type: "info",
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#0d0d0d] border border-white/10 rounded-2xl shadow-2xl w-[900px] max-h-[85vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-gradient-to-r from-indigo-900/20 to-purple-900/20">
          <div>
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Sparkles size={20} className="text-amber-400" />
              The Alchemist's Lexicon
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">คลังคำศัพท์สำหรับนักเขียน</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleAddNew}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-colors"
            >
              <Plus size={14} />
              Add New
            </button>
            <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-lg transition-colors">
              <X size={18} className="text-gray-400" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4 px-6 py-3 border-b border-white/5 bg-black/30">
          <div className="relative flex-1 max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              placeholder="ค้นหาคำศัพท์..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-black/50 border border-white/10 rounded-lg text-xs text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center gap-1 bg-black/30 rounded-lg p-1">
            {TONE_OPTIONS.map((tone) => (
              <button
                key={tone.id}
                onClick={() => setActiveTone(tone.id)}
                className={`px-3 py-1.5 text-[10px] font-bold rounded-md transition-all ${
                  activeTone === tone.id
                    ? `${tone.color} ring-1 ring-white/20`
                    : "text-gray-500 hover:text-gray-300"
                }`}
              >
                {tone.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] text-gray-500 uppercase font-bold">Max Intensity:</span>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((level) => (
                <button
                  key={level}
                  onClick={() => setMaxIntensity(level)}
                  className={`w-6 h-6 rounded-full text-[10px] font-bold transition-all ${
                    level <= maxIntensity
                      ? `${INTENSITY_COLORS[level]} text-white`
                      : "bg-gray-800 text-gray-600"
                  }`}
                  title={INTENSITY_LABELS[level]}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          <div className="w-48 border-r border-white/5 overflow-y-auto custom-scrollbar bg-black/20">
            <div className="p-2 space-y-0.5">
              {categories.map(([, category]) => {
                const Icon = CATEGORY_ICONS[category.id] || Sparkles;

                return (
                  <button
                    key={category.id}
                    onClick={() => setActiveCategory(category.id)}
                    className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-left transition-all ${
                      activeCategory === category.id
                        ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30"
                        : "text-gray-400 hover:bg-white/5 hover:text-white border border-transparent"
                    }`}
                  >
                    <Icon size={14} className="text-gray-400" />
                    <div>
                      <div className="text-xs font-bold">{category.label}</div>
                      <div className="text-[9px] text-gray-600 line-clamp-1">{category.description}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
            {searchQuery && filteredVocabulary.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-500">
                <Search size={40} className="mb-3 opacity-30" />
                <p className="text-sm">ไม่พบคำศัพท์ที่ค้นหา</p>
              </div>
            ) : searchQuery ? (
              <div className="space-y-2">
                <h3 className="text-xs text-gray-500 uppercase font-bold mb-3">
                  ผลการค้นหา ({filteredVocabulary.length} รายการ)
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {filteredVocabulary.map((item, index) => (
                    <VocabWordCard
                      key={`${item.word}-${item.category || "search"}-${index}`}
                      item={item}
                      onInsert={() => handleWordClick(item.word)}
                      onCopy={(event) => handleCopyWord(item.word, event)}
                      isCopied={copiedWord === item.word}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredVocabulary.map((group) => (
                  <div
                    key={group.subType}
                    className="bg-black/20 rounded-xl border border-white/5 overflow-hidden"
                  >
                    <button
                      onClick={() => toggleSubType(group.subType)}
                      className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/5 transition-colors"
                    >
                      <span className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                        {group.label} ({group.items.length})
                      </span>
                      {expandedSubTypes[group.subType] === false ? (
                        <ChevronRight size={14} className="text-gray-500" />
                      ) : (
                        <ChevronDown size={14} className="text-gray-500" />
                      )}
                    </button>

                    {expandedSubTypes[group.subType] !== false && (
                      <div className="px-3 pb-3">
                        <div className="flex flex-wrap gap-2">
                          {group.items.map((item, index) => (
                            <VocabWordCard
                              key={`${group.subType}-${item.word}-${index}`}
                              item={item}
                              compact
                              onInsert={() => handleWordClick(item.word)}
                              onCopy={(event) => handleCopyWord(item.word, event)}
                              isCopied={copiedWord === item.word}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-3 border-t border-white/5 bg-black/30 flex items-center justify-between">
          <p className="text-[10px] text-gray-600">คลิกที่คำเพื่อแทรกลงในเอกสาร • คลิกขวาเพื่อคัดลอก</p>
          <div className="flex items-center gap-4 text-[10px] text-gray-500">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500" /> Gold (สละสลวย)
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-red-500" /> Iron (ดิบเถื่อน)
            </span>
          </div>
        </div>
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
