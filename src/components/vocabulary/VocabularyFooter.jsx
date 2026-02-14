import React from "react";

const VocabularyFooter = () => {
  return (
    <div className="px-6 py-3 border-t border-white/5 bg-black/30 flex items-center justify-between">
      <p className="text-[10px] text-gray-600">คลิกที่คำเพื่อแทรกลงในเอกสาร • คลิกขวาเพื่อคัดลอก</p>
      <div className="flex items-center gap-4 text-[10px] text-gray-500">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-amber-500" /> Gold (สละสลวย)
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-red-500" /> Iron (ดิบเถื่อน)
        </span>
      </div>
    </div>
  );
};

export default VocabularyFooter;
