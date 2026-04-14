import React from "react";
import { X } from "lucide-react";
import { WRITER_EDITORIAL_FILTER_DEFINITIONS } from "../../utils/writerEditorialFilters";

const WriterEditorialFilterBar = ({
  activeFilterKeys,
  countsByKey,
  totalVisibleScenes,
  totalScenes,
  onToggleFilter,
  onClearFilters,
}) => {
  const hasActiveFilters = activeFilterKeys.length > 0;

  return (
    <div className="border-t border-[#161920] px-5 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[8px] font-black uppercase tracking-[0.18em] text-gray-600">
            Editorial Filters
          </span>
          {WRITER_EDITORIAL_FILTER_DEFINITIONS.map((definition) => {
            const isActive = activeFilterKeys.includes(definition.key);
            const count = countsByKey?.[definition.key] || 0;

            return (
              <button
                key={definition.key}
                type="button"
                onClick={() => onToggleFilter?.(definition.key)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[8px] font-black uppercase tracking-[0.14em] transition-all ${
                  isActive
                    ? "border-[#4a5466] bg-white/[0.08] text-white"
                    : "border-[#222730] text-gray-500 hover:border-[#363d49] hover:text-gray-300"
                }`}
              >
                <span>{definition.shortLabel}</span>
                <span className="font-mono text-[8px] text-gray-400">{count}</span>
              </button>
            );
          })}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1 rounded-full border border-transparent px-2 py-1 text-[8px] font-black uppercase tracking-[0.14em] text-gray-500 transition-colors hover:text-gray-300"
            >
              <X size={10} />
              Clear
            </button>
          )}
        </div>

        <div className="text-right text-[8px] font-mono uppercase tracking-[0.16em] text-gray-600">
          <div>
            {totalVisibleScenes} visible / {totalScenes} scenes
          </div>
          <div className={hasActiveFilters ? "text-amber-300/70" : "text-gray-700"}>
            {hasActiveFilters ? "matching all active filters" : "showing full manuscript"}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WriterEditorialFilterBar;
