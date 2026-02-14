import React from "react";
import { LABEL_OPTIONS } from "./constants";

const labelToClass = (label) => {
  if (!label) return "bg-gray-700";
  if (label === "red") return "bg-red-500";
  if (label === "yellow") return "bg-yellow-500";
  if (label === "green") return "bg-green-500";
  if (label === "blue") return "bg-blue-500";
  return "bg-purple-500";
};

const ProjectLabelSection = ({ onSelectLabel }) => {
  return (
    <div className="p-2 border-t border-white/5">
      <label className="text-[8px] text-gray-600 uppercase font-bold px-2">Project Label</label>
      <div className="flex gap-1 p-2">
        {LABEL_OPTIONS.map((label, index) => (
          <button
            key={index}
            onClick={() => onSelectLabel(label || "gray")}
            className={`w-5 h-5 rounded-full border border-white/20 hover:scale-125 transition-transform ${labelToClass(
              label
            )}`}
            title={label || "None"}
          />
        ))}
      </div>
    </div>
  );
};

export default ProjectLabelSection;
