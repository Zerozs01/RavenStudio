import React, { useMemo, useState } from "react";
import { Edit3, Plus, Save, X } from "lucide-react";
import { CATEGORY_DEFINITIONS } from "../../data/vocabularyDefinitions";
import { INTENSITY_COLORS, INTENSITY_LABELS } from "./vocabularyConstants";

const AddWordModal = ({ isOpen, onClose, word, onChange, onSave, isEditing }) => {
  const [tagInput, setTagInput] = useState("");

  const categoryDefinition = useMemo(
    () => Object.values(CATEGORY_DEFINITIONS).find((category) => category.id === word.category),
    [word.category]
  );
  const availableSubTypes = categoryDefinition?.subTypes || ["general"];

  const handleAddTag = () => {
    const trimmed = tagInput.trim();
    if (!trimmed || word.tags.includes(trimmed)) return;
    onChange({ ...word, tags: [...word.tags, trimmed] });
    setTagInput("");
  };

  const handleRemoveTag = (tagToRemove) => {
    onChange({ ...word, tags: word.tags.filter((tag) => tag !== tagToRemove) });
  };

  const handleCategoryChange = (nextCategory) => {
    const nextCategoryDef = Object.values(CATEGORY_DEFINITIONS).find(
      (category) => category.id === nextCategory
    );
    const nextSubTypes = nextCategoryDef?.subTypes || ["general"];
    const nextSubType = nextSubTypes.includes(word.subType) ? word.subType : nextSubTypes[0];

    onChange({
      ...word,
      category: nextCategory,
      subType: nextSubType,
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70">
      <div className="bg-[#111] border border-white/10 rounded-2xl shadow-2xl w-[480px] overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            {isEditing ? <Edit3 size={16} /> : <Plus size={16} />}
            {isEditing ? "Edit Word" : "Add New Word"}
          </h3>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded">
            <X size={16} className="text-gray-400" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label className="text-[10px] text-gray-500 uppercase font-bold mb-1.5 block">
              Word/Phrase
            </label>
            <input
              type="text"
              value={word.word}
              onChange={(event) => onChange({ ...word, word: event.target.value })}
              placeholder="Enter vocabulary word..."
              className="w-full px-4 py-2.5 bg-black/50 border border-white/10 rounded-lg text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="text-[10px] text-gray-500 uppercase font-bold mb-1.5 block">Tone</label>
            <div className="flex gap-2">
              {[
                { id: "gold", label: "Gold (สละสลวย)", color: "bg-amber-600" },
                { id: "iron", label: "Iron (ดิบเถื่อน)", color: "bg-red-600" },
                { id: "neutral", label: "Neutral", color: "bg-gray-600" },
              ].map((tone) => (
                <button
                  key={tone.id}
                  onClick={() => onChange({ ...word, tone: tone.id })}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                    word.tone === tone.id
                      ? `${tone.color} text-white ring-2 ring-white/30`
                      : "bg-black/30 text-gray-400 hover:bg-white/5"
                  }`}
                >
                  {tone.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[10px] text-gray-500 uppercase font-bold mb-1.5 block">
              Intensity:{" "}
              <span className={INTENSITY_COLORS[word.intensity].replace("bg-", "text-")}>
                {word.intensity} ({INTENSITY_LABELS[word.intensity]})
              </span>
            </label>
            <input
              type="range"
              min="1"
              max="5"
              value={word.intensity}
              onChange={(event) =>
                onChange({ ...word, intensity: Number.parseInt(event.target.value, 10) })
              }
              className="w-full h-2 rounded-full appearance-none cursor-pointer"
              style={{
                background: "linear-gradient(to right, #22c55e, #84cc16, #eab308, #f97316, #ef4444)",
              }}
            />
            <div className="flex justify-between text-[9px] text-gray-600 mt-1">
              <span>Subtle</span>
              <span>Extreme</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] text-gray-500 uppercase font-bold mb-1.5 block">
                Category
              </label>
              <select
                value={word.category}
                onChange={(event) => handleCategoryChange(event.target.value)}
                className="w-full px-3 py-2 bg-black/50 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                {Object.values(CATEGORY_DEFINITIONS).map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.icon} {category.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-gray-500 uppercase font-bold mb-1.5 block">
                Sub-Type
              </label>
              <select
                value={word.subType}
                onChange={(event) => onChange({ ...word, subType: event.target.value })}
                className="w-full px-3 py-2 bg-black/50 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                {availableSubTypes.map((subType) => (
                  <option key={subType} value={subType}>
                    {subType}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-[10px] text-gray-500 uppercase font-bold mb-1.5 block">Tags</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={tagInput}
                onChange={(event) => setTagInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") handleAddTag();
                }}
                placeholder="Add tag..."
                className="flex-1 px-3 py-2 bg-black/50 border border-white/10 rounded-lg text-xs text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={handleAddTag}
                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {word.tags.map((tag, index) => (
                <span
                  key={index}
                  className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-600/20 text-indigo-300 rounded text-[10px]"
                >
                  #{tag}
                  <button onClick={() => handleRemoveTag(tag)} className="hover:text-red-400">
                    <X size={10} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-white/10 bg-black/20">
          <button onClick={onClose} className="px-4 py-2 text-xs text-gray-400 hover:text-white transition-colors">
            Cancel
          </button>
          <button
            onClick={onSave}
            disabled={!word.word.trim()}
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-700 disabled:text-gray-500 text-white text-xs font-bold rounded-lg transition-colors"
          >
            <Save size={14} />
            {isEditing ? "Update" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddWordModal;
