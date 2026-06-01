import React, { useState, useRef, useEffect } from "react";
import { Filter, X, Check } from "lucide-react";
import { WRITER_EDITORIAL_FILTER_DEFINITIONS } from "../../utils/writerEditorialFilters";

const EditorialFilterDropdown = ({
  activeFilterKeys,
  countsByKey,
  onToggleFilter,
  onClearFilters,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const hasActiveFilters = activeFilterKeys.length > 0;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative inline-block ml-4" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all text-[10px] font-black uppercase tracking-wider ${
          hasActiveFilters
            ? "bg-amber-500/10 border-amber-500/30 text-amber-400"
            : "bg-white/[0.03] border-white/5 text-gray-500 hover:text-gray-300 hover:bg-white/[0.05]"
        }`}
      >
        <Filter size={12} className={hasActiveFilters ? "text-amber-400" : "text-gray-500"} />
        <span>Filters</span>
        {hasActiveFilters && (
          <span className="ml-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[8px] text-black">
            {activeFilterKeys.length}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-2 w-56 z-50 rounded-xl border border-white/10 bg-[#16181d] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-150">
          <div className="p-3 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
            <span className="text-[9px] font-black uppercase tracking-widest text-gray-400">Editorial Filters</span>
            {hasActiveFilters && (
              <button 
                onClick={onClearFilters}
                className="text-[9px] text-amber-500 hover:text-amber-400 font-bold"
              >
                Clear All
              </button>
            )}
          </div>
          <div className="p-1">
            {WRITER_EDITORIAL_FILTER_DEFINITIONS.map((definition) => {
              const isActive = activeFilterKeys.includes(definition.key);
              const count = countsByKey?.[definition.key] || 0;

              return (
                <button
                  key={definition.key}
                  onClick={() => onToggleFilter?.(definition.key)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-all text-[10px] font-bold ${
                    isActive 
                      ? "bg-amber-500/10 text-amber-400" 
                      : "text-gray-400 hover:bg-white/[0.05] hover:text-gray-200"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`flex h-4 w-4 items-center justify-center rounded border ${
                      isActive ? "border-amber-500/50 bg-amber-500" : "border-white/10"
                    }`}>
                      {isActive && <Check size={10} className="text-black" />}
                    </div>
                    <span>{definition.label}</span>
                  </div>
                  <span className="font-mono text-[9px] opacity-40">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default EditorialFilterDropdown;
