import React, { useMemo } from "react";
import { Calendar, Gauge, Network, Plus, Search, Settings, Trash2 } from "lucide-react";
import CanvasThumbnailPreview from "./CanvasThumbnailPreview";

const CanvasListMode = ({
  isLoading,
  filteredCanvases,
  searchTerm,
  setSearchTerm,
  onOpenNewCanvas,
  onCreateBenchmarkCanvas,
  onOpenCanvas,
  onOpenSettings,
  onDeleteCanvas,
  onOpenContextMenu,
  dbTags,
}) => {
  const benchmarkFlagFromQuery =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("bench") === "1";
  const benchmarkFlagFromStorage =
    typeof window !== "undefined" &&
    window.localStorage?.getItem("raven:canvas:benchmark") === "1";
  const canCreateBenchmark =
    import.meta.env.DEV &&
    (benchmarkFlagFromQuery || benchmarkFlagFromStorage) &&
    typeof onCreateBenchmarkCanvas === "function";
  const tagById = useMemo(() => {
    const map = new Map();
    (dbTags || []).forEach((tag) => {
      if (tag?.id) map.set(tag.id, tag);
    });
    return map;
  }, [dbTags]);

  return (
    <div className="w-full h-full flex flex-col overflow-y-auto custom-scrollbar font-sans pb-40 animate-in fade-in duration-300">
      {/* Top Page Header (Full Width Edge-to-Edge) */}
      <div className="w-full border-b border-[#212638] bg-gradient-to-r from-[#141824] via-[#0f121d] to-[#0a0c13] px-6 py-4 shadow-xl sticky top-0 z-20 backdrop-blur-md electron-drag">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 w-full">
          {/* Title & Subtitle */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
              <Network size={18} />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h3 className="text-xl font-black italic uppercase tracking-wider bg-gradient-to-r from-white via-amber-100 to-amber-300 bg-clip-text text-transparent">
                  Canvas Directory
                </h3>
                <span className="text-[10px] font-mono font-bold bg-[#141824] px-2.5 py-0.5 rounded-full text-amber-300 border border-[#232a3d]">
                  {filteredCanvases.length} Canvases
                </span>
              </div>
              <p className="text-[11px] text-gray-400 font-medium">
                ผืนผ้าใบและแผนผังความสัมพันธ์ของเนื้อหาในโปรเจกต์
              </p>
            </div>
          </div>

          {/* Right Controls: Search & Action Button */}
          <div className="flex items-center gap-3 w-full md:w-auto pr-36">
            {/* Search Input */}
            <div className="relative flex-1 md:w-72">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="ค้นหา Canvas..."
                className="w-full bg-[#0d1017] border border-[#252b3c] rounded-2xl pl-10 pr-4 py-1.5 text-xs text-white placeholder-gray-500 outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/30 transition-all shadow-inner"
              />
            </div>

            {canCreateBenchmark && (
              <button
                onClick={onCreateBenchmarkCanvas}
                className="inline-flex items-center gap-2 bg-[#1a1a1a] hover:bg-[#222] text-amber-300 font-bold text-xs px-4 py-2 rounded-2xl border border-amber-500/30 transition-all shrink-0"
                title="Create benchmark canvas (320 nodes / 480 edges)"
              >
                <Gauge size={14} /> Benchmark 320/480
              </button>
            )}

            <button
              onClick={onOpenNewCanvas}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 px-5 py-2 rounded-2xl text-gray-950 font-bold text-xs shadow-lg shadow-amber-500/25 hover:brightness-110 active:scale-95 transition-all shrink-0 border border-amber-300/30"
            >
              <Plus size={15} strokeWidth={2.5} />
              <span>NEW CANVAS</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="w-full px-6 py-6 flex-1">
        {isLoading ? (
          <div className="text-center py-20">
            <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-gray-600 mt-4">Loading canvases...</p>
          </div>
        ) : filteredCanvases.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed border-white/10 rounded-3xl">
            <Network size={64} className="mx-auto text-gray-800 mb-4" />
            <h3 className="text-xl font-black text-gray-600 uppercase tracking-widest mb-2">
              {searchTerm ? "ไม่พบผลลัพธ์" : "ยังไม่มี Canvas"}
            </h3>
            <p className="text-gray-700 text-sm mb-6">
              {searchTerm ? "ลองค้นหาด้วยคำอื่น" : "สร้าง Canvas ใหม่เพื่อวาดแผนผังความสัมพันธ์"}
            </p>
            {!searchTerm && (
              <div className="flex items-center justify-center gap-2">
                {canCreateBenchmark && (
                  <button
                    onClick={onCreateBenchmarkCanvas}
                    className="px-4 py-2 bg-[#1a1a1a] hover:bg-[#222] text-amber-300 font-bold text-xs rounded-2xl border border-amber-500/30 transition-colors"
                  >
                    <Gauge size={14} className="inline mr-2" />
                    Benchmark 320/480
                  </button>
                )}
                <button
                  onClick={onOpenNewCanvas}
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 px-5 py-2 rounded-2xl text-gray-950 font-bold text-xs shadow-lg shadow-amber-500/25 hover:brightness-110 active:scale-95 transition-all border border-amber-300/30"
                >
                  <Plus size={15} strokeWidth={2.5} /> สร้าง Canvas แรก
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCanvases.map((canvas) => (
              <div
                key={canvas.id}
                className="group bg-[#0d0d0d] border border-white/10 rounded-2xl overflow-hidden hover:border-[#FF8705]/50 transition-all hover:shadow-xl hover:shadow-[#FF8705]/10 cursor-pointer"
                onClick={() => onOpenCanvas(canvas)}
                onContextMenu={(e) => onOpenContextMenu(e, canvas)}
              >
                <div className="h-40 bg-[#050505] relative overflow-hidden">
                  {canvas.cover ? (
                    <img
                      src={canvas.cover}
                      className="w-full h-full object-cover opacity-60 group-hover:opacity-40 transition-all duration-500 group-hover:scale-105"
                      alt="Cover"
                    />
                  ) : (
                    <CanvasThumbnailPreview nodes={canvas.nodes} edges={canvas.edges} />
                  )}

                  <div className="absolute top-3 left-3 flex gap-2 z-10">
                    <span className="text-[9px] bg-black/50 backdrop-blur px-2 py-1 rounded-full text-gray-400 font-mono">
                      {canvas.nodes?.length || 0} nodes
                    </span>
                    <span className="text-[9px] bg-black/50 backdrop-blur px-2 py-1 rounded-full text-gray-400 font-mono">
                      {canvas.edges?.length || 0} edges
                    </span>
                  </div>

                  <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 z-10">
                    <button
                      onClick={(e) => onOpenSettings(e, canvas)}
                      className="p-2 bg-black/60 hover:bg-indigo-600 rounded-lg text-white transition-colors backdrop-blur-sm"
                      title="Settings"
                    >
                      <Settings size={14} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteCanvas(canvas.id);
                      }}
                      className="p-2 bg-black/60 hover:bg-red-500 rounded-lg text-white transition-colors backdrop-blur-sm"
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="p-4">
                  <h3 className="font-bold text-white truncate mb-1">{canvas.name}</h3>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[10px] text-gray-600">
                      <Calendar size={10} />
                      <span>
                        {canvas.updatedAt
                          ? new Date(canvas.updatedAt).toLocaleDateString("th-TH")
                          : "Unknown date"}
                      </span>
                    </div>
                    {canvas.tags && canvas.tags.length > 0 && (
                      <div className="flex gap-1 flex-wrap">
                        {canvas.tags.slice(0, 3).map((tagId, index) => {
                          const tagObj = tagById.get(tagId);
                          const color = tagObj ? tagObj.color : "#6b7280";
                          return (
                            <div
                              key={`${tagId}-${index}`}
                              className="w-2 h-2 rounded-full ring-1 ring-white/10"
                              style={{ backgroundColor: color }}
                            />
                          );
                        })}
                        {canvas.tags.length > 3 && (
                          <div className="text-[8px] text-gray-500">
                            +{canvas.tags.length - 3}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CanvasListMode;
