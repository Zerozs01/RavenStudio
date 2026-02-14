import React from "react";
import { STATUS_OPTIONS } from "./constants";

const ProjectStatusSection = ({ target, onSelectStatus }) => {
  return (
    <div className="p-2 border-t border-white/5">
      <label className="text-[8px] text-gray-600 uppercase font-bold px-2 mb-1 block">
        Project Status
      </label>
      <div className="grid grid-cols-2 gap-1 px-1">
        {STATUS_OPTIONS.map((status) => (
          <button
            key={status.id}
            onClick={() => onSelectStatus(status.id)}
            className={`text-[9px] font-bold px-2 py-1.5 rounded text-center transition-all hover:brightness-125 border border-white/5 ${status.color} ${
              target?.status === status.id ? "ring-1 ring-white/50" : ""
            }`}
          >
            {status.label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default ProjectStatusSection;
