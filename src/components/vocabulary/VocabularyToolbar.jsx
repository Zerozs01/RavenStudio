import React from "react";
import { Search } from "lucide-react";
import {
  INTENSITY_COLORS,
  INTENSITY_LABELS,
  TONE_OPTIONS,
} from "./vocabularyConstants";

const VocabularyToolbar = ({
  searchQuery,
  setSearchQuery,
  activeTone,
  setActiveTone,
  maxIntensity,
  setMaxIntensity,
}) => {
  return (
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
  );
};

export default VocabularyToolbar;
