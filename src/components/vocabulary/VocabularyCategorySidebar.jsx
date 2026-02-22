import React from "react";
import { Sparkles } from "lucide-react";
import { CATEGORY_ICONS } from "./vocabularyConstants";

const VocabularyCategorySidebar = ({
  categories,
  activeCategory,
  setActiveCategory,
}) => {
  return (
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
  );
};

export default VocabularyCategorySidebar;
