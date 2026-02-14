import React from "react";
import { ChevronDown } from "lucide-react";
import { GLOW_COLORS, ICON_OPTIONS } from "./constants";

const AppearanceSection = ({
  target,
  iconSubmenuOpen,
  setIconSubmenuOpen,
  onSelectIcon,
  onSelectGlowColor,
}) => {
  return (
    <div className="border-b border-white/5">
      <div
        className="px-4 py-2.5 flex items-center justify-between text-xs text-gray-400 hover:text-white hover:bg-white/5 cursor-pointer transition-colors"
        onClick={(e) => {
          e.stopPropagation();
          setIconSubmenuOpen(!iconSubmenuOpen);
        }}
      >
        <span className="flex items-center gap-2">
          <span className="text-sm">{target?.icon || "📁"}</span>
          Appearance
        </span>
        <ChevronDown
          size={12}
          className={`transition-transform duration-200 ${iconSubmenuOpen ? "rotate-180" : ""}`}
        />
      </div>

      {iconSubmenuOpen && (
        <div className="px-3 pb-3 animate-in slide-in-from-top-2 duration-150">
          <label className="text-[8px] text-gray-500 uppercase font-bold mb-2 block tracking-wider px-1">
            Select Icon
          </label>
          <div className="grid grid-cols-6 gap-1 mb-3 bg-black/30 p-2 rounded-lg">
            {ICON_OPTIONS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => onSelectIcon(emoji)}
                className="text-xl p-1.5 hover:bg-white/10 rounded-lg transition-all hover:scale-110"
              >
                {emoji}
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-white/10">
            <label className="text-[8px] text-gray-500 uppercase font-bold mb-2 block tracking-wider px-1">
              Glow Color
            </label>
            <div className="flex gap-1.5 flex-wrap bg-black/30 p-2 rounded-lg">
              {GLOW_COLORS.map((color, index) => (
                <button
                  key={index}
                  onClick={() => onSelectGlowColor(color)}
                  className={`w-6 h-6 rounded-full border-2 hover:scale-110 transition-transform ${
                    !color
                      ? "bg-gradient-to-br from-gray-600 to-gray-800 border-gray-600"
                      : target?.folderColor === color
                        ? "border-white ring-1 ring-white/50"
                        : "border-white/20"
                  }`}
                  style={color ? { backgroundColor: color } : {}}
                  title={color || "None"}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppearanceSection;
