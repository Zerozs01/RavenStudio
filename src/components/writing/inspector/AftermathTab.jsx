import React from "react";

const AFTERMATH_TAGS = [
  { label: "Physical Exhaustion", value: "ร่างกายของเธออ่อนล้า หายใจไม่ทัน" },
  { label: "Emotional Collapse", value: "น้ำตาไหลพราก ไม่สามารถควบคุมอารมณ์ได้" },
  { label: "Trembling", value: "ตัวสั่นเทา ไม่สามารถหยุดได้" },
  { label: "Lingering Pleasure", value: "คลื่นความสุขที่ยังคงซ่านไปทั่วร่าง" },
  { label: "Surrender", value: "ยอมจำนนอย่างสิ้นเชิง ไม่มีแรงต่อต้าน" },
];

const AftermathTab = ({ insertText, selectedAftermath, setSelectedAftermath }) => {
  return (
    <div className="space-y-2">
      <h4 className="text-[9px] font-black text-red-500 uppercase tracking-widest mb-2">Aftermath</h4>
      {AFTERMATH_TAGS.map((tag) => (
        <button
          key={tag.label}
          onClick={() => {
            insertText(tag.value);
            setSelectedAftermath([...selectedAftermath, tag.label]);
          }}
          className="w-full text-left p-2 bg-[#111] hover:bg-red-900/10 border border-white/5 hover:border-red-900/30 rounded-lg group transition-all"
        >
          <span className="text-[9px] font-black text-gray-300 block group-hover:text-red-400">
            {tag.label}
          </span>
          <span className="text-[8px] text-gray-600 line-clamp-1 group-hover:text-gray-400">
            {tag.value}
          </span>
        </button>
      ))}
    </div>
  );
};

export default AftermathTab;
