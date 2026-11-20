import React, { memo } from "react";
import {
  MousePointer,
  Hash,
  Square,
  Circle,
  Spline,
  Type,
  Layers,
  StickyNote,
  LayoutTemplate,
  Pencil,
  ChevronRight,
} from "lucide-react";

export const CANVAS_TOOLS = [
  { id: "select", label: "Move / Select", shortcut: "V", icon: MousePointer },
  { id: "frame", label: "Frame", shortcut: "F", icon: Hash },
  { id: "shape_rect", label: "Rectangle", shortcut: "R", icon: Square },
  { id: "shape_circle", label: "Circle", shortcut: "O", icon: Circle },
  { id: "pen", label: "Connector", shortcut: "C", icon: Spline },
  { id: "draw", label: "Freehand Pen", shortcut: "P", icon: Pencil },
  { id: "text", label: "Text", shortcut: "T", icon: Type },
  { id: "entity", label: "Vault Entities", shortcut: "E", icon: Layers },
  { id: "note", label: "Quick Note", shortcut: "N", icon: StickyNote },
  { id: "template", label: "Templates Hub", shortcut: "Shift+T", icon: LayoutTemplate },
];

/**
 * CanvasBottomDock: Figma-style floating command center at the bottom of the canvas.
 */
const CanvasBottomDock = ({
  activeTool = "select",
  onSelectTool,
  canvasMode = "design",
  onToggleCanvasMode,
  isLight = false,
}) => {
  return (
    <div
      className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 p-1.5 rounded-2xl backdrop-blur-xl transition-all duration-200 select-none ${
        isLight
          ? "bg-white/95 border border-slate-200 text-slate-800 shadow-2xl ring-1 ring-black/5"
          : "bg-[#252526]/95 border border-[#3c3c3c] text-gray-200 shadow-2xl shadow-black/50"
      }`}
    >
      {/* Primary Tool Buttons */}
      <div className="flex items-center gap-1">
        {CANVAS_TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isActive = activeTool === tool.id;

          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSelectTool(tool.id)}
              className={`group relative p-2.5 rounded-xl transition-all duration-150 cursor-pointer ${
                isActive
                  ? "bg-sky-500 text-white shadow-lg shadow-sky-500/30 scale-105"
                  : isLight
                  ? "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
              title={`${tool.label} [${tool.shortcut}]`}
              aria-label={tool.label}
            >
              <Icon size={16} />

              {/* Hover Floating Tooltip */}
              <span
                className={`absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg text-[10px] font-medium pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 shadow-xl whitespace-nowrap z-50 ${
                  isLight
                    ? "bg-slate-900 text-white"
                    : "bg-[#252526] border border-[#3c3c3c] text-gray-200"
                }`}
              >
                {tool.label}
                <kbd className="ml-1.5 px-1 py-0.2 rounded bg-white/10 font-mono text-[9px] text-sky-300">
                  {tool.shortcut}
                </kbd>
              </span>
            </button>
          );
        })}
      </div>

      <div
        className={`w-px h-6 mx-1 ${isLight ? "bg-slate-200" : "bg-[#3c3c3c]"}`}
      />

      {/* Mode Switcher Pill */}
      <button
        type="button"
        onClick={onToggleCanvasMode}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
          canvasMode === "design"
            ? "border-sky-500/40 bg-sky-500/10 text-sky-400 hover:bg-sky-500/20"
            : "border-amber-500/40 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20"
        }`}
        title="สลับโหมดการทำงาน [Tab]"
      >
        <span className="text-[10px] uppercase font-mono opacity-60">MODE</span>
        <span>{canvasMode === "design" ? "Design" : "Relations"}</span>
        <kbd className="text-[9px] font-mono px-1 py-0.2 rounded bg-white/10 opacity-70">
          Tab
        </kbd>
      </button>
    </div>
  );
};

export default memo(CanvasBottomDock);
