import React from "react";
import { ChevronDown, ChevronRight, Search } from "lucide-react";
import VocabWordCard from "./VocabWordCard";

const VocabularyResultsPanel = ({
  searchQuery,
  filteredVocabulary,
  expandedSubTypes,
  toggleSubType,
  handleWordClick,
  copyWord,
  copiedWord,
  isLoadingBuiltIn = false,
}) => {
  if (isLoadingBuiltIn) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500">
        <Search size={32} className="mb-3 opacity-30 animate-pulse" />
        <p className="text-sm">Loading vocabulary...</p>
      </div>
    );
  }

  if (searchQuery && filteredVocabulary.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500">
        <Search size={40} className="mb-3 opacity-30" />
        <p className="text-sm">ไม่พบคำศัพท์ที่ค้นหา</p>
      </div>
    );
  }

  if (searchQuery) {
    return (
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
              onCopy={(event) => copyWord(item.word, event)}
              isCopied={copiedWord === item.word}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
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
                    onCopy={(event) => copyWord(item.word, event)}
                    isCopied={copiedWord === item.word}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default VocabularyResultsPanel;
