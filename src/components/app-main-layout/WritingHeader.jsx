import React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  EyeOff,
  FlaskConical,
  RefreshCw,
} from "lucide-react";

const WritingHeader = ({
  hasUnsavedChanges,
  isEditingTitle,
  editingTitleValue,
  setEditingTitleValue,
  setEditingTitle,
  updateDocumentById,
  currentDoc,
  toggleIncognito,
  isIncognito,
  selectedScene,
  setAlchemyModal,
  setModals,
  saveCurrentDoc,
  saveStatus,
}) => {
  return (
    <header className="h-10 border-b border-[#1a1a1a] bg-[#0d0d0d] flex items-center justify-between px-4 z-20">
      <div className="flex items-center gap-3">
        <div
          className={`w-2 h-2 rounded-full transition-all ${
            hasUnsavedChanges
              ? "bg-yellow-500 shadow-[0_0_8px_#eab308]"
              : "bg-green-500 shadow-[0_0_8px_#22c55e]"
          }`}
          title={hasUnsavedChanges ? "Unsaved changes" : "All changes saved"}
        ></div>

        {isEditingTitle ? (
          <input
            type="text"
            value={editingTitleValue}
            onChange={(e) => setEditingTitleValue(e.target.value)}
            onBlur={async () => {
              if (
                editingTitleValue.trim() &&
                currentDoc &&
                editingTitleValue !== currentDoc.title
              ) {
                await updateDocumentById(currentDoc.id, {
                  title: editingTitleValue.trim(),
                  updatedAt: new Date().toISOString(),
                });
              }
              setEditingTitle(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.target.blur();
              if (e.key === "Escape") {
                setEditingTitle(false, currentDoc?.title || "");
              }
            }}
            autoFocus
            className="bg-transparent text-[10px] font-black text-white uppercase tracking-wider border-b border-indigo-500 outline-none px-1 py-0.5 max-w-[180px]"
          />
        ) : (
          <span
            className="text-[10px] font-black text-white/80 uppercase tracking-wider truncate max-w-[180px] cursor-pointer hover:text-white transition-colors"
            onDoubleClick={() => {
              if (currentDoc) {
                setEditingTitle(true, currentDoc.title);
              }
            }}
            title="Double-click to rename"
          >
            {currentDoc?.title || "RAVENVAULT V9.0"}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => toggleIncognito()}
          className={`p-1.5 rounded transition-all ${
            isIncognito
              ? "bg-indigo-600 text-white shadow-[0_0_15px_rgba(79,70,229,0.5)]"
              : "text-gray-600 hover:text-white"
          }`}
          title="Incognito Mode"
        >
          <EyeOff size={14} />
        </button>
        <button
          onClick={() => {
            if (
              selectedScene &&
              currentDoc?.manuscript?.[selectedScene.chapterIdx]?.scenes?.[selectedScene.sceneIdx]
            ) {
              const scene =
                currentDoc.manuscript[selectedScene.chapterIdx].scenes[selectedScene.sceneIdx];
              setAlchemyModal({
                visible: true,
                scene,
                chapterIdx: selectedScene.chapterIdx,
                sceneIdx: selectedScene.sceneIdx,
              });
            }
          }}
          disabled={!selectedScene}
          className={`p-1.5 rounded transition-all ${
            selectedScene
              ? "text-indigo-400 hover:text-indigo-300 hover:bg-indigo-900/30"
              : "text-gray-700 cursor-not-allowed"
          }`}
          title={selectedScene ? "Scene Alchemy Settings" : "Select a scene first"}
        >
          <FlaskConical size={14} />
        </button>
        <button
          onClick={() => setModals({ active: "export", data: null })}
          className="p-1.5 text-gray-600 hover:text-white transition-all"
          title="Export"
        >
          <Download size={14} />
        </button>
        <button
          onClick={saveCurrentDoc}
          disabled={saveStatus === "saving"}
          className={`px-4 py-1 rounded-lg text-[9px] font-black transition-all flex items-center gap-1.5 ${
            saveStatus === "saving"
              ? "bg-gray-600 text-white cursor-wait"
              : saveStatus === "success"
                ? "bg-green-600 text-white"
                : saveStatus === "error"
                  ? "bg-red-600 text-white"
                  : "bg-white text-black hover:bg-gray-200"
          }`}
        >
          {saveStatus === "saving" && <RefreshCw size={10} className="animate-spin" />}
          {saveStatus === "success" && <CheckCircle2 size={10} />}
          {saveStatus === "error" && <AlertCircle size={10} />}
          {saveStatus === "saving"
            ? "SAVING"
            : saveStatus === "success"
              ? "SAVED"
              : saveStatus === "error"
                ? "ERROR"
                : "SAVE"}
        </button>
      </div>
    </header>
  );
};

export default WritingHeader;
