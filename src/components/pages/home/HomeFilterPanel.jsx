import React from "react";
import { DEFAULT_HOME_FILTERS } from "../../../hooks/useHomeFilters";

const SORT_OPTIONS = [
  { id: "name_asc", label: "A→Z" },
  { id: "name_desc", label: "Z→A" },
  { id: "newest", label: "New" },
  { id: "oldest", label: "Old" },
];

const HomeFilterPanel = ({
  filterPanelOpen,
  setFilterPanelOpen,
  currentFilters,
  setCurrentFilters,
}) => {
  if (!filterPanelOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-[190]" onClick={() => setFilterPanelOpen(false)} />

      <div className="absolute right-0 top-11 z-[200] w-64 bg-[#0d0d0d] border border-white/10 rounded-2xl shadow-2xl shadow-black/80 animate-in fade-in slide-in-from-top-2 duration-150 p-3">
        <div>
          <div className="flex items-center justify-between mb-2 px-0.5">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
              Sort By
            </span>
            <button
              type="button"
              onClick={() => setCurrentFilters(DEFAULT_HOME_FILTERS)}
              className="text-[10px] font-bold text-red-400 hover:text-red-300 transition-colors"
            >
              Reset All
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {SORT_OPTIONS.map((option) => (
              <button
                key={option.id}
                onClick={() => setCurrentFilters((prev) => ({ ...prev, sortBy: option.id }))}
                className={`px-2 py-1.5 text-[10px] font-bold rounded-lg border transition-all ${
                  currentFilters.sortBy === option.id
                    ? "bg-indigo-600 border-indigo-500 text-white"
                    : "bg-white/5 border-white/10 text-gray-400 hover:text-white hover:bg-white/10"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
};

export default HomeFilterPanel;
