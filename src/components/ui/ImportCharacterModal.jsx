import React from "react";
import { Download, EyeOff, User, Users } from "lucide-react";

const ImportCharacterModal = ({
  isOpen,
  characters = [],
  currentDoc,
  onImport,
  onClose,
}) => {
  if (!isOpen) return null;

  const handleClose = () => {
    if (typeof onClose === "function") onClose();
    setTimeout(() => window.focus(), 100);
  };

  return (
    <>
      <div
        className="fixed inset-0 bg-black/95 backdrop-blur-md z-[300]"
        onClick={handleClose}
      />
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[301] bg-[#0d0d0d] border border-white/10 max-w-xl w-full rounded-3xl p-8 shadow-2xl max-h-[70vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2">
            <Download size={20} /> นำเข้าตัวละครจาก Global
          </h2>
          <button onClick={handleClose} className="text-gray-600 hover:text-white">
            <EyeOff size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2">
          {characters.length === 0 ? (
            <div className="text-center py-10 text-gray-600">
              <Users size={48} className="mx-auto mb-4 opacity-50" />
              <p className="text-sm">ยังไม่มีตัวละครใน Global Database</p>
              <p className="text-xs text-gray-700 mt-1">
                ไปที่หน้า "ตัวละคร" เพื่อสร้างตัวละคร Global ก่อน
              </p>
            </div>
          ) : (
            characters.map((char) => {
              const alreadyImported = (currentDoc?.characters || []).some(
                (c) => c.sourceGlobalId === char.id
              );

              return (
                <div
                  key={char.id}
                  className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
                    alreadyImported
                      ? "bg-green-950/20 border-green-900/30 opacity-60"
                      : "bg-[#111] border-white/5 hover:border-indigo-500 cursor-pointer"
                  }`}
                  onClick={async () => {
                    if (alreadyImported) return;
                    if (typeof onImport === "function") {
                      await onImport(char);
                    }
                    handleClose();
                  }}
                >
                  {char.avatar ? (
                    <img
                      src={char.avatar}
                      className="w-12 h-12 rounded-lg object-cover border border-white/10"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-indigo-900/20 flex items-center justify-center">
                      <User size={24} className="text-indigo-400" />
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-white truncate">{char.name}</h4>
                    <p className="text-xs text-gray-500 truncate">
                      {char.role || "ไม่ระบุบทบาท"}
                    </p>
                  </div>

                  {alreadyImported ? (
                    <span className="text-[9px] font-bold text-green-400 uppercase">
                      นำเข้าแล้ว
                    </span>
                  ) : (
                    <span className="text-xs text-indigo-400 font-bold">+ เลือก</span>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="mt-4 pt-4 border-t border-white/5 text-center">
          <button
            onClick={handleClose}
            className="px-6 py-2 text-gray-500 hover:text-white text-sm font-bold"
          >
            ปิด
          </button>
        </div>
      </div>
    </>
  );
};

export default ImportCharacterModal;
