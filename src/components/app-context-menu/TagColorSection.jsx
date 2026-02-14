import React from "react";
import { TAG_COLORS } from "./constants";

const TagColorSection = ({ target, onSelectTagColor }) => {
  return (
    <div className="p-2">
      <label className="text-[8px] text-gray-600 uppercase font-bold px-2">Tag Color</label>
      <div className="flex flex-wrap gap-1 p-2">
        {TAG_COLORS.map((color, index) => (
          <button
            key={index}
            onClick={() => onSelectTagColor(color)}
            className={`w-5 h-5 rounded-full border-2 hover:scale-125 transition-transform ${
              target?.color === color
                ? "ring-2 ring-white ring-offset-2 ring-offset-black"
                : "border-white/20"
            }`}
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
    </div>
  );
};

export default TagColorSection;
