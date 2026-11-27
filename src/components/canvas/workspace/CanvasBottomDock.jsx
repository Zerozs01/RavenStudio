import React, { memo, useState, useRef, useEffect } from "react";
import {
  MousePointer,
  Hand,
  Scaling,
  Hash,
  Square,
  Circle,
  Minus,
  ArrowUpRight,
  Triangle,
  Hexagon,
  Type,
  Layers,
  StickyNote,
  LayoutTemplate,
  Pencil,
  ChevronDown,
  Check,
  Link2,
  Image as ImageIcon,
  Clock,
  Activity,
} from "lucide-react";
import { SHAPE_TOOL_IDS } from "./canvasConstants";

export const FRAME_MENU_ITEMS = [
  { id: "frame", label: "Frame", shortcut: "F", icon: Hash },
  { id: "timeline", label: "Timeline", shortcut: "", icon: Clock },
  { id: "metrics_ribbon", label: "Metrics Ribbon", shortcut: "", icon: Activity },
];

export const FRAME_TOOL_IDS = FRAME_MENU_ITEMS.map((item) => item.id);

export const CARD_MENU_ITEMS = [
  { id: "note", label: "Note Card", shortcut: "N", icon: StickyNote },
  { id: "scene_card", label: "Scene Card", shortcut: "", icon: Link2 },
  { id: "image_card", label: "Image Card", shortcut: "", icon: ImageIcon },
];

export const CARD_TOOL_IDS = CARD_MENU_ITEMS.map((item) => item.id);

export const MOVE_MENU_ITEMS = [
  { id: "select", label: "Move", shortcut: "V", icon: MousePointer },
  { id: "hand", label: "Hand tool", shortcut: "H", icon: Hand },
  { id: "scale", label: "Scale", shortcut: "K", icon: Scaling },
];

export const MOVE_TOOL_IDS = MOVE_MENU_ITEMS.map((item) => item.id);

export const SHAPE_MENU_ITEMS = [
  { id: "shape_rect", label: "Rectangle", shortcut: "R", icon: Square },
  { id: "shape_line", label: "Line", shortcut: "L", icon: Minus },
  { id: "shape_arrow", label: "Arrow", shortcut: "Shift+L", icon: ArrowUpRight },
  { id: "shape_circle", label: "Ellipse", shortcut: "O", icon: Circle },
  { id: "shape_triangle", label: "Polygon", shortcut: "", icon: Triangle },
  { id: "shape_hexagon", label: "Hexagon", shortcut: "", icon: Hexagon },
];

