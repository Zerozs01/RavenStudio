import React from "react";
import { SlidersHorizontal } from "lucide-react";

const DEFAULT_FILTERS = {
  sortBy: "name_asc",
  rating: 0,
  ratingMin: 0,
  ratingMax: 5,
  unratedOnly: false,
  includedTags: [],
  excludedTags: [],
  fileTypes: [],
};

const ResearchFilterPanel = ({
  filterPanelOpen,
  setFilterPanelOpen,
  currentFilters,
  setCurrentFilters,
  dbTags,
}) => {
  if (!filterPanelOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-[190]" onClick={() => setFilterPanelOpen(false)} />
      <div className="fixed right-6 top-20 z-[200] w-80 bg-[#0d0d0d] border border-white/10 rounded-2xl shadow-2xl shadow-black/80 animate-in slide-in-from-right-5 duration-200">
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <SlidersHorizontal size={16} className="text-indigo-400" /> Filters
          </h3>
          <button
            onClick={() => setCurrentFilters(DEFAULT_FILTERS)}
            className="text-xs text-red-400 hover:text-red-300"
          >
            Reset All
          </button>
        </div>

        <div className="p-4 space-y-5 max-h-[70vh] overflow-y-auto custom-scrollbar">
          <div>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Sort By</p>
            <div className="grid grid-cols-4 gap-1">
              {[
                { id: "name_asc", label: "A→Z" },
                { id: "name_desc", label: "Z→A" },
                { id: "newest", label: "New" },
                { id: "oldest", label: "Old" },
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => setCurrentFilters((f) => ({ ...f, sortBy: s.id }))}
                  className={`px-2 py-1.5 text-[10px] font-bold rounded-lg border transition-all ${
                    currentFilters.sortBy === s.id
                      ? "bg-indigo-600 border-indigo-500 text-white"
                      : "bg-white/5 border-white/10 text-gray-400 hover:text-white hover:bg-white/10"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1 mt-1">
              {[
                { id: "rating_high", label: "⭐ High" },
                { id: "rating_low", label: "⭐ Low" },
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => setCurrentFilters((f) => ({ ...f, sortBy: s.id }))}
                  className={`px-2 py-1.5 text-[10px] font-bold rounded-lg border transition-all ${
                    currentFilters.sortBy === s.id
                      ? "bg-indigo-600 border-indigo-500 text-white"
                      : "bg-white/5 border-white/10 text-gray-400 hover:text-white hover:bg-white/10"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Rating</p>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs text-gray-500">Only:</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() =>
                      setCurrentFilters((f) => ({
                        ...f,
                        rating: f.rating === star ? 0 : star,
                        unratedOnly: false,
                      }))
                    }
                    className={`text-lg transition-colors ${currentFilters.rating >= star ? "text-yellow-400" : "text-gray-700 hover:text-yellow-600"}`}
                  >
                    ★
                  </button>
                ))}
                <button
                  onClick={() => setCurrentFilters((f) => ({ ...f, unratedOnly: !f.unratedOnly, rating: 0 }))}
                  className={`text-[10px] font-bold px-2 py-0.5 rounded border ml-2 ${
                    currentFilters.unratedOnly
                      ? "bg-amber-600 border-amber-500 text-white"
                      : "bg-white/5 border-white/10 text-gray-500 hover:text-white"
                  }`}
                >
                  ☆ None
                </button>
              </div>
            </div>
          </div>

          <div>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">File Types</p>
            <div className="flex flex-wrap gap-1">
              {["jpg", "png", "webp", "gif", "mp4", "pdf", "zip", "rar"].map((ext) => (
                <button
                  key={ext}
                  onClick={() =>
                    setCurrentFilters((f) => ({
                      ...f,
                      fileTypes: f.fileTypes.includes(ext)
                        ? f.fileTypes.filter((t) => t !== ext)
                        : [...f.fileTypes, ext],
                    }))
                  }
                  className={`px-2 py-1 text-[10px] font-bold uppercase rounded-lg border transition-all ${
                    currentFilters.fileTypes.includes(ext)
                      ? "bg-emerald-600 border-emerald-500 text-white"
                      : "bg-white/5 border-white/10 text-gray-500 hover:text-white hover:bg-white/10"
                  }`}
                >
                  {ext}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">
              Tags <span className="text-gray-700">({dbTags.length} available)</span>
            </p>
            {currentFilters.includedTags.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-2">
                {currentFilters.includedTags.map((tag) => (
                  <span
                    key={tag}
                    onClick={() =>
                      setCurrentFilters((f) => ({
                        ...f,
                        includedTags: f.includedTags.filter((t) => t !== tag),
                      }))
                    }
                    className="px-2 py-0.5 text-[10px] font-bold bg-emerald-900/30 text-emerald-400 rounded-full border border-emerald-800 cursor-pointer hover:bg-emerald-800"
                  >
                    ✓ {tag}
                  </span>
                ))}
              </div>
            )}
            {currentFilters.excludedTags.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-2">
                {currentFilters.excludedTags.map((tag) => (
                  <span
                    key={tag}
                    onClick={() =>
                      setCurrentFilters((f) => ({
                        ...f,
                        excludedTags: f.excludedTags.filter((t) => t !== tag),
                      }))
                    }
                    className="px-2 py-0.5 text-[10px] font-bold bg-red-900/30 text-red-400 rounded-full border border-red-800 cursor-pointer hover:bg-red-800"
                  >
                    ✕ {tag}
                  </span>
                ))}
              </div>
            )}
            <div className="max-h-32 overflow-y-auto space-y-1">
              {dbTags.filter((t) => !t.isTrashed).slice(0, 20).map((tag) => (
                <div key={tag.id} className="flex items-center justify-between py-1 px-2 rounded hover:bg-white/5 group">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: tag.color || "#6366f1" }} />
                    <span className="text-xs text-gray-300">{tag.title}</span>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => {
                        if (!currentFilters.includedTags.includes(tag.title)) {
                          setCurrentFilters((f) => ({
                            ...f,
                            includedTags: [...f.includedTags, tag.title],
                            excludedTags: f.excludedTags.filter((t) => t !== tag.title),
                          }));
                        }
                      }}
                      className={`p-1 rounded text-[10px] ${
                        currentFilters.includedTags.includes(tag.title)
                          ? "bg-emerald-600 text-white"
                          : "bg-white/10 text-gray-400 hover:bg-emerald-600 hover:text-white"
                      }`}
                    >
                      ✓
                    </button>
                    <button
                      onClick={() => {
                        if (!currentFilters.excludedTags.includes(tag.title)) {
                          setCurrentFilters((f) => ({
                            ...f,
                            excludedTags: [...f.excludedTags, tag.title],
                            includedTags: f.includedTags.filter((t) => t !== tag.title),
                          }));
                        }
                      }}
                      className={`p-1 rounded text-[10px] ${
                        currentFilters.excludedTags.includes(tag.title)
                          ? "bg-red-600 text-white"
                          : "bg-white/10 text-gray-400 hover:bg-red-600 hover:text-white"
                      }`}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ResearchFilterPanel;
