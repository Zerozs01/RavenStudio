import React from "react";
import { EyeOff, Share2 } from "lucide-react";
import CharacterProfileModal from "../CharacterProfileModal";
import { debugLog } from "../../utils/debug";
import { useCharacterStore, useDocumentStore } from "../../stores";

const CharacterEditorOverlay = () => {
  const {
    editingProjectChar,
    setEditingProjectChar,
    exportToGlobalCharacter,
    addProjectCharacter,
    editProjectCharacter,
  } = useCharacterStore();

  const projectId = useDocumentStore((state) => state.currentDoc?.id);

  if (!editingProjectChar) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-black/95 backdrop-blur-md z-[300]"
        onClick={() => {
          setEditingProjectChar(null);
          setTimeout(() => window.focus(), 100);
        }}
      />
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[301] bg-[#0d0d0d] border border-white/10 max-w-2xl w-full rounded-3xl p-8 shadow-2xl max-h-[85vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-black text-white uppercase tracking-wider">
            {editingProjectChar.isNew ? "➕ สร้างตัวละครใหม่" : `✏️ แก้ไข: ${editingProjectChar.name}`}
          </h2>
          <div className="flex items-center gap-2">
            {!editingProjectChar.isNew && (
              <button
                onClick={async () => {
                  const exported = await exportToGlobalCharacter(editingProjectChar);
                  if (exported) {
                    debugLog("Export success:", exported.name);
                    setEditingProjectChar(null);
                  }
                }}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold rounded-lg flex items-center gap-1"
                title="Export ไปยัง Global Database"
              >
                <Share2 size={12} />
                Export
              </button>
            )}
            <button
              onClick={() => {
                setEditingProjectChar(null);
                setTimeout(() => window.focus(), 100);
              }}
              className="text-gray-600 hover:text-white"
            >
              <EyeOff size={20} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <CharacterProfileModal
            initialData={editingProjectChar.isNew ? {} : editingProjectChar}
            projectId={projectId}
            onClose={() => {
              setEditingProjectChar(null);
              setTimeout(() => window.focus(), 100);
            }}
            onSave={async (data) => {
              if (editingProjectChar.isNew) {
                await addProjectCharacter(data);
              } else {
                await editProjectCharacter(editingProjectChar.id, data);
              }
              setEditingProjectChar(null);
              setTimeout(() => window.focus(), 100);
            }}
          />
        </div>
      </div>
    </>
  );
};

export default CharacterEditorOverlay;