export const CANVAS_TOOLS = [
  { id: "select", label: "Move / Select", shortcut: "V", icon: MousePointer, isMovePicker: true },
  { id: "frame", label: "Frame", shortcut: "F", icon: Hash, isFramePicker: true },
  { id: "shape_group", label: "Shapes", shortcut: "R", icon: Square, isShapePicker: true },
  { id: "draw", label: "Freehand Pen", shortcut: "P", icon: Pencil },
  { id: "text", label: "Text", shortcut: "T", icon: Type },
  { id: "entity", label: "Vault Entities", shortcut: "E", icon: Layers },
  { id: "note", label: "Quick Note", shortcut: "N", icon: StickyNote, isCardPicker: true },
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
  const [selectedMoveId, setSelectedMoveId] = useState("select");
  const [isMoveMenuOpen, setIsMoveMenuOpen] = useState(false);
  const [selectedShapeId, setSelectedShapeId] = useState("shape_rect");
  const [isShapeMenuOpen, setIsShapeMenuOpen] = useState(false);
  const [selectedCardId, setSelectedCardId] = useState("note");
  const [isCardMenuOpen, setIsCardMenuOpen] = useState(false);
  const [selectedFrameId, setSelectedFrameId] = useState("frame");
  const [isFrameMenuOpen, setIsFrameMenuOpen] = useState(false);
  const movePickerRef = useRef(null);
  const shapePickerRef = useRef(null);
  const cardPickerRef = useRef(null);
  const framePickerRef = useRef(null);

  useEffect(() => {
    if (MOVE_TOOL_IDS.includes(activeTool)) {
      setSelectedMoveId(activeTool);
    } else if (FRAME_TOOL_IDS.includes(activeTool)) {
      setSelectedFrameId(activeTool);
    } else if (SHAPE_TOOL_IDS.includes(activeTool)) {
      setSelectedShapeId(activeTool);
    } else if (CARD_TOOL_IDS.includes(activeTool)) {
      setSelectedCardId(activeTool);
    }
  }, [activeTool]);

  useEffect(() => {
    if (!isShapeMenuOpen && !isMoveMenuOpen && !isCardMenuOpen && !isFrameMenuOpen) return undefined;
    const handleOutside = (e) => {
      if (movePickerRef.current && !movePickerRef.current.contains(e.target)) {
        setIsMoveMenuOpen(false);
      }
      if (framePickerRef.current && !framePickerRef.current.contains(e.target)) {
        setIsFrameMenuOpen(false);
      }
      if (shapePickerRef.current && !shapePickerRef.current.contains(e.target)) {
        setIsShapeMenuOpen(false);
      }
      if (cardPickerRef.current && !cardPickerRef.current.contains(e.target)) {
        setIsCardMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", handleOutside);
    return () => window.removeEventListener("pointerdown", handleOutside);
  }, [isShapeMenuOpen, isMoveMenuOpen, isCardMenuOpen, isFrameMenuOpen]);

  const currentMoveItem =
    MOVE_MENU_ITEMS.find((item) => item.id === selectedMoveId) || MOVE_MENU_ITEMS[0];
  const isMoveActive = MOVE_TOOL_IDS.includes(activeTool);
  const currentFrameItem =
    FRAME_MENU_ITEMS.find((item) => item.id === selectedFrameId) || FRAME_MENU_ITEMS[0];
  const isFrameActive = FRAME_TOOL_IDS.includes(activeTool);
  const currentShapeItem =
    SHAPE_MENU_ITEMS.find((item) => item.id === selectedShapeId) || SHAPE_MENU_ITEMS[0];
  const isShapeActive = SHAPE_TOOL_IDS.includes(activeTool);
  const currentCardItem =
    CARD_MENU_ITEMS.find((item) => item.id === selectedCardId) || CARD_MENU_ITEMS[0];
  const isCardActive = CARD_TOOL_IDS.includes(activeTool);

  return (
    <div
      className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 p-1.5 rounded-2xl transition-colors duration-150 select-none ${
        isLight
          ? "bg-white/95 border border-slate-200 text-slate-800 shadow-lg ring-1 ring-black/5"
          : "bg-[#252526]/95 border border-[#3c3c3c] text-gray-200 shadow-lg shadow-black/40"
      }`}
    >
      {/* Primary Tool Buttons */}
      <div className="flex items-center gap-1">
        {CANVAS_TOOLS.map((tool) => {
          if (tool.isMovePicker) {
            const MoveIcon = currentMoveItem.icon;
            return (
              <div key={tool.id} ref={movePickerRef} className="relative flex items-center">
                <div
                  className={`flex items-center rounded-xl transition-all duration-150 ${
                    isMoveActive
                      ? "bg-sky-500 text-white shadow-lg shadow-sky-500/30"
                      : isLight
                      ? "text-slate-600 hover:bg-slate-100"
                      : "text-gray-400 hover:bg-white/5"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsMoveMenuOpen(false);
                      setIsShapeMenuOpen(false);
                      onSelectTool(currentMoveItem.id);
                    }}
                    className={`group relative p-2.5 pr-1.5 rounded-l-xl cursor-pointer ${
                      isMoveActive
                        ? "text-white"
                        : isLight
                        ? "hover:text-slate-900"
                        : "hover:text-white"
                    }`}
                    title={`${currentMoveItem.label} [${currentMoveItem.shortcut}]`}
                    aria-label={currentMoveItem.label}
                  >
                    <MoveIcon size={16} />

                    {!isMoveMenuOpen && (
                      <span
                        className={`absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg text-[10px] font-medium pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 shadow-xl whitespace-nowrap z-50 ${
                          isLight
                            ? "bg-slate-900 text-white"
                            : "bg-[#252526] border border-[#3c3c3c] text-gray-200"
                        }`}
                      >
                        {currentMoveItem.label}
                        <kbd className="ml-1.5 px-1 py-0.2 rounded bg-white/10 font-mono text-[9px] text-sky-300">
                          {currentMoveItem.shortcut}
                        </kbd>
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsShapeMenuOpen(false);
                      setIsMoveMenuOpen((prev) => !prev);
                    }}
                    className={`px-1 py-2.5 rounded-r-xl cursor-pointer transition-colors ${
                      isMoveActive
                        ? "hover:bg-sky-600/60 text-white"
                        : isLight
                        ? "hover:bg-slate-200/70 hover:text-slate-900"
                        : "hover:bg-white/10 hover:text-white"
                    }`}
                    title="เลือกเครื่องมือ (Move, Hand tool, Scale)"
                    aria-label="Move tool options"
                    aria-expanded={isMoveMenuOpen}
                  >
                    <ChevronDown
                      size={11}
                      className={`transition-transform duration-150 ${isMoveMenuOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                </div>

                {isMoveMenuOpen && (
                  <div
                    className={`absolute bottom-full left-0 mb-2.5 w-44 p-1.5 rounded-xl border shadow-2xl z-50 ${
                      isLight
                        ? "bg-white border-slate-200 text-slate-800"
                        : "bg-[#1e1e1e] border-[#383838] text-gray-100"
                    }`}
                  >
                    {MOVE_MENU_ITEMS.map((item) => {
                      const ItemIcon = item.icon;
                      const isCurrent = selectedMoveId === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSelectedMoveId(item.id);
                            setIsMoveMenuOpen(false);
                            onSelectTool(item.id);
                          }}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                            isCurrent
                              ? "bg-sky-500 text-white font-medium"
                              : isLight
                              ? "hover:bg-slate-100 text-slate-700"
                              : "hover:bg-white/10 text-gray-200"
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span className="w-3.5 flex items-center justify-center">
                              {isCurrent && <Check size={12} strokeWidth={2.5} />}
                            </span>
                            <ItemIcon size={14} />
                            <span>{item.label}</span>
                          </span>
                          <span
                            className={`text-[10px] font-mono ${
                              isCurrent
                                ? "text-white/90"
                                : isLight
                                ? "text-slate-400"
                                : "text-gray-400"
                            }`}
                          >
                            {item.shortcut}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          if (tool.isFramePicker) {
            const FrameIcon = currentFrameItem.icon;
            return (
              <div key={tool.id} ref={framePickerRef} className="relative flex items-center">
                <div
                  className={`flex items-center rounded-xl transition-all duration-150 ${
                    isFrameActive
                      ? "bg-sky-500 text-white shadow-lg shadow-sky-500/30"
                      : isLight
                      ? "text-slate-600 hover:bg-slate-100"
                      : "text-gray-400 hover:bg-white/5"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsFrameMenuOpen(false);
                      setIsMoveMenuOpen(false);
                      setIsShapeMenuOpen(false);
                      setIsCardMenuOpen(false);
                      onSelectTool(currentFrameItem.id);
                    }}
                    className={`group relative p-2.5 pr-1.5 rounded-l-xl cursor-pointer ${
                      isFrameActive
                        ? "text-white"
                        : isLight
                        ? "hover:text-slate-900"
                        : "hover:text-white"
                    }`}
                    title={
                      currentFrameItem.shortcut
                        ? `${currentFrameItem.label} [${currentFrameItem.shortcut}]`
                        : currentFrameItem.label
                    }
                    aria-label={currentFrameItem.label}
                  >
                    <FrameIcon size={16} />

                    {!isFrameMenuOpen && (
                      <span
                        className={`absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg text-[10px] font-medium pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 shadow-xl whitespace-nowrap z-50 ${
                          isLight
                            ? "bg-slate-900 text-white"
                            : "bg-[#252526] border border-[#3c3c3c] text-gray-200"
                        }`}
                      >
                        {currentFrameItem.label}
                        {currentFrameItem.shortcut && (
                          <kbd className="ml-1.5 px-1 py-0.2 rounded bg-white/10 font-mono text-[9px] text-sky-300">
                            {currentFrameItem.shortcut}
                          </kbd>
                        )}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsMoveMenuOpen(false);
                      setIsShapeMenuOpen(false);
                      setIsCardMenuOpen(false);
                      setIsFrameMenuOpen((prev) => !prev);
                    }}
                    className={`px-1 py-2.5 rounded-r-xl cursor-pointer transition-colors ${
                      isFrameActive
                        ? "hover:bg-sky-600/60 text-white"
                        : isLight
                        ? "hover:bg-slate-200/70 hover:text-slate-900"
                        : "hover:bg-white/10 hover:text-white"
                    }`}
                    title="เลือก Container / Preview (Frame, Timeline, Metrics Ribbon)"
                    aria-label="Frame options"
                    aria-expanded={isFrameMenuOpen}
                  >
                    <ChevronDown
                      size={11}
                      className={`transition-transform duration-150 ${isFrameMenuOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                </div>

                {isFrameMenuOpen && (
                  <div
                    className={`absolute bottom-full left-0 mb-2.5 w-48 p-1.5 rounded-xl border shadow-2xl z-50 ${
                      isLight
                        ? "bg-white border-slate-200 text-slate-800"
                        : "bg-[#1e1e1e] border-[#383838] text-gray-100"
                    }`}
                  >
                    {FRAME_MENU_ITEMS.map((item) => {
                      const ItemIcon = item.icon;
                      const isCurrent = selectedFrameId === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSelectedFrameId(item.id);
                            setIsFrameMenuOpen(false);
                            onSelectTool(item.id);
                          }}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                            isCurrent
                              ? "bg-sky-500 text-white font-medium"
                              : isLight
                              ? "hover:bg-slate-100 text-slate-700"
                              : "hover:bg-white/10 text-gray-200"
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span className="w-3.5 flex items-center justify-center">
                              {isCurrent && <Check size={12} strokeWidth={2.5} />}
                            </span>
                            <ItemIcon size={14} />
                            <span>{item.label}</span>
                          </span>
                          {item.shortcut && (
                            <span
                              className={`text-[10px] font-mono ${
                                isCurrent
                                  ? "text-white/90"
                                  : isLight
                                  ? "text-slate-400"
                                  : "text-gray-400"
                              }`}
                            >
                              {item.shortcut}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          if (tool.isShapePicker) {
            const ShapeIcon = currentShapeItem.icon;
            return (
              <div key={tool.id} ref={shapePickerRef} className="relative flex items-center">
                <div
                  className={`flex items-center rounded-xl transition-all duration-150 ${
                    isShapeActive
                      ? "bg-sky-500 text-white shadow-lg shadow-sky-500/30"
                      : isLight
                      ? "text-slate-600 hover:bg-slate-100"
                      : "text-gray-400 hover:bg-white/5"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsShapeMenuOpen(false);
                      onSelectTool(currentShapeItem.id);
                    }}
                    className={`group relative p-2.5 pr-1.5 rounded-l-xl cursor-pointer ${
                      isShapeActive
                        ? "text-white"
                        : isLight
                        ? "hover:text-slate-900"
                        : "hover:text-white"
                    }`}
                    title={
                      currentShapeItem.shortcut
                        ? `${currentShapeItem.label} [${currentShapeItem.shortcut}]`
                        : currentShapeItem.label
                    }
                    aria-label={currentShapeItem.label}
                  >
                    <ShapeIcon size={16} />

                    {/* Hover Floating Tooltip */}
                    {!isShapeMenuOpen && (
                      <span
                        className={`absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg text-[10px] font-medium pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 shadow-xl whitespace-nowrap z-50 ${
                          isLight
                            ? "bg-slate-900 text-white"
                            : "bg-[#252526] border border-[#3c3c3c] text-gray-200"
                        }`}
                      >
                        {currentShapeItem.label}
                        {currentShapeItem.shortcut && (
                          <kbd className="ml-1.5 px-1 py-0.2 rounded bg-white/10 font-mono text-[9px] text-sky-300">
                            {currentShapeItem.shortcut}
                          </kbd>
                        )}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsShapeMenuOpen((prev) => !prev);
                    }}
                    className={`px-1 py-2.5 rounded-r-xl cursor-pointer transition-colors ${
                      isShapeActive
                        ? "hover:bg-sky-600/60 text-white"
                        : isLight
                        ? "hover:bg-slate-200/70 hover:text-slate-900"
                        : "hover:bg-white/10 hover:text-white"
                    }`}
                    title="เลือกรูปทรง (Rectangle, Line, Arrow, Ellipse...)"
                    aria-label="Shape options"
                    aria-expanded={isShapeMenuOpen}
                  >
                    <ChevronDown
                      size={11}
                      className={`transition-transform duration-150 ${isShapeMenuOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                </div>

                {/* Figma-Style Shape Popover */}
                {isShapeMenuOpen && (
                  <div
                    className={`absolute bottom-full left-0 mb-2.5 w-48 p-1.5 rounded-xl border shadow-2xl z-50 ${
                      isLight
                        ? "bg-white border-slate-200 text-slate-800"
                        : "bg-[#1e1e1e] border-[#383838] text-gray-100"
                    }`}
                  >
                    {SHAPE_MENU_ITEMS.map((item) => {
                      const ItemIcon = item.icon;
                      const isCurrent = selectedShapeId === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSelectedShapeId(item.id);
                            setIsShapeMenuOpen(false);
                            onSelectTool(item.id);
                          }}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                            isCurrent
                              ? "bg-sky-500 text-white font-medium"
                              : isLight
                              ? "hover:bg-slate-100 text-slate-700"
                              : "hover:bg-white/10 text-gray-200"
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span className="w-3.5 flex items-center justify-center">
                              {isCurrent && <Check size={12} strokeWidth={2.5} />}
                            </span>
                            <ItemIcon size={14} />
                            <span>{item.label}</span>
                          </span>
                          {item.shortcut && (
                            <span
                              className={`text-[10px] font-mono ${
                                isCurrent
                                  ? "text-white/90"
                                  : isLight
                                  ? "text-slate-400"
                                  : "text-gray-400"
                              }`}
                            >
                              {item.shortcut}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          if (tool.isCardPicker) {
            const CardIcon = currentCardItem.icon;
            return (
              <div key={tool.id} ref={cardPickerRef} className="relative flex items-center">
                <div
                  className={`flex items-center rounded-xl transition-all duration-150 ${
                    isCardActive
                      ? "bg-sky-500 text-white shadow-lg shadow-sky-500/30"
                      : isLight
                      ? "text-slate-600 hover:bg-slate-100"
                      : "text-gray-400 hover:bg-white/5"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsCardMenuOpen(false);
                      setIsMoveMenuOpen(false);
                      setIsShapeMenuOpen(false);
                      onSelectTool(currentCardItem.id);
                    }}
                    className={`group relative p-2.5 pr-1.5 rounded-l-xl cursor-pointer ${
                      isCardActive
                        ? "text-white"
                        : isLight
                        ? "hover:text-slate-900"
                        : "hover:text-white"
                    }`}
                    title={
                      currentCardItem.shortcut
                        ? `${currentCardItem.label} [${currentCardItem.shortcut}]`
                        : currentCardItem.label
                    }
                    aria-label={currentCardItem.label}
                  >
                    <CardIcon size={16} />

                    {!isCardMenuOpen && (
                      <span
                        className={`absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg text-[10px] font-medium pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 shadow-xl whitespace-nowrap z-50 ${
                          isLight
                            ? "bg-slate-900 text-white"
                            : "bg-[#252526] border border-[#3c3c3c] text-gray-200"
                        }`}
                      >
                        {currentCardItem.label}
                        {currentCardItem.shortcut && (
                          <kbd className="ml-1.5 px-1 py-0.2 rounded bg-white/10 font-mono text-[9px] text-sky-300">
                            {currentCardItem.shortcut}
                          </kbd>
                        )}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsMoveMenuOpen(false);
                      setIsShapeMenuOpen(false);
                      setIsCardMenuOpen((prev) => !prev);
                    }}
                    className={`px-1 py-2.5 rounded-r-xl cursor-pointer transition-colors ${
                      isCardActive
                        ? "hover:bg-sky-600/60 text-white"
                        : isLight
                        ? "hover:bg-slate-200/70 hover:text-slate-900"
                        : "hover:bg-white/10 hover:text-white"
                    }`}
                    title="เลือกการ์ด (Note Card, Scene Card, Image Card)"
                    aria-label="Card options"
                    aria-expanded={isCardMenuOpen}
                  >
                    <ChevronDown
                      size={11}
                      className={`transition-transform duration-150 ${isCardMenuOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                </div>

                {isCardMenuOpen && (
                  <div
                    className={`absolute bottom-full left-0 mb-2.5 w-44 p-1.5 rounded-xl border shadow-2xl z-50 ${
                      isLight
                        ? "bg-white border-slate-200 text-slate-800"
                        : "bg-[#1e1e1e] border-[#383838] text-gray-100"
                    }`}
                  >
                    {CARD_MENU_ITEMS.map((item) => {
                      const ItemIcon = item.icon;
                      const isCurrent = selectedCardId === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSelectedCardId(item.id);
                            setIsCardMenuOpen(false);
                            onSelectTool(item.id);
                          }}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                            isCurrent
                              ? "bg-sky-500 text-white font-medium"
                              : isLight
                              ? "hover:bg-slate-100 text-slate-700"
                              : "hover:bg-white/10 text-gray-200"
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span className="w-3.5 flex items-center justify-center">
                              {isCurrent && <Check size={12} strokeWidth={2.5} />}
                            </span>
                            <ItemIcon size={14} />
                            <span>{item.label}</span>
                          </span>
                          {item.shortcut && (
                            <span
                              className={`text-[10px] font-mono ${
                                isCurrent
                                  ? "text-white/90"
                                  : isLight
                                  ? "text-slate-400"
                                  : "text-gray-400"
                              }`}
                            >
                              {item.shortcut}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          const Icon = tool.icon;
          const isActive = activeTool === tool.id;

          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => {
                setIsMoveMenuOpen(false);
                setIsShapeMenuOpen(false);
                setIsCardMenuOpen(false);
                onSelectTool(tool.id);
              }}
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
        className={`flex items-center px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
          canvasMode === "design"
            ? "border-sky-500/40 bg-sky-500/10 text-sky-400 hover:bg-sky-500/20"
            : "border-amber-500/40 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20"
        }`}
        title="สลับโหมดการทำงาน [Tab]"
      >
        <span>{canvasMode === "design" ? "Design" : "Relations"}</span>
      </button>
    </div>
  );
};

export default memo(CanvasBottomDock);
