import React from "react";
import { SlidersHorizontal } from "lucide-react";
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

      <div className="absolute right-0 top-12 z-[200] w-72 bg-[#0d0d0d] border border-white/10 rounded-2xl shadow-2xl shadow-black/80 animate-in slide-in-from-right-5 duration-200">
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <SlidersHorizontal size={16} className="text-indigo-400" /> Filters
          </h3>
          <button
            onClick={() => setCurrentFilters(DEFAULT_HOME_FILTERS)}
            className="text-xs text-red-400 hover:text-red-300"
          >
            Reset All
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Sort By</p>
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
      </div>
    </>
  );
};

export default HomeFilterPanel;
