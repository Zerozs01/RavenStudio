import React from "react";

const AFTERMATH_TAGS = [
  { label: "Physical Exhaustion", value: "ร่างกายของเธออ่อนล้า หายใจไม่ทัน" },
  { label: "Emotional Collapse", value: "น้ำตาไหลพราก ไม่สามารถควบคุมอารมณ์ได้" },
  { label: "Trembling", value: "ตัวสั่นเทา ไม่สามารถหยุดได้" },
  { label: "Lingering Pleasure", value: "คลื่นความสุขที่ยังคงซ่านไปทั่วร่าง" },
  { label: "Surrender", value: "ยอมจำนนอย่างสิ้นเชิง ไม่มีแรงต่อต้าน" },
];

const AftermathTab = ({
  insertText,
  setSelectedAftermath,
  showHeading = true,
}) => {
  return (
    <div className="space-y-2">
      {showHeading && (
        <h4 className="mb-2 text-[9px] font-black uppercase tracking-widest text-pink-400">
          Aftermath
        </h4>
      )}
      {AFTERMATH_TAGS.map((tag) => (
        <button
          key={tag.label}
          onClick={() => {
            insertText(tag.value);
            if (typeof setSelectedAftermath === "function") {
              setSelectedAftermath((previous = []) =>
                previous.includes(tag.label)
                  ? previous
                  : [...previous, tag.label],
              );
            }
          }}
          className="group w-full rounded-lg border border-white/5 bg-[#111] p-2 text-left transition-all hover:border-pink-500/30 hover:bg-pink-900/10"
        >
          <span className="block text-[9px] font-black text-gray-300 transition-colors group-hover:text-pink-300">
            {tag.label}
          </span>
          <span className="line-clamp-1 text-[8px] text-gray-600 transition-colors group-hover:text-gray-400">
            {tag.value}
          </span>
        </button>
      ))}
    </div>
  );
};

export default AftermathTab;
