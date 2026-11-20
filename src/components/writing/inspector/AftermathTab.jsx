import React, { useState } from "react";
import { Sparkles, Check, Activity } from "lucide-react";

const AFTERMATH_TAGS = [
  { label: "Physical Exhaustion", value: "ร่างกายของเธออ่อนล้า หายใจไม่ทัน", tag: "กายภาพ" },
  { label: "Emotional Collapse", value: "น้ำตาไหลพราก ไม่สามารถควบคุมอารมณ์ได้", tag: "อารมณ์" },
  { label: "Trembling", value: "ตัวสั่นเทา ไม่สามารถหยุดได้", tag: "ปฏิกิริยา" },
  { label: "Lingering Pleasure", value: "คลื่นความสุขที่ยังคงซ่านไปทั่วร่าง", tag: "ผัสสะ" },
  { label: "Surrender", value: "ยอมจำนนอย่างสิ้นเชิง ไม่มีแรงต่อต้าน", tag: "ภาวะ" },
];

const AftermathTab = ({
  insertText,
  setSelectedAftermath,
  showHeading = true,
}) => {
  const [insertedLabel, setInsertedLabel] = useState(null);

  const handleInsert = (tag) => {
    insertText(tag.value);
    setInsertedLabel(tag.label);
    setTimeout(() => setInsertedLabel(null), 1200);

    if (typeof setSelectedAftermath === "function") {
      setSelectedAftermath((previous = []) =>
        previous.includes(tag.label) ? previous : [...previous, tag.label],
      );
    }
  };

  return (
    <div className="space-y-2 font-sans">
      {showHeading && (
        <div className="flex items-center gap-1.5 mb-2">
          <Activity size={12} className="text-pink-400" />
          <h4 className="text-[10px] font-bold uppercase tracking-wider text-pink-400">
            Aftermath Sequences
          </h4>
        </div>
      )}
      <div className="space-y-1.5">
        {AFTERMATH_TAGS.map((tag) => {
          const isJustInserted = insertedLabel === tag.label;

          return (
            <button
              key={tag.label}
              type="button"
              onClick={() => handleInsert(tag)}
              className={`group w-full rounded-xl border p-2 text-left transition-all duration-150 relative overflow-hidden ${
                isJustInserted
                  ? "border-emerald-500/50 bg-emerald-500/15 shadow-[0_0_12px_rgba(16,185,129,0.2)]"
                  : "border-[#222736] bg-[#0c0e15] hover:border-pink-500/40 hover:bg-pink-500/10 hover:shadow-md"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className={`text-[10px] font-bold transition-colors ${
                  isJustInserted ? "text-emerald-300" : "text-gray-200 group-hover:text-pink-300"
                }`}>
                  {tag.label}
                </span>
                <div className="flex items-center gap-1">
                  <span className="text-[8px] font-medium text-gray-500 bg-[#161a26] px-1.5 py-0.2 rounded border border-white/5">
                    {tag.tag}
                  </span>
                  {isJustInserted ? (
                    <Check size={11} className="text-emerald-400 animate-in zoom-in-50" />
                  ) : (
                    <Sparkles size={10} className="text-gray-600 opacity-0 group-hover:opacity-100 group-hover:text-pink-400 transition-all" />
                  )}
                </div>
              </div>
              <p className="mt-1 line-clamp-1 text-[9px] text-gray-500 group-hover:text-gray-300 transition-colors">
                {tag.value}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default AftermathTab;

