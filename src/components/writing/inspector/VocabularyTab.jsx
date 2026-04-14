import React, { useEffect, useState } from "react";
import { BookOpenText, ChevronDown, ChevronUp, Flame } from "lucide-react";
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

  return (
    <div className="space-y-3">
      <div className="mb-3 space-y-2 px-1.5">
        <div className="flex items-center justify-between gap-2">
          <h4 className="pl-0.5 text-[9px] font-black text-indigo-500 uppercase tracking-widest">Vocabulary</h4>
          <button
            onClick={() => setVocabManagerOpen(true)}
            className="p-1 hover:bg-white/10 rounded transition-colors"
            title="Open Dictionary"
          >
            <BookOpenText size={12} className="text-gray-500 hover:text-indigo-400" />
          </button>
        </div>
        <div className="flex items-center justify-between gap-2">
          <div
            onClick={toggleRawMode}
            className={`flex h-6 items-center gap-1 px-2 rounded-full cursor-pointer border text-[7px] font-black tracking-widest transition-all ${
              isRawMode
                ? "bg-red-950/30 border-red-600 text-red-500"
                : "bg-purple-950/30 border-purple-600 text-purple-400"
            }`}
          >
            <Flame size={8} /> {isRawMode ? "IRON" : "GOLD"}
          </div>
          <div className="relative w-[8.5rem] shrink-0">
            <select
              value={wordCat}
              onChange={(e) => setWordCat(e.target.value)}
              className="h-6 w-full appearance-none bg-[#111] text-[10px] font-bold text-gray-300 border border-white/10 rounded-md pl-2 pr-6 outline-none hover:border-indigo-500/50 transition-colors cursor-pointer truncate"
            >
              {Object.entries(CATEGORY_DEFINITIONS).map(([, cat]) => (
                <option key={cat.id} value={cat.id}>
                  {cat.icon} {cat.label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={11}
              className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-500"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(() => {
          if (isCategoryLoading) {
            return <span className="text-[8px] text-gray-600">Loading vocabulary...</span>;
          }

          const catData = categoryData;
          if (!catData || Object.keys(catData).length === 0) {
            return <span className="text-[8px] text-gray-600">No data for this category</span>;
          }

          const toneKey = isRawMode ? "iron" : "gold";
          let allWords = [];

          for (const [subType, items] of Object.entries(catData)) {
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
            (item, idx, arr) => arr.findIndex((entry) => entry.word === item.word) === idx
          );

          if (uniqueWords.length === 0) {
            return <span className="text-[8px] text-gray-600">No words for {toneKey.toUpperCase()} mode</span>;
          }

          return uniqueWords.slice(0, 24).map((item, idx) => {
            const word = typeof item === "string" ? item : item.word;
            const intensity = typeof item === "object" ? item.intensity : 1;
            const itemTone = item.tone || "neutral";
            return (
              <button
                key={word + idx}
                onClick={() => insertText(word)}
                className={`px-3 py-1.5 bg-[#151515] hover:bg-indigo-900/20 rounded-md text-xs border transition-all font-medium ${
                  intensity >= 4
                    ? "text-red-400 border-red-900/30 hover:border-red-500/50"
                    : itemTone === "iron"
                      ? "text-orange-400 border-white/5 hover:border-orange-500/50"
                      : "text-gray-400 hover:text-white border-white/5 hover:border-indigo-500/50"
                }`}
                title={`Intensity: ${intensity} | Tone: ${itemTone}`}
              >
                {word}
              </button>
            );
          });
        })()}
      </div>

      <div className="border-t border-white/5 pt-3">
        <button
          type="button"
          onClick={() =>
            setVocabularyAftermathExpanded(!vocabularyAftermathExpanded)
          }
          className="flex w-full items-center justify-between rounded-lg border border-[#2a2e36] bg-[#0f1117] px-2.5 py-2 text-left transition-all hover:border-pink-400/40"
        >
          <h4 className="text-[9px] font-black uppercase tracking-widest text-pink-400">
            Aftermath
          </h4>
          <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-[0.12em] text-gray-400">
            {vocabularyAftermathExpanded ? "Hide" : "Show"}
            {vocabularyAftermathExpanded ? (
              <ChevronUp size={12} />
            ) : (
              <ChevronDown size={12} />
            )}
          </span>
        </button>

        {vocabularyAftermathExpanded && (
          <div className="mt-2">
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
