import React from "react";
import { CheckCircle2 } from "lucide-react";

const ProjectTagsSection = ({ target, dbTags, onToggleTag }) => {
  return (
    <div className="p-2 border-t border-white/5">
      <label className="text-[8px] text-gray-600 uppercase font-bold px-2 mb-1 block">
        Tags
      </label>
      <div className="max-h-32 overflow-y-auto px-1 space-y-0.5 custom-scrollbar">
        {dbTags.map((tag) => {
          const isApplied = (target?.tags || []).includes(tag.id);
          return (
            <button
              key={tag.id}
              onClick={(e) => {
                e.stopPropagation();
                onToggleTag(tag.id, isApplied);
              }}
              className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-[10px] transition-colors ${
                isApplied ? "bg-indigo-900/20 text-indigo-300" : "text-gray-400 hover:bg-white/5"
              }`}
            >
              <div
                className={`w-3 h-3 rounded-sm border flex items-center justify-center transition-colors ${
                  isApplied ? "border-indigo-500 bg-indigo-500" : "border-gray-700"
                }`}
              >
                {isApplied && <CheckCircle2 size={8} className="text-white" />}
              </div>
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: tag.color || "#444" }}
              ></span>
              <span className="truncate flex-1 text-left">{tag.title}</span>
            </button>
          );
        })}
        {dbTags.length === 0 && (
          <div className="text-[9px] text-gray-600 italic px-2 py-1 text-center">No tags created</div>
        )}
      </div>
    </div>
  );
};

export default ProjectTagsSection;
