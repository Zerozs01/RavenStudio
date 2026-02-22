import React from "react";
import { Plus, Sparkles, X } from "lucide-react";

const VocabularyHeader = ({ onAddNew, onClose }) => {
  return (
    <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-gradient-to-r from-indigo-900/20 to-purple-900/20">
      <div>
        <h2 className="text-lg font-black text-white flex items-center gap-2">
          <Sparkles size={20} className="text-amber-400" />
          The Alchemist's Lexicon
        </h2>
        <p className="text-xs text-gray-500 mt-0.5">คลังคำศัพท์สำหรับนักเขียน</p>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={onAddNew}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-colors"
        >
          <Plus size={14} />
          Add New
        </button>
        <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-lg transition-colors">
          <X size={18} className="text-gray-400" />
        </button>
      </div>
    </div>
  );
};

export default VocabularyHeader;
