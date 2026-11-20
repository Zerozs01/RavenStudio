import React, { useState } from "react";
import { ArrowLeft, ChevronDown, ChevronRight, Download, Plus, Trash2, Users } from "lucide-react";

const BinderCharactersSection = ({
  defaultOpen = false,
  characters,
  setEditingProjectChar,
  setShowImportCharModal,
  hasGlobalBackup,
  removeFromProject,
  setDeleteCharConfirm,
  ipcRenderer,
  insertText,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="px-2 mb-3">
      <div
        className="flex items-center gap-1.5 px-2 py-1.5 text-[10px] font-black text-[#92AEFF] uppercase tracking-wider cursor-pointer hover:bg-white/5 rounded group select-none"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <span className="text-[#92AEFF]/70">
          {isOpen ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
        </span>
        <Users size={14} />
        <span className="flex-1">Character</span>
        <div className="hidden group-hover:flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setEditingProjectChar({ isNew: true });
            }}
            className="p-0.5 hover:bg-[#92AEFF]/20 rounded text-[#92AEFF] hover:brightness-125 transition-all"
            title="เพิ่มตัวละครใหม่"
          >
            <Plus size={10} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowImportCharModal(true);
            }}
            className="p-0.5 hover:bg-[#92AEFF]/20 rounded text-[#92AEFF] hover:brightness-125 transition-all"
            title="นำเข้าจาก Global"
          >
            <Download size={10} />
          </button>
        </div>
      </div>
      {isOpen && (
        <div className="ml-4 border-l border-[#1a1a1a]/50">
          {(characters || []).length === 0 ? (
            <div className="text-[9px] text-gray-700 px-2 py-1 italic flex items-center gap-2">
              <span>ยังไม่มีตัวละคร</span>
              <button
                onClick={() => setEditingProjectChar({ isNew: true })}
                className="text-blue-500 hover:underline"
              >
                เพิ่ม
              </button>
            </div>
          ) : (
            (characters || []).map((char, idx) => (
              <CharacterItem
                key={char.id || `char_${idx}`}
                char={char}
                idx={idx}
                setEditingProjectChar={setEditingProjectChar}
                hasGlobalBackup={hasGlobalBackup}
                removeFromProject={removeFromProject}
                setDeleteCharConfirm={setDeleteCharConfirm}
                ipcRenderer={ipcRenderer}
                insertText={insertText}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
};

const CharacterItem = ({
  char,
  idx,
  setEditingProjectChar,
  hasGlobalBackup,
  removeFromProject,
  setDeleteCharConfirm,
  ipcRenderer,
  insertText,
}) => {
  if (!char.id) {
    char.id = `legacy_char_${idx}_${Date.now()}`;
  }
  const normalizedChar = char;

  return (
    <div
      onClick={() => {
        if (insertText) {
          insertText(normalizedChar.name);
        } else {
          setEditingProjectChar(normalizedChar);
        }
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        setEditingProjectChar(normalizedChar);
      }}
      className="flex items-center gap-2 px-2 py-1 mx-1 rounded cursor-pointer text-gray-500 hover:bg-white/5 hover:text-white group/char"
      title="คลิกซ้าย: แทรกชื่อลงเนื้อเรื่อง, คลิกขวา: แก้ไขข้อมูล"
    >
      {normalizedChar.avatar ? (
        <img
          src={normalizedChar.avatar}
          className="w-4 h-4 rounded-full object-cover border border-white/10"
        />
      ) : (
        <span className="w-4 h-4 rounded-full bg-blue-900/30 flex items-center justify-center text-[8px] text-blue-400">
          👤
        </span>
      )}
      <span className="text-[10px] truncate flex-1">{normalizedChar.name}</span>

      {(() => {
        const backup = hasGlobalBackup(normalizedChar);
        if (normalizedChar.exportedGlobalId && backup) {
          return (
            <span className="text-[7px] text-green-500" title="ส่งออกแล้ว">
              ✓
            </span>
          );
        }
        if (normalizedChar.sourceGlobalId && !normalizedChar.exportedGlobalId && backup) {
          return (
            <span className="text-[7px] text-indigo-500" title="นำเข้าจาก Global">
              ●
            </span>
          );
        }
        if ((normalizedChar.sourceGlobalId || normalizedChar.exportedGlobalId) && !backup) {
          return (
            <span className="text-[7px] text-red-500" title="ต้นทางถูกลบแล้ว">
              ⚠
            </span>
          );
        }
        if (!normalizedChar.sourceGlobalId && !normalizedChar.exportedGlobalId) {
          return (
            <span className="text-[8px] font-bold text-amber-500" title="ยังไม่ส่งออกไป Global">
              !
            </span>
          );
        }
        return null;
      })()}

      {hasGlobalBackup(normalizedChar) ? (
        <button
          onClick={(e) => {
            e.stopPropagation();
            removeFromProject(normalizedChar.id);
          }}
          className="p-0.5 text-gray-700 hover:text-indigo-400 opacity-0 group-hover/char:opacity-100 transition-opacity"
          title="นำออกจากโปรเจค"
        >
          <ArrowLeft size={10} />
        </button>
      ) : (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setDeleteCharConfirm({ char: normalizedChar, inputValue: "" });
          }}
          className="p-0.5 text-gray-700 hover:text-red-500 opacity-0 group-hover/char:opacity-100 transition-opacity"
          title="ลบตัวละคร"
        >
          <Trash2 size={10} />
        </button>
      )}
    </div>
  );
};

export default BinderCharactersSection;
