import React, { useEffect } from "react";
import { Trash2 } from "lucide-react";

const ResearchDeleteFolderModal = ({
  folder,
  isDeleting = false,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!folder) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !isDeleting) {
        onCancel();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [folder, isDeleting, onCancel]);

  if (!folder) return null;

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={() => {
        if (!isDeleting) onCancel();
      }}
    >
      <div
        className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-96 transform scale-100 animate-in zoom-in-95 duration-200"
        onClick={(event) => event.stopPropagation()}
      >
        <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
          <Trash2 size={16} className="text-red-400" />
          ยืนยันการลบโฟลเดอร์
        </h3>
        <p className="text-xs text-gray-300 leading-relaxed mb-1">
          แน่ใจนะว่าจะลบโฟลเดอร์{" "}
          <span className="font-semibold text-white">"{folder.name}"</span>?
        </p>
        <p className="text-[11px] text-gray-500 mb-5">
          ไฟล์และโฟลเดอร์ย่อยทั้งหมดจะถูกย้ายไปยัง Trash (สามารถกู้คืนได้ภายหลัง)
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onCancel}
            className="px-3.5 py-1.5 text-xs text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-colors disabled:opacity-50"
          >
            No
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onConfirm}
            className="px-3.5 py-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-lg transition-colors disabled:opacity-50"
          >
            {isDeleting ? "Deleting..." : "Yes"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResearchDeleteFolderModal;
