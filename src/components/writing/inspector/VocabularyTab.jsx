import React, { useEffect, useState } from "react";
import { Flame, Maximize2 } from "lucide-react";
import { CATEGORY_DEFINITIONS } from "../../../data/vocabularyDefinitions";
import { loadVocabularyCategory } from "../../../data/vocabularyLoader";

const VocabularyTab = ({
  isRawMode,
  toggleRawMode,
  wordCat,
  setWordCat,
  insertText,
  setVocabManagerOpen,
}) => {
  const [categoryData, setCategoryData] = useState({});
  const [isCategoryLoading, setIsCategoryLoading] = useState(false);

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
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-[9px] font-black text-indigo-500 uppercase tracking-widest">Vocabulary</h4>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setVocabManagerOpen(true)}
            className="p-1 hover:bg-white/10 rounded transition-colors"
            title="Open Vocabulary Manager"
          >
            <Maximize2 size={12} className="text-gray-500 hover:text-indigo-400" />
          </button>
          <div
            onClick={toggleRawMode}
            className={`flex items-center gap-1 px-2 py-0.5 rounded-full cursor-pointer border text-[7px] font-black tracking-widest transition-all ${
              isRawMode
                ? "bg-red-950/30 border-red-600 text-red-500"
                : "bg-purple-950/30 border-purple-600 text-purple-400"
            }`}
          >
            <Flame size={8} /> {isRawMode ? "IRON" : "GOLD"}
          </div>
          <select
            value={wordCat}
            onChange={(e) => setWordCat(e.target.value)}
            className="bg-[#111] text-xs font-bold text-gray-400 border border-white/10 rounded-md px-2 py-1 outline-none hover:border-indigo-500/50 transition-colors cursor-pointer"
          >
            {Object.entries(CATEGORY_DEFINITIONS).map(([, cat]) => (
              <option key={cat.id} value={cat.id}>
                {cat.icon} {cat.label.toUpperCase()}
              </option>
            ))}
          </select>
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
    </div>
  );
};

export default VocabularyTab;
