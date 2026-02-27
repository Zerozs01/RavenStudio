import React, { useMemo } from "react";
import { Calendar, Gauge, Network, Plus, Search, Settings, Trash2 } from "lucide-react";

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
    <div className="min-h-screen bg-[#080808] p-8 animate-in fade-in">
      <div className="max-w-6xl mx-auto mb-8">
        <div className="flex items-center justify-between">
          <div className="border-l-4 border-[#FF8705] pl-6">
            <h1 className="text-4xl font-black text-white uppercase tracking-wider flex items-center gap-4">
              <Network className="text-[#FF8705]" size={36} />
              Plotting Canvas
            </h1>
            <p className="text-gray-600 text-sm mt-1 font-mono uppercase tracking-widest">
              The Conspiracy Board • แผนผังความสัมพันธ์และการวางพล็อต
            </p>
          </div>

          <div className="flex items-center gap-2">
            {canCreateBenchmark && (
              <button
                onClick={onCreateBenchmarkCanvas}
                className="flex items-center gap-2 px-4 py-3 bg-[#1a1a1a] hover:bg-[#222] text-amber-300 font-black rounded-xl border border-amber-500/30 transition-all"
                title="Create benchmark canvas (320 nodes / 480 edges)"
              >
                <Gauge size={16} /> Benchmark 320/480
              </button>
            )}
            <button
              onClick={onOpenNewCanvas}
              className="flex items-center gap-2 px-6 py-3 bg-[#FF8705] hover:brightness-110 text-white font-black rounded-xl shadow-lg shadow-[#FF8705]/20 transition-all hover:scale-105"
            >
              <Plus size={18} /> New Canvas
            </button>
          </div>
        </div>

        <div className="mt-6 relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="ค้นหา Canvas..."
            className="w-full bg-[#0d0d0d] border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder-gray-600 outline-none focus:border-[#FF8705] transition-colors"
          />
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        {isLoading ? (
          <div className="text-center py-20">
            <div className="w-8 h-8 border-2 border-red-600 border-t-transparent rounded-full animate-spin mx-auto" />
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
                    className="px-4 py-3 bg-[#1a1a1a] hover:bg-[#222] text-amber-300 font-bold rounded-xl border border-amber-500/30 transition-colors"
                  >
                    <Gauge size={14} className="inline mr-2" />
                    Benchmark 320/480
                  </button>
                )}
                <button
                  onClick={onOpenNewCanvas}
                  className="px-6 py-3 bg-[#FF8705] hover:brightness-110 text-white font-bold rounded-xl transition-colors"
                >
                  <Plus size={16} className="inline mr-2" /> สร้าง Canvas แรก
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCanvases.map((canvas) => (
              <div
                key={canvas.id}
                className="group bg-[#0d0d0d] border border-white/10 rounded-2xl overflow-hidden hover:border-red-500/50 transition-all hover:shadow-xl hover:shadow-red-900/10 cursor-pointer"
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
                    <div className="absolute inset-0 bg-gradient-to-br from-red-950/20 to-black">
                      <div className="absolute inset-0 opacity-30">
                        <div className="absolute w-3 h-3 bg-indigo-500 rounded-full top-1/4 left-1/4" />
                        <div className="absolute w-3 h-3 bg-emerald-500 rounded-full top-1/3 right-1/3" />
                        <div className="absolute w-3 h-3 bg-pink-500 rounded-full bottom-1/4 left-1/2" />
                        <svg className="absolute inset-0 w-full h-full">
                          <line
                            x1="25%"
                            y1="25%"
                            x2="67%"
                            y2="33%"
                            stroke="#ef4444"
                            strokeWidth="2"
                            opacity="0.5"
                          />
                          <line
                            x1="67%"
                            y1="33%"
                            x2="50%"
                            y2="75%"
                            stroke="#ef4444"
                            strokeWidth="2"
                            opacity="0.5"
                          />
                        </svg>
                      </div>
                    </div>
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
                      className="p-2 bg-black/60 hover:bg-red-600 rounded-lg text-white transition-colors backdrop-blur-sm"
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
