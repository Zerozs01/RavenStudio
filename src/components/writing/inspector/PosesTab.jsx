import React from "react";

const PosesTab = ({ atlasCat, setAtlasCat, dbAtlas, insertText }) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-[9px] font-black text-purple-500 uppercase tracking-widest">Poses</h4>
        <select
          value={atlasCat}
          onChange={(e) => setAtlasCat(e.target.value)}
          className="bg-[#111] text-[8px] text-gray-400 border border-white/10 rounded px-1 py-0.5 outline-none"
        >
          <option value="standing">STANDING</option>
          <option value="sitting">SITTING</option>
          <option value="laying_down">LAYING</option>
        </select>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {(dbAtlas[atlasCat] || []).map((pose) => (
          <button
            key={pose.id || pose.name}
            onClick={() => insertText(`[ท่า ${pose.name}]`)}
            className="aspect-square flex flex-col items-center justify-center bg-[#151515] hover:bg-purple-900/20 border border-white/5 hover:border-purple-500/50 rounded-lg group transition-all"
            title={pose.name}
          >
            <span className="text-lg group-hover:scale-110 transition-transform">{pose.icon}</span>
          </button>
        ))}
        {(dbAtlas[atlasCat] || []).length === 0 && (
          <span className="text-[8px] text-gray-600 col-span-4 text-center py-2">No poses found</span>
        )}
      </div>
    </div>
  );
};

export default PosesTab;
