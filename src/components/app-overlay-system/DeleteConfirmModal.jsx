import React from "react";
import { Trash2 } from "lucide-react";
import { useBinderStore } from "../../stores";
import { useDeleteHandler } from "../../hooks/useDeleteHandler";

const DeleteConfirmModal = () => {
  const deleteConfirm = useBinderStore((state) => state.deleteConfirm);
  const setDeleteConfirm = useBinderStore((state) => state.setDeleteConfirm);
  const requestDeleteAction = useBinderStore((state) => state.requestDelete);
  const getManuscript = useBinderStore((state) => state.getManuscript);

  const { confirmDelete } = useDeleteHandler({
    requestDeleteAction,
    deleteConfirm,
    setDeleteConfirm,
  });

  if (!deleteConfirm?.show) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[250]"
        onClick={() =>
          setDeleteConfirm({ show: false, type: null, chapterIdx: null, sceneIdx: null })
        }
      />
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[251] bg-[#0d0d0d] border border-[#2a2a2a] rounded-2xl shadow-2xl shadow-black/80 p-8 min-w-[400px] animate-in zoom-in fade-in duration-200">
        <div className="flex items-center gap-4 mb-6">
          <div className="p-3 bg-red-900/30 rounded-xl">
            <Trash2 size={24} className="text-red-500" />
          </div>
          <div>
            <h3 className="text-lg font-black text-white">Move to Trash?</h3>
            <p className="text-sm text-gray-500">
              {deleteConfirm.type === "chapter"
                ? `Chapter "${getManuscript()[deleteConfirm.chapterIdx]?.title}" and all its scenes`
                : `Scene "${getManuscript()[deleteConfirm.chapterIdx]?.scenes?.[deleteConfirm.sceneIdx]?.title}"`}
            </p>
          </div>
        </div>

        <p className="text-xs text-gray-600 mb-6 bg-yellow-900/10 border border-yellow-800/30 rounded-lg p-3">
          💡 This item will be moved to Project Trash. You can restore it later.
        </p>

        <div className="flex gap-3 justify-end">
          <button
            onClick={() =>
              setDeleteConfirm({ show: false, type: null, chapterIdx: null, sceneIdx: null })
            }
            className="px-5 py-2.5 text-sm font-bold text-gray-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={confirmDelete}
            className="px-5 py-2.5 text-sm font-bold bg-red-600 hover:bg-red-500 text-white rounded-lg transition-colors flex items-center gap-2"
          >
            <Trash2 size={14} /> Move to Trash
          </button>
        </div>
      </div>
    </>
  );
};

export default DeleteConfirmModal;
