import React, { memo, useState } from "react";
import { Settings2, ChevronUp, ChevronDown, X, RotateCcw, Plus } from "lucide-react";
import { useUIStore } from "../../stores";

const MAX_VISIBLE_SWATCHES = 12;

/**
 * Shared 12-slot color palette popover with built-in Settings mode to reorder,
 * remove, or add custom colors (shows the top 12 colors from the ordered list).
 */
const CanvasColorPalettePopover = memo(({
  activeColor = "",
  onSelectColor,
  isLight = false,
  align = "left",
}) => {
  const canvasNoteColors = useUIStore((state) => state.canvasNoteColors);
  const addCanvasNoteColor = useUIStore((state) => state.addCanvasNoteColor);
  const removeCanvasNoteColor = useUIStore((state) => state.removeCanvasNoteColor);
  const moveCanvasNoteColor = useUIStore((state) => state.moveCanvasNoteColor);
  const resetCanvasNoteColors = useUIStore((state) => state.resetCanvasNoteColors);

  const [isManaging, setIsManaging] = useState(false);
  const [customHex, setCustomHex] = useState(
    /^#[0-9a-fA-F]{6}$/.test(activeColor) ? activeColor : "#38bdf8"
  );

  const visibleColors = canvasNoteColors.slice(0, MAX_VISIBLE_SWATCHES);
  const stop = (e) => e.stopPropagation();

  const popoverSurface = isLight
    ? "bg-white border border-slate-200 text-slate-800 shadow-xl"
    : "bg-[#1b1b1e] border border-[#3c3c3c] text-gray-100 shadow-xl";

  return (
    <div
      onMouseDown={stop}
      onPointerDown={stop}
      onClick={stop}
      className={`absolute top-full ${align === "right" ? "right-0" : "left-0"} mt-2 p-2.5 rounded-xl z-50 nodrag nopan nowheel ${
        isManaging ? "w-52" : "w-44"
      } ${popoverSurface}`}
    >
      {/* Header with Settings Gear */}
      <div className="flex items-center justify-between mb-2">
        <span className={`text-[10px] font-bold uppercase tracking-wider ${isLight ? "text-slate-500" : "text-gray-400"}`}>
          {isManaging ? `Manage (${canvasNoteColors.length})` : "Colors"}
        </span>
        <button
          type="button"
          onClick={() => setIsManaging((prev) => !prev)}
          className={`p-1 rounded-md transition-colors cursor-pointer ${
            isManaging
              ? "bg-sky-500/20 text-sky-400"
              : isLight
              ? "text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              : "text-gray-400 hover:text-white hover:bg-white/10"
          }`}
          title={isManaging ? "เสร็จสิ้น" : "จัดเรียง / เพิ่ม-ลบสี"}
        >
          <Settings2 size={12} />
        </button>
      </div>

      {!isManaging ? (
        <div className="grid grid-cols-6 gap-1.5">
          {visibleColors.map((hex) => {
            const isActive = activeColor?.toLowerCase() === hex.toLowerCase();
            return (
              <button
                key={hex}
                type="button"
                onClick={() => onSelectColor?.(hex)}
                className={`w-5 h-5 rounded-full border cursor-pointer transition-transform hover:scale-110 ${
                  isActive
                    ? "ring-2 ring-sky-400 border-white"
                    : isLight
                    ? "border-slate-300"
                    : "border-white/20"
                }`}
                style={{ backgroundColor: hex }}
                title={hex}
              />
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          <div className="max-h-40 overflow-y-auto space-y-1 pr-0.5 custom-scrollbar">
            {canvasNoteColors.map((hex, idx) => (
              <div
                key={hex}
                className={`flex items-center justify-between gap-1.5 px-1.5 py-1 rounded-lg text-[10px] ${
                  idx < MAX_VISIBLE_SWATCHES
                    ? isLight
                      ? "bg-slate-50"
                      : "bg-white/5"
                    : "opacity-55"
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white/25 shrink-0"
                    style={{ backgroundColor: hex }}
                  />
                  <span className="font-mono uppercase truncate">{hex}</span>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveCanvasNoteColor(idx, idx - 1)}
                    className="p-0.5 rounded hover:bg-white/10 disabled:opacity-25 cursor-pointer"
                    title="เลื่อนขึ้น"
                  >
                    <ChevronUp size={11} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === canvasNoteColors.length - 1}
                    onClick={() => moveCanvasNoteColor(idx, idx + 1)}
                    className="p-0.5 rounded hover:bg-white/10 disabled:opacity-25 cursor-pointer"
                    title="เลื่อนลง"
                  >
                    <ChevronDown size={11} />
                  </button>
                  <button
                    type="button"
                    disabled={canvasNoteColors.length <= 1}
                    onClick={() => removeCanvasNoteColor(hex)}
                    className="p-0.5 rounded text-rose-400 hover:bg-rose-500/15 disabled:opacity-25 cursor-pointer"
                    title="ลบสีนี้"
                  >
                    <X size={11} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className={`pt-2 border-t flex items-center justify-between gap-1.5 text-[10px] ${
            isLight ? "border-slate-200" : "border-white/10"
          }`}>
            <div className="flex items-center gap-1">
              <input
                type="color"
                value={customHex}
                onChange={(e) => {
                  setCustomHex(e.target.value);
                  onSelectColor?.(e.target.value);
                }}
                className="w-5 h-4 bg-transparent border-0 cursor-pointer p-0"
              />
              <button
                type="button"
                onClick={() => addCanvasNoteColor(customHex)}
                className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-400 hover:bg-sky-500/30 font-medium cursor-pointer"
              >
                + เพิ่มสี
              </button>
            </div>
            <button
              type="button"
              onClick={resetCanvasNoteColors}
              className={`p-1 rounded cursor-pointer ${
                isLight ? "text-slate-400 hover:text-slate-700" : "text-gray-400 hover:text-white"
              }`}
              title="รีเซ็ตค่าเริ่มต้น 12 สี"
            >
              <RotateCcw size={11} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

export default CanvasColorPalettePopover;
