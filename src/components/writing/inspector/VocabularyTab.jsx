import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpenText,
  ChevronDown,
  ChevronUp,
  Flame,
  Search,
  Sparkles,
  Check,
  X,
  Zap,
  SlidersHorizontal,
} from "lucide-react";
import { useSettingsStore } from "../../../stores";
import { CATEGORY_DEFINITIONS } from "../../../data/vocabularyDefinitions";
import { loadVocabularyCategory } from "../../../data/vocabularyLoader";
import AftermathTab from "./AftermathTab";

const VocabularyTab = ({
  isRawMode,
  toggleRawMode,
  wordCat,
  setWordCat,
  insertText,
  setVocabManagerOpen,
  selectedAftermath,
  setSelectedAftermath,
}) => {
  const [categoryData, setCategoryData] = useState({});
  const [isCategoryLoading, setIsCategoryLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAllWords, setShowAllWords] = useState(false);
  const [insertedWord, setInsertedWord] = useState(null);

  const vocabularyAftermathExpanded = useSettingsStore(
    (state) => state.vocabularyAftermathExpanded,
  );
  const setVocabularyAftermathExpanded = useSettingsStore(
    (state) => state.setVocabularyAftermathExpanded,
  );

  useEffect(() => {
    let isCancelled = false;

    const loadCategory = async () => {
      setIsCategoryLoading(true);
      try {
        const data = await loadVocabularyCategory(wordCat);
        if (!isCancelled) {
          setCategoryData(data || {});
        }
      } finally {
        if (!isCancelled) {
          setIsCategoryLoading(false);
        }
      }
    };

    loadCategory();
    return () => {
      isCancelled = true;
    };
  }, [wordCat]);

  // Reset search & showAll when category changes
  useEffect(() => {
    setSearchQuery("");
    setShowAllWords(false);
  }, [wordCat]);

  const activeCategoryDef = useMemo(
    () =>
      Object.values(CATEGORY_DEFINITIONS).find((cat) => cat.id === wordCat) ||
      CATEGORY_DEFINITIONS.ANATOMY,
    [wordCat],
  );

  const processedWords = useMemo(() => {
    if (!categoryData || Object.keys(categoryData).length === 0) return [];

    const toneKey = isRawMode ? "iron" : "gold";
    let allWords = [];

    for (const [subType, items] of Object.entries(categoryData)) {
      if (!Array.isArray(items)) continue;

      const filtered = items.filter((item) => {
        if (item.tone) {
          return item.tone === toneKey || item.tone === "neutral";
        }
        if (subType === "gold" || subType === "iron") {
          return subType === toneKey;
        }
        return true;
      });

      allWords.push(...filtered);
    }

    const uniqueWords = allWords.filter(
      (item, idx, arr) =>
        arr.findIndex(
          (entry) =>
            (typeof entry === "string" ? entry : entry.word) ===
            (typeof item === "string" ? item : item.word),
        ) === idx,
    );

    if (!searchQuery.trim()) return uniqueWords;

    const q = searchQuery.trim().toLowerCase();
    return uniqueWords.filter((item) => {
      const wordStr = typeof item === "string" ? item : item.word;
      return wordStr.toLowerCase().includes(q);
    });
  }, [categoryData, isRawMode, searchQuery]);

  const displayedWords = useMemo(() => {
    if (showAllWords || processedWords.length <= 24) {
      return processedWords;
    }
    return processedWords.slice(0, 24);
  }, [processedWords, showAllWords]);

  const handleWordClick = (word) => {
    insertText(word);
    setInsertedWord(word);
    setTimeout(() => setInsertedWord(null), 1000);
  };

  return (
    <div className="space-y-3 font-sans">
      {/* Header Container */}
      <div className="rounded-2xl border border-[#232836] bg-gradient-to-b from-[#151822] via-[#0d0f16] to-[#0a0b10] p-3 shadow-lg space-y-3">
        {/* Title Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-[#1c212f] pb-2.5">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-400 shadow-[0_0_12px_rgba(99,102,241,0.15)]">
              <BookOpenText size={14} />
            </div>
            <div>
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-200">
                Vocabulary Vault
              </h4>
              <p className="text-[9px] text-gray-500">คลังคำศัพท์และคลังอารมณ์</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setVocabManagerOpen(true)}
            className="flex items-center gap-1 rounded-lg border border-[#262c3e] bg-[#111522] px-2 py-1 text-[9px] font-semibold text-gray-400 hover:border-indigo-500/40 hover:text-indigo-300 transition-all"
            title="เปิด Dictionary Manager"
          >
           
            <span>Manage</span>
          </button>
        </div>

        {/* Dual Tone Mode Selector (IRON vs GOLD) */}
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#1e2330] bg-[#080a0e] p-1">
          <button
            type="button"
            onClick={() => isRawMode && toggleRawMode()}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[10px] font-bold transition-all duration-150 ${
              !isRawMode
                ? "border border-purple-500/40 bg-gradient-to-r from-purple-500/20 via-indigo-500/15 to-violet-500/15 text-purple-200 shadow-[0_0_12px_rgba(168,85,247,0.15)]"
                : "border border-transparent text-gray-500 hover:text-gray-300 hover:bg-white/[0.02]"
            }`}
          >
            <Sparkles size={11} className={!isRawMode ? "text-purple-400" : ""} />
            <span>GOLD</span>
          </button>

          <button
            type="button"
            onClick={() => !isRawMode && toggleRawMode()}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[10px] font-bold transition-all duration-150 ${
              isRawMode
                ? "border border-rose-500/40 bg-gradient-to-r from-rose-500/20 via-red-500/15 to-orange-500/15 text-rose-200 shadow-[0_0_12px_rgba(244,63,94,0.15)]"
                : "border border-transparent text-gray-500 hover:text-gray-300 hover:bg-white/[0.02]"
            }`}
          >
            <Flame size={11} className={isRawMode ? "text-rose-400 animate-pulse" : ""} />
            <span>IRON</span>
          </button>
        </div> 

        {/* Category Picker */}
        <div className="relative">
          <select
            value={wordCat}
            onChange={(e) => setWordCat(e.target.value)}
            className="w-full appearance-none rounded-xl border border-[#272d3e] bg-[#10131d] px-3 py-1.5 pr-8 text-[11px] font-bold text-gray-200 outline-none hover:border-indigo-500/50 focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30 transition-all cursor-pointer truncate"
          >
            {Object.entries(CATEGORY_DEFINITIONS).map(([, cat]) => (
              <option key={cat.id} value={cat.id}>
                {cat.icon} {cat.label}
              </option>
            ))}
          </select>
          <ChevronDown
            size={12}
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500"
          />
        </div>

        {/* Search Bar & Filter Header */}
        <div className="flex items-center gap-2 pt-1 border-t border-[#1a1e2b]">
          <div className="relative flex-1">
            <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาคำศัพท์..."
              className="w-full rounded-lg border border-[#212635] bg-[#0c0e15] pl-7 pr-7 py-1 text-[10px] text-white outline-none placeholder:text-gray-600 focus:border-indigo-500/50 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
              >
                <X size={10} />
              </button>
            )}
          </div>
          <span className="text-[9px] font-mono text-gray-500 shrink-0">
            {processedWords.length} Words
          </span>
        </div>
      </div>

      {/* Words Grid Container */}
      <div className="rounded-2xl border border-[#222736] bg-[#0b0d14] p-3 shadow-inner space-y-2">
        {isCategoryLoading ? (
          <div className="py-8 text-center text-gray-500">
            <div className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent mb-1" />
            <p className="text-[10px]">กำลังโหลดคำศัพท์...</p>
          </div>
        ) : processedWords.length === 0 ? (
          <div className="py-8 text-center text-gray-500">
            <p className="text-xs font-semibold text-gray-400">ไม่พบคำศัพท์</p>
            <p className="text-[10px] text-gray-600 mt-1">
              {searchQuery
                ? `ไม่พบคำที่ตรงกับ "${searchQuery}"`
                : `ไม่มีคำศัพท์ในโหมด ${isRawMode ? "IRON" : "GOLD"}`}
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-1.5">
              {displayedWords.map((item, idx) => {
                const word = typeof item === "string" ? item : item.word;
                const intensity = typeof item === "object" ? item.intensity : 1;
                const itemTone = item.tone || "neutral";
                const isJustInserted = insertedWord === word;

                return (
                  <button
                    key={word + idx}
                    type="button"
                    onClick={() => handleWordClick(word)}
                    title={`Intensity: ${intensity}/5 | Tone: ${itemTone} (คลิกเพื่อแทรกคำนี้ในข้อความ)`}
                    className={`group inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-medium border transition-all duration-150 active:scale-95 ${
                      isJustInserted
                        ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.25)]"
                        : intensity >= 4
                          ? "bg-rose-950/20 border-rose-800/40 text-rose-300 hover:border-rose-500/60 hover:bg-rose-900/30 hover:shadow-sm"
                          : itemTone === "iron"
                            ? "bg-orange-950/20 border-orange-800/40 text-orange-300 hover:border-orange-500/60 hover:bg-orange-900/30 hover:shadow-sm"
                            : "bg-[#131622] border-[#222738] text-gray-300 hover:text-white hover:border-indigo-500/50 hover:bg-indigo-600/15 hover:shadow-sm"
                    }`}
                  >
                    <span>{word}</span>
                    {isJustInserted ? (
                      <Check size={10} className="text-emerald-400 animate-in zoom-in-50" />
                    ) : intensity >= 4 ? (
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-400 animate-pulse shrink-0" />
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Pagination / Expand Control */}
            {processedWords.length > 24 && (
              <div className="pt-2 border-t border-[#181c28] text-center">
                <button
                  type="button"
                  onClick={() => setShowAllWords(!showAllWords)}
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  <span>
                    {showAllWords
                      ? "แสดงย่อ (24 คำแรก)"
                      : `ดูคำศัพท์ทั้งหมด (${processedWords.length} คำ)`}
                  </span>
                  {showAllWords ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Aftermath Collapsible Accordion Section */}
      <div className="border-t border-[#1d2230] pt-2">
        <button
          type="button"
          onClick={() =>
            setVocabularyAftermathExpanded(!vocabularyAftermathExpanded)
          }
          className="flex w-full items-center justify-between rounded-xl border border-[#232836] bg-gradient-to-r from-[#121520] to-[#0c0e15] px-3 py-2 text-left transition-all hover:border-pink-500/40 hover:shadow-md"
        >
          <div className="flex items-center gap-1.5">
            <Zap size={12} className="text-pink-400" />
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-pink-400">
              Aftermath Sequences
            </h4>
          </div>
          <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-gray-400">
            {vocabularyAftermathExpanded ? "Hide" : "Show"}
            {vocabularyAftermathExpanded ? (
              <ChevronUp size={12} />
            ) : (
              <ChevronDown size={12} />
            )}
          </span>
        </button>

        {vocabularyAftermathExpanded && (
          <div className="mt-2 pl-0.5">
            <AftermathTab
              insertText={insertText}
              selectedAftermath={selectedAftermath}
              setSelectedAftermath={setSelectedAftermath}
              showHeading={false}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default VocabularyTab;

