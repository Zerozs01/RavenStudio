import React, { memo, useState, useRef, useEffect } from "react";
import { ChevronDown, Minus, Plus, Bold } from "lucide-react";
import { WRITER_FONTS } from "../../constants/writerFonts";
import CanvasColorPalettePopover from "./CanvasColorPalettePopover";

const TEXT_COLOR_SWATCHES = [
  "#ffffff",
  "#0f172a",
  "#334155",
  "#94a3b8",
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#14b8a6",
  "#38bdf8",
  "#6366f1",
  "#ec4899",
];

/**
 * Canva-style floating typography & fill bar mounted above a selected TextNode.
 * Supports Writer Page fonts, numeric font size stepper, text/fill color picker, and Bold toggle.
 */
const CanvasTextFloatingToolbar = ({
  isLight = false,
  isCustomShape = false,
  showTypography = true,
  fontFamily = "",
  fontSizePx = 18,
  fontWeight = "normal",
  textColor,
  shapeColor = "#CA7C4C",
  onChangeFontFamily,
  onChangeFontSizePx,
  onChangeTextColor,
  onToggleBold,
  onChangeShapeColor,
}) => {
  const [openMenu, setOpenMenu] = useState(null); // 'font' | 'textColor' | 'shapeColor' | null
  const [sizeInput, setSizeInput] = useState(String(fontSizePx));
  const toolbarRef = useRef(null);

  useEffect(() => {
    setSizeInput(String(fontSizePx));
  }, [fontSizePx]);

  useEffect(() => {
    if (!openMenu) return undefined;
    const handleOutside = (e) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener("pointerdown", handleOutside);
    return () => window.removeEventListener("pointerdown", handleOutside);
  }, [openMenu]);

  const currentFontLabel =
    WRITER_FONTS.find((f) => f.value === fontFamily)?.name || fontFamily || "Default";
  const isBold = fontWeight === "bold" || Number(fontWeight) >= 700;

  const commitSizeInput = () => {
    const parsed = parseInt(sizeInput, 10);
    if (Number.isFinite(parsed)) {
      const clamped = Math.max(8, Math.min(160, parsed));
      onChangeFontSizePx?.(clamped);
      setSizeInput(String(clamped));
    } else {
      setSizeInput(String(fontSizePx));
    }
  };

  const stop = (e) => {
    e.stopPropagation();
  };

  const surfaceClass = isLight
    ? "bg-white border border-slate-200 text-slate-800 shadow-lg"
    : "bg-[#1e1e20] border border-[#3c3c3c] text-gray-100 shadow-lg";

  const pillClass = isLight
    ? "border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800"
    : "border border-white/10 bg-[#28282b] hover:bg-white/10 text-gray-100";

  const popoverClass = isLight
    ? "bg-white border border-slate-200 text-slate-800 shadow-xl"
    : "bg-[#1b1b1e] border border-[#3c3c3c] text-gray-100 shadow-xl";

  return (
    <div
      ref={toolbarRef}
      onMouseDown={stop}
      onPointerDown={stop}
      onClick={stop}
      onDoubleClick={stop}
      className={`absolute -top-12 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-1.5 px-2 py-1 rounded-full whitespace-nowrap nodrag nopan nowheel select-none ${surfaceClass}`}
    >
      {/* Shape Fill Color Swatch (shown for custom shapes) */}
      {isCustomShape && (
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === "shapeColor" ? null : "shapeColor"))}
            className={`flex items-center justify-center p-1 rounded-full cursor-pointer transition-colors ${pillClass}`}
            title="สีพื้นหลังรูปทรง"
          >
            <span
              className="w-4 h-4 rounded-full border border-white/25 shrink-0"
              style={{ backgroundColor: shapeColor }}
            />
          </button>

          {openMenu === "shapeColor" && (
            <CanvasColorPalettePopover
              activeColor={shapeColor}
              isLight={isLight}
              onSelectColor={(color) => {
                onChangeShapeColor?.(color);
              }}
              align="left"
            />
          )}
        </div>
      )}

      {showTypography && (
        <>
          {/* Font Family Dropdown (Writer Page Fonts) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === "font" ? null : "font"))}
              className={`flex items-center justify-between gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium min-w-[100px] cursor-pointer transition-colors ${pillClass}`}
              style={{ fontFamily: fontFamily || "inherit" }}
              title="เลือกฟอนต์ (ชุดเดียวกับ Writer Page)"
            >
              <span className="truncate max-w-[82px]">{currentFontLabel}</span>
              <ChevronDown size={11} className="shrink-0 opacity-70" />
            </button>

            {openMenu === "font" && (
              <div className={`absolute top-full left-0 mt-2 py-1 rounded-xl z-50 min-w-[148px] ${popoverClass}`}>
                {WRITER_FONTS.map((font) => {
                  const isActive = (fontFamily || "") === font.value;
                  return (
                    <button
                      key={font.name}
                      type="button"
                      onClick={() => {
                        onChangeFontFamily?.(font.value);
                        setOpenMenu(null);
                      }}
                      className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between cursor-pointer transition-colors ${
                        isActive
                          ? "bg-sky-500/20 text-sky-400 font-semibold"
                          : isLight
                          ? "hover:bg-slate-100"
                          : "hover:bg-white/10"
                      }`}
                      style={{ fontFamily: font.value || "inherit" }}
                    >
                      <span>{font.name}</span>
                      {isActive && <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Font Size Stepper (- | 19 | +) */}
          <div
            className={`flex items-center rounded-full overflow-hidden border ${
              isLight ? "border-slate-200 bg-slate-50" : "border-white/10 bg-[#28282b]"
            }`}
          >
            <button
              type="button"
              onClick={() => onChangeFontSizePx?.(Math.max(8, fontSizePx - 2))}
              className={`px-1.5 py-1 cursor-pointer transition-colors ${
                isLight ? "hover:bg-slate-200/70" : "hover:bg-white/10"
              }`}
              title="ลดขนาดฟอนต์"
            >
              <Minus size={11} />
            </button>
            <input
              type="text"
              inputMode="numeric"
              value={sizeInput}
              onChange={(e) => setSizeInput(e.target.value.replace(/[^0-9]/g, ""))}
              onBlur={commitSizeInput}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter") {
                  commitSizeInput();
                  e.currentTarget.blur();
                }
              }}
              className="w-7 text-center text-[11px] font-mono bg-transparent outline-none"
              title="ขนาดฟอนต์ (px)"
            />
            <button
              type="button"
              onClick={() => onChangeFontSizePx?.(Math.min(160, fontSizePx + 2))}
              className={`px-1.5 py-1 cursor-pointer transition-colors ${
                isLight ? "hover:bg-slate-200/70" : "hover:bg-white/10"
              }`}
              title="เพิ่มขนาดฟอนต์"
            >
              <Plus size={11} />
            </button>
          </div>

          {/* Text Color Button (Canva A + color bar) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === "textColor" ? null : "textColor"))}
              className={`flex flex-col items-center justify-center w-7 h-7 rounded-full cursor-pointer transition-colors ${
                isLight ? "hover:bg-slate-100" : "hover:bg-white/10"
              }`}
              title="สีตัวอักษร"
            >
              <span className="text-[12px] font-bold leading-none">A</span>
              <span
                className="w-4 h-1 rounded-full mt-0.5"
                style={{
                  background:
                    textColor ||
                    "linear-gradient(90deg, #ef4444, #f59e0b, #22c55e, #38bdf8, #8b5cf6)",
                }}
              />
            </button>

            {openMenu === "textColor" && (
              <div className={`absolute top-full right-0 mt-2 p-2 rounded-xl z-50 w-44 ${popoverClass}`}>
                <div className="grid grid-cols-6 gap-1.5">
                  {TEXT_COLOR_SWATCHES.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => {
                        onChangeTextColor?.(color);
                        setOpenMenu(null);
                      }}
                      className={`w-5 h-5 rounded-full border cursor-pointer transition-transform hover:scale-110 ${
                        textColor === color ? "ring-2 ring-sky-400 border-white" : "border-black/20"
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
                <label className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between text-[10px] opacity-80 cursor-pointer">
                  <span>Custom color</span>
                  <input
                    type="color"
                    value={textColor?.startsWith("#") ? textColor : isLight ? "#0f172a" : "#ffffff"}
                    onChange={(e) => onChangeTextColor?.(e.target.value)}
                    className="w-6 h-5 bg-transparent border-0 cursor-pointer"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Bold Toggle Button */}
          <button
            type="button"
            onClick={() => onToggleBold?.()}
            className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
              isBold
                ? "bg-sky-500 text-white"
                : isLight
                ? "hover:bg-slate-100 text-slate-700"
                : "hover:bg-white/10 text-gray-200"
            }`}
            title="ตัวหนา (Bold)"
          >
            <Bold size={13} strokeWidth={2.6} />
          </button>
        </>
      )}
    </div>
  );
};

export default memo(CanvasTextFloatingToolbar);
