import React from "react";
import { Trash2 } from "lucide-react";

const DeleteGlobalItemModal = ({
  isOpen,
  target,
  usageCount = 0,
  inputValue = "",
  onInputChange,
  onCancel,
  onConfirm,
}) => {
  if (!isOpen || !target) return null;

  const isTag = target._type === "tag";
  const isCanvas = target.type === "canvas";
  const name = target.title || target.name || "";
  const canDelete = inputValue === name;

  return (
    <>
      <div
        className="fixed inset-0 bg-black/90 backdrop-blur-md z-[300]"
        onClick={onCancel}
      />
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[301] bg-[#0d0d0d] border border-red-900/50 rounded-2xl p-6 w-full max-w-sm shadow-2xl shadow-red-900/20">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-900/20 text-red-500">
            <Trash2 size={32} />
          </div>
          <h3 className="text-white font-bold text-lg mb-2">
            Delete {isTag ? "Tag" : isCanvas ? "Canvas" : "Item"}?
          </h3>

          {isTag && (
            <div className="mb-4 p-3 bg-red-950/30 rounded-lg border border-red-900/30">
              <p className="text-red-300 text-xs font-bold uppercase mb-1">
                Impact Warning
              </p>
              <p className="text-gray-400 text-xs">
                Used by <span className="text-white font-bold">{usageCount}</span>{" "}
                items. Deleting this tag will remove it from all these files.
              </p>
            </div>
          )}

          <p className="text-gray-400 text-sm mb-4">
            This action cannot be undone. <br />
            Please type{" "}
            <span className="text-red-400 font-mono font-bold select-all">{name}</span>{" "}
            to confirm.
          </p>

          <input
            value={inputValue}
            onChange={(e) => onInputChange?.(e.target.value)}
            className="w-full bg-black border border-red-900/30 rounded-xl p-3 text-white text-center outline-none focus:border-red-500 font-bold placeholder-gray-700"
            placeholder={`Type "${name}" here`}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter" && canDelete) onConfirm?.();
            }}
          />
        </div>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-3 rounded-xl bg-[#1a1a1a] text-gray-400 hover:text-white hover:bg-[#252525] font-bold transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={!canDelete}
            className={`flex-1 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
              canDelete
                ? "bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-900/40"
                : "bg-red-900/10 text-red-900/50 cursor-not-allowed"
            }`}
          >
            <Trash2 size={16} /> Delete
          </button>
        </div>
      </div>
    </>
  );
};

export default DeleteGlobalItemModal;
