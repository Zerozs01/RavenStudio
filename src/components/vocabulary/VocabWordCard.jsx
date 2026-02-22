import React from "react";
import { Check } from "lucide-react";
import { INTENSITY_COLORS } from "./vocabularyConstants";

const VocabWordCard = ({ item, compact = false, onInsert, onCopy, isCopied }) => {
  const toneColor =
    item.tone === "iron" || item.subType === "iron"
      ? "border-red-500/30 bg-red-900/10"
      : item.tone === "gold" || item.subType === "gold"
        ? "border-amber-500/30 bg-amber-900/10"
        : "border-white/10 bg-white/5";

  if (compact) {
    return (
      <button
        onClick={onInsert}
        onContextMenu={(event) => {
          event.preventDefault();
          onCopy(event);
        }}
        className={`group relative px-3 py-1.5 rounded-lg border text-xs font-medium transition-all hover:scale-105 ${toneColor} ${
          item.intensity >= 4 ? "text-red-300" : "text-gray-300"
        }`}
        title={`Intensity: ${item.intensity} | Tags: ${(item.tags || []).join(", ")}`}
      >
        {item.word}
        <span
          className={`absolute -top-1 -right-1 w-3 h-3 rounded-full text-[7px] font-bold flex items-center justify-center ${INTENSITY_COLORS[item.intensity]} text-white`}
        >
          {item.intensity}
        </span>
        {isCopied && (
          <span className="absolute inset-0 flex items-center justify-center bg-green-600 rounded-lg text-white text-[10px]">
            <Check size={12} />
          </span>
        )}
      </button>
    );
  }

  return (
    <div
      onClick={onInsert}
      onContextMenu={(event) => {
        event.preventDefault();
        onCopy(event);
      }}
      className={`group relative p-3 rounded-xl border cursor-pointer transition-all hover:scale-[1.02] ${toneColor}`}
    >
      <div className="flex items-start justify-between mb-1">
        <span className={`text-sm font-bold ${item.intensity >= 4 ? "text-red-300" : "text-white"}`}>
          {item.word}
        </span>
        <span
          className={`w-5 h-5 rounded-full text-[9px] font-bold flex items-center justify-center ${INTENSITY_COLORS[item.intensity]} text-white`}
        >
          {item.intensity}
        </span>
      </div>
      <div className="flex flex-wrap gap-1 mt-2">
        {(item.tags || []).slice(0, 3).map((tag, index) => (
          <span key={index} className="px-1.5 py-0.5 bg-black/30 rounded text-[8px] text-gray-500">
            #{tag}
          </span>
        ))}
      </div>
      {isCopied && (
        <div className="absolute inset-0 flex items-center justify-center bg-green-600/90 rounded-xl text-white text-xs">
          <Check size={16} className="mr-1" /> Copied!
        </div>
      )}
    </div>
  );
};

export default VocabWordCard;
