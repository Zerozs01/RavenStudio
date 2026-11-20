import React from "react";
import { Edit3, FileText, Plus, Trash2 } from "lucide-react";
import { useUIStore, useBinderStore } from "../../stores";
import { useDeleteHandler } from "../../hooks/useDeleteHandler";

const BinderContextMenu = () => {
  const {
    binderContextMenu,
    hideBinderContextMenu,
    setIsRenamingBinder,
  } = useUIStore();

  const {
    addChapter,
    addScene,
    getManuscript,
    setRenameValue,
    selectScene,
    requestDelete: requestDeleteAction,
    deleteConfirm,
    setDeleteConfirm,
  } = useBinderStore();

  const { deleteChapter, deleteScene } = useDeleteHandler({
    requestDeleteAction,
    deleteConfirm,
    setDeleteConfirm,
  });

  if (!binderContextMenu.visible) return null;

  return (
    <>
      <div
        className="fixed z-[200] bg-[#0d0d0d] border border-[#2a2a2a] rounded-xl shadow-2xl shadow-black/80 py-1 min-w-[160px] animate-in fade-in zoom-in duration-150"
        style={{ left: binderContextMenu.x, top: binderContextMenu.y }}
        onClick={() => hideBinderContextMenu()}
      >
        {binderContextMenu.type === "manuscript" && (
          <button
            onClick={() => addChapter()}
            className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-indigo-600 hover:text-white flex items-center gap-2 transition-colors"
          >
            <Plus size={14} /> Add Chapter
          </button>
        )}

        {binderContextMenu.type === "chapter" && (
          <>
            <button
              onClick={() => addScene(binderContextMenu.chapterIdx)}
              className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-indigo-600 hover:text-white flex items-center gap-2 transition-colors"
            >
              <Plus size={14} /> Add Scene
            </button>
            <button
              onClick={() => {
                const manuscript = getManuscript();
                setRenameValue(manuscript[binderContextMenu.chapterIdx]?.title || "");
                setIsRenamingBinder({
                  type: "chapter",
                  chapterIdx: binderContextMenu.chapterIdx,
                });
              }}
              className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-indigo-600 hover:text-white flex items-center gap-2 transition-colors"
            >
              <Edit3 size={14} /> Rename
            </button>
            <div className="my-1 border-t border-white/10"></div>
            <button
              onClick={() => deleteChapter(binderContextMenu.chapterIdx)}
              className="w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-red-600 hover:text-white flex items-center gap-2 transition-colors"
            >
              <Trash2 size={14} /> Delete Chapter
            </button>
          </>
        )}

        {binderContextMenu.type === "scene" && (
          <>
            <button
              onClick={() =>
                selectScene(
                  binderContextMenu.chapterIdx,
                  binderContextMenu.sceneIdx
                )
              }
              className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-indigo-600 hover:text-white flex items-center gap-2 transition-colors"
            >
              <FileText size={14} /> Open Scene
            </button>
            <button
              onClick={() => {
                const manuscript = getManuscript();
                setRenameValue(
                  manuscript[binderContextMenu.chapterIdx]?.scenes?.[
                    binderContextMenu.sceneIdx
                  ]?.title || ""
                );
                setIsRenamingBinder({
                  type: "scene",
                  chapterIdx: binderContextMenu.chapterIdx,
                  sceneIdx: binderContextMenu.sceneIdx,
                });
              }}
              className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-indigo-600 hover:text-white flex items-center gap-2 transition-colors"
            >
              <Edit3 size={14} /> Rename
            </button>
            <button
              onClick={() => addScene(binderContextMenu.chapterIdx)}
              className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-indigo-600 hover:text-white flex items-center gap-2 transition-colors"
            >
              <Plus size={14} /> Add Scene Below
            </button>
            <div className="my-1 border-t border-white/10"></div>
            <button
              onClick={() =>
                deleteScene(
                  binderContextMenu.chapterIdx,
                  binderContextMenu.sceneIdx
                )
              }
              className="w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-red-600 hover:text-white flex items-center gap-2 transition-colors"
            >
              <Trash2 size={14} /> Delete Scene
            </button>
          </>
        )}
      </div>

      <div className="fixed inset-0 z-[199]" onClick={() => hideBinderContextMenu()} />
    </>
  );
};

export default BinderContextMenu;
