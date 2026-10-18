import React, { memo, useState, useEffect } from "react";
import {
  Sliders,
  X,
  Maximize2,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Hash,
  User,
  MapPin,
  Film,
  Type,
  Image as ImageIcon,
  Spline,
  Sparkles,
  ArrowUp,
  ArrowDown,
  Layers,
  RotateCcw,
} from "lucide-react";
import { EDGE_STYLES, RELATIONSHIP_PRESETS } from "./canvasConstants";

const COLOR_PRESETS = [
  "rgba(18, 22, 32, 0.7)",
  "rgba(25, 20, 20, 0.7)",
  "rgba(18, 28, 26, 0.7)",
  "rgba(35, 25, 15, 0.7)",
  "#578088",
  "#74948C",
  "#CFB580",
  "#864E3E",
  "#CA7C4C",
  "#ef4444",
  "#38bdf8",
  "#10b981",
];

const CanvasDesignInspector = ({
  selectedNode,
  selectedEdge,
  onUpdateNode,
  onUpdateNodeData,
  onUpdateEdge,
  onDeleteEdge,
  onSaveAsTemplate,
  activePage,
  onRenamePage,
  onFitView,
  onResetView,
  totalNodesCount = 0,
  totalEdgesCount = 0,
  isOpen = true,
  onClose,
  isLight = false,
}) => {
  const [posX, setPosX] = useState(0);
  const [posY, setPosY] = useState(0);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [opacity, setOpacity] = useState(100);
  const [templateName, setTemplateName] = useState("");
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);

  // Sync state when selectedNode changes
  useEffect(() => {
    if (selectedNode) {
      setPosX(Math.round(selectedNode.position?.x || 0));
      setPosY(Math.round(selectedNode.position?.y || 0));
      setWidth(Math.round(selectedNode.data?.width || selectedNode.width || 280));
      setHeight(Math.round(selectedNode.data?.height || selectedNode.height || 180));
      setOpacity(Math.round((selectedNode.data?.opacity ?? 1) * 100));
      setTemplateName(selectedNode.data?.label || "My Worldbuilding Template");
    }
  }, [selectedNode]);

  if (!isOpen) return null;

  const handlePositionBlur = () => {
    if (!selectedNode || !onUpdateNode) return;
    onUpdateNode(selectedNode.id, {
      position: { x: Number(posX) || 0, y: Number(posY) || 0 },
    });
  };

  const handleDimensionBlur = () => {
    if (!selectedNode || !onUpdateNodeData) return;
    onUpdateNodeData(selectedNode.id, {
      width: Math.max(100, Number(width) || 100),
      height: Math.max(60, Number(height) || 60),
    });
  };

  const handleOpacityChange = (val) => {
    setOpacity(val);
    if (selectedNode && onUpdateNodeData) {
      onUpdateNodeData(selectedNode.id, { opacity: val / 100 });
    }
  };

  const handleFillColorChange = (color) => {
    if (selectedNode && onUpdateNodeData) {
      onUpdateNodeData(selectedNode.id, { fillColor: color });
    }
  };

  const handleSaveTemplateSubmit = (e) => {
    e.preventDefault();
    if (!templateName.trim() || !onSaveAsTemplate || !selectedNode) return;
    onSaveAsTemplate({
      name: templateName.trim(),
      frameNode: selectedNode,
    });
    setIsSavingTemplate(false);
  };

  return (
    <aside
      className={`w-72 shrink-0 border-l select-none flex flex-col h-full z-40 transition-colors ${
        isLight
          ? "bg-slate-50 border-slate-200 text-slate-800 shadow-xl"
          : "bg-[#0c0e14] border-white/10 text-gray-200 shadow-2xl"
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-white/10">
        <div className="flex items-center gap-2">
          <Sliders size={14} className="text-sky-400" />
          <span className="text-xs font-bold uppercase tracking-wider">
            {selectedNode ? "Design Inspector" : selectedEdge ? "Relation Inspector" : "Canvas Overview"}
          </span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4 custom-scrollbar text-xs">
        {/* ================= CASE 1: NODE SELECTED ================= */}
        {selectedNode && (
          <>
            {/* Identity Bar */}
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <Hash size={15} className="text-sky-400 shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold text-gray-100 truncate">
                    {selectedNode.data?.label || selectedNode.data?.title || selectedNode.type}
                  </p>
                  <p className="text-[10px] font-mono text-gray-400 uppercase">
                    {selectedNode.type}
                  </p>
                </div>
              </div>

              {/* Lock & Visible Toggles */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateNode(selectedNode.id, { locked: !selectedNode.locked })
                  }
                  className={`p-1.5 rounded-lg border transition-colors ${
                    selectedNode.locked
                      ? "bg-amber-500/20 text-amber-400 border-amber-500/40"
                      : "text-gray-400 hover:text-white border-transparent"
                  }`}
                  title={selectedNode.locked ? "Unlock layer" : "Lock position"}
                >
                  {selectedNode.locked ? <Lock size={12} /> : <Unlock size={12} />}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateNode(selectedNode.id, {
                      visible: selectedNode.visible === false ? true : false,
                    })
                  }
                  className={`p-1.5 rounded-lg border transition-colors ${
                    selectedNode.visible !== false
                      ? "text-gray-400 hover:text-white border-transparent"
                      : "bg-rose-500/20 text-rose-400 border-rose-500/40"
                  }`}
                  title={selectedNode.visible !== false ? "Hide layer" : "Show layer"}
                >
                  {selectedNode.visible !== false ? <Eye size={12} /> : <EyeOff size={12} />}
                </button>
              </div>
            </div>

            {/* Transform (X, Y, W, H) */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Transform & Bounds
              </span>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center gap-1.5 px-2 py-1 bg-white/5 rounded-lg border border-white/5">
                  <span className="font-mono text-[10px] text-gray-500">X</span>
                  <input
                    type="number"
                    value={posX}
                    onChange={(e) => setPosX(e.target.value)}
                    onBlur={handlePositionBlur}
                    className="w-full bg-transparent text-white font-mono text-xs outline-none"
                  />
                </div>
                <div className="flex items-center gap-1.5 px-2 py-1 bg-white/5 rounded-lg border border-white/5">
                  <span className="font-mono text-[10px] text-gray-500">Y</span>
                  <input
                    type="number"
                    value={posY}
                    onChange={(e) => setPosY(e.target.value)}
                    onBlur={handlePositionBlur}
                    className="w-full bg-transparent text-white font-mono text-xs outline-none"
                  />
                </div>
                <div className="flex items-center gap-1.5 px-2 py-1 bg-white/5 rounded-lg border border-white/5">
                  <span className="font-mono text-[10px] text-gray-500">W</span>
                  <input
                    type="number"
                    value={width}
                    onChange={(e) => setWidth(e.target.value)}
                    onBlur={handleDimensionBlur}
                    className="w-full bg-transparent text-white font-mono text-xs outline-none"
                  />
                </div>
                <div className="flex items-center gap-1.5 px-2 py-1 bg-white/5 rounded-lg border border-white/5">
                  <span className="font-mono text-[10px] text-gray-500">H</span>
                  <input
                    type="number"
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    onBlur={handleDimensionBlur}
                    className="w-full bg-transparent text-white font-mono text-xs outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Appearance (Fill Color & Opacity) */}
            <div className="space-y-2 border-t border-white/10 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Fill & Background
                </span>
                <span className="font-mono text-[10px] text-gray-500">
                  {selectedNode.data?.fillColor || "default"}
                </span>
              </div>

              {/* Color Presets */}
              <div className="grid grid-cols-6 gap-1.5">
                {COLOR_PRESETS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => handleFillColorChange(color)}
                    className="w-7 h-7 rounded-lg border border-white/10 transition-transform hover:scale-110 cursor-pointer shadow-sm"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>

              {/* Opacity Slider */}
              <div className="space-y-1 pt-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-gray-400">Opacity</span>
                  <span className="font-mono text-gray-300">{opacity}%</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={opacity}
                  onChange={(e) => handleOpacityChange(Number(e.target.value))}
                  className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-sky-400"
                />
              </div>
            </div>

            {/* Template Action for Frame Nodes */}
            {selectedNode.type === "frameNode" && (
              <div className="border-t border-white/10 pt-3 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1">
                  <Sparkles size={12} />
                  Worldbuilding Blueprint
                </span>

                {isSavingTemplate ? (
                  <form onSubmit={handleSaveTemplateSubmit} className="space-y-2">
                    <input
                      type="text"
                      value={templateName}
                      onChange={(e) => setTemplateName(e.target.value)}
                      placeholder="ตั้งชื่อเทมเพลต..."
                      className="w-full px-2.5 py-1 text-xs bg-white/10 rounded-lg border border-amber-400/50 text-white outline-none"
                      autoFocus
                    />
                    <div className="flex gap-1.5">
                      <button
                        type="submit"
                        className="flex-1 py-1 px-2 rounded-lg bg-amber-400 text-black font-semibold text-xs hover:bg-amber-300 transition-colors"
                      >
                        บันทึก Template
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsSavingTemplate(false)}
                        className="py-1 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-gray-300"
                      >
                        ยกเลิก
                      </button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsSavingTemplate(true)}
                    className="w-full py-1.5 px-3 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-300 font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Sparkles size={13} />
                    <span>Save as World Template</span>
                  </button>
                )}
              </div>
            )}
          </>
        )}

        {/* ================= CASE 2: EDGE SELECTED ================= */}
        {!selectedNode && selectedEdge && (
          <div className="space-y-3">
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/5 flex items-center gap-2">
              <Spline size={16} className="text-sky-400" />
              <div>
                <p className="font-semibold text-gray-100">
                  {selectedEdge.label || "Connector"}
                </p>
                <p className="text-[10px] text-gray-400">Connection Wire</p>
              </div>
            </div>

            {/* Label input */}
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-gray-400">
                Relationship Label
              </span>
              <input
                type="text"
                value={selectedEdge.label || ""}
                onChange={(e) =>
                  onUpdateEdge(selectedEdge.id, { label: e.target.value })
                }
                placeholder="เช่น Lovers, Rivals, Secret..."
                className="w-full px-2.5 py-1.5 bg-white/5 rounded-lg border border-white/10 text-white outline-none focus:border-sky-400"
              />
            </div>

            {/* Relationship Presets */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase text-gray-400">
                Presets
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {Object.entries(RELATIONSHIP_PRESETS).slice(0, 6).map(([key, preset]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      onUpdateEdge(selectedEdge.id, {
                        label: preset.label,
                        data: {
                          relationshipStyle: key,
                          dashed: preset.dashed,
                        },
                      })
                    }
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-left truncate border border-transparent hover:border-white/10 transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Delete Edge */}
            <button
              type="button"
              onClick={() => onDeleteEdge?.(selectedEdge.id)}
              className="w-full py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 font-medium transition-colors"
            >
              Delete Relationship
            </button>
          </div>
        )}

        {/* ================= CASE 3: NO SELECTION (CANVAS OVERVIEW) ================= */}
        {!selectedNode && !selectedEdge && (
          <div className="space-y-4">
            {/* Page Overview */}
            <div className="p-3 rounded-xl bg-white/5 border border-white/5 space-y-2">
              <span className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">
                Current Page
              </span>
              <input
                type="text"
                value={activePage?.name || ""}
                onChange={(e) => onRenamePage?.(activePage?.id, e.target.value)}
                placeholder="ชื่อหน้ากระดาน..."
                className="w-full font-semibold text-gray-100 bg-white/5 px-2.5 py-1 rounded-lg border border-white/10 outline-none focus:border-sky-400"
              />
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/5 text-center">
                <span className="text-lg font-black text-sky-400 font-mono">
                  {totalNodesCount}
                </span>
                <p className="text-[10px] text-gray-400 mt-0.5">Layers & Nodes</p>
              </div>
              <div className="p-2.5 rounded-xl bg-white/5 border border-white/5 text-center">
                <span className="text-lg font-black text-amber-400 font-mono">
                  {totalEdgesCount}
                </span>
                <p className="text-[10px] text-gray-400 mt-0.5">Connections</p>
              </div>
            </div>

            {/* Quick Canvas View Controls */}
            <div className="space-y-1.5 border-t border-white/10 pt-3">
              <span className="text-[10px] font-bold uppercase text-gray-400">
                View Navigation
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onFitView}
                  className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 text-gray-200 transition-colors"
                >
                  <Maximize2 size={12} />
                  <span>Fit View</span>
                </button>
                <button
                  type="button"
                  onClick={onResetView}
                  className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 text-gray-200 transition-colors"
                >
                  <RotateCcw size={12} />
                  <span>Reset 100%</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

export default memo(CanvasDesignInspector);
