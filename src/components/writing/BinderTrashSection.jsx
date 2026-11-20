import React, { useState } from "react";
import { ChevronDown, ChevronRight, FileText, FolderOpen, RotateCcw, Trash, Trash2 } from "lucide-react";
import DeleteConfirmModal from "../ui/DeleteConfirmModal";

const BinderTrashSection = ({ defaultOpen = false, trashItems, restoreFromProjectTrash, deleteFromProjectTrash }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [pendingDelete, setPendingDelete] = useState({ item: null, inputValue: "" });

  return (
    <div className="px-2 mb-3">
      <div
        className="flex items-center gap-1.5 px-2 py-1.5 text-[10px] font-black text-fuchsia-300 uppercase tracking-wider cursor-pointer hover:bg-fuchsia-700/10 rounded group transition-colors select-none"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <span className="text-fuchsia-300/70">
          {isOpen ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
        </span>
        <Trash size={14} />
        <span className="flex-1">Trash ({(trashItems || []).length})</span>
      </div>
      {isOpen && (
        <div className="ml-4 border-l border-[#1a1a1a]/50">
          {(trashItems || []).length === 0 ? (
            <div className="text-[9px] text-fuchsia-100/35 px-2 py-1 italic">Trash is empty</div>
          ) : (
            (trashItems || []).map((item, idx) => (
              <div
                key={item.id || `trash_${idx}`}
                className="flex items-center gap-2 px-2 py-1 mx-1 rounded cursor-pointer text-gray-500 hover:bg-white/5 hover:text-white group/trash"
              >
                {item.type === "chapter" ? <FolderOpen size={10} /> : <FileText size={10} />}
                <span className="text-[10px] truncate flex-1">{item.data?.title || "Deleted"}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (restoreFromProjectTrash) restoreFromProjectTrash(item);
                  }}
                  className="p-0.5 text-gray-700 hover:text-green-400 opacity-0 group-hover/trash:opacity-100"
                  title="Restore"
                >
                  <RotateCcw size={10} />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (deleteFromProjectTrash) {
                      setPendingDelete({ item, inputValue: "" });
                    }
                  }}
                  className="p-0.5 text-gray-700 hover:text-fuchsia-300 opacity-0 group-hover/trash:opacity-100"
                  title="Delete permanently"
                >
                  <Trash2 size={10} />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {pendingDelete.item && (
        <DeleteConfirmModal
          type="document"
          item={{
            title: pendingDelete.item.data?.title || "Deleted",
            subtitle: pendingDelete.item.type === "chapter" ? "Chapter (Trash)" : "Scene (Trash)",
          }}
          nameField="title"
          subtitleField="subtitle"
          inputValue={pendingDelete.inputValue}
          onInputChange={(val) => setPendingDelete((prev) => ({ ...prev, inputValue: val }))}
          onConfirm={async () => {
            const target = pendingDelete.item;
            setPendingDelete({ item: null, inputValue: "" });
            if (target && deleteFromProjectTrash) {
              await deleteFromProjectTrash(target);
            }
          }}
          onCancel={() => setPendingDelete({ item: null, inputValue: "" })}
        />
      )}
    </div>
  );
};

export default BinderTrashSection;
