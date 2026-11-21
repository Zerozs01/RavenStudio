import React from "react";
import { ChevronDown, ChevronRight, Pin } from "lucide-react";
import BinderSceneItem from "./BinderSceneItem";

const BinderChapterItem = ({
  chapter,
  chapterIdx,
  isExpanded,
  setExpandedChapters,
  selectedChapter,
  selectedScene,
  selectChapter,
  selectScene,
  addScene,
  renameChapter,
  renameScene,
  moveChapter,
  moveScene,
  isRenamingBinder,
  setIsRenamingBinder,
  renameValue,
  setRenameValue,
  showBinderContextMenu,
  onPinRelationships,
}) => {
  if (isRenamingBinder?.type === "chapter" && isRenamingBinder?.chapterIdx === chapterIdx) {
    return (
      <input
        autoFocus
        onFocus={(e) => e.target.select()}
        value={renameValue}
        onChange={(e) => setRenameValue(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") {
            renameChapter(chapterIdx, renameValue);
            setIsRenamingBinder(null);
          } else if (e.key === "Escape") {
            setIsRenamingBinder(null);
          }
        }}
        onBlur={() => {
          renameChapter(chapterIdx, renameValue);
          setIsRenamingBinder(null);
        }}
        onClick={(e) => e.stopPropagation()}
        className="w-full mx-1 px-2 py-1 bg-[#111] border border-indigo-500 rounded text-[11px] text-white outline-none"
      />
    );
  }

  return (
    <div className="group/chapter">
      <div
        data-binder-item="chapter"
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData("binder-chapter", String(chapterIdx));
          e.dataTransfer.effectAllowed = "move";
        }}
        onDragOver={(e) => {
          const hasChapterDrag = e.dataTransfer.types.includes("binder-chapter");
          const hasSceneDrag = e.dataTransfer.types.includes("binder-scene");
          if (!hasChapterDrag && !hasSceneDrag) return;
          e.preventDefault();
          if (hasChapterDrag) {
            e.currentTarget.classList.add("border-t-2", "border-indigo-500");
          }
          if (hasSceneDrag) {
            e.currentTarget.classList.add("bg-amber-700/20");
          }
        }}
        onDragLeave={(e) => {
          e.currentTarget.classList.remove("border-t-2", "border-indigo-500");
          e.currentTarget.classList.remove("bg-amber-700/20");
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.currentTarget.classList.remove("border-t-2", "border-indigo-500");
          e.currentTarget.classList.remove("bg-amber-700/20");

          const chapterData = e.dataTransfer.getData("binder-chapter");
          if (chapterData) {
            const fromIdx = parseInt(chapterData, 10);
            if (!Number.isNaN(fromIdx)) {
              moveChapter(fromIdx, chapterIdx);
            }
            return;
          }

          const sceneData = e.dataTransfer.getData("binder-scene");
          if (sceneData) {
            const source = JSON.parse(sceneData);
            const appendIdx = (chapter.scenes || []).length;
            moveScene(source.chapterIdx, source.sceneIdx, chapterIdx, appendIdx);
          }
        }}
        className={`flex items-center gap-1 px-1 py-1 mx-1 rounded cursor-pointer transition-all group border outline-none
          ${
            selectedChapter === chapterIdx
              ? "bg-amber-950/40 text-amber-300/80 border-transparent focus:bg-amber-600/35 focus:border-amber-400 focus:ring-1 focus:ring-amber-400/40 focus:text-white"
              : "text-gray-400 border-transparent hover:bg-white/5 hover:text-white focus:bg-white/10 focus:border-gray-500/40 focus:text-gray-200"
          }
        `}
        onClick={(e) => {
          selectChapter(chapterIdx);
          e.currentTarget.focus();
        }}
        onDoubleClick={() => {
          setRenameValue(chapter.title);
          setIsRenamingBinder({ type: "chapter", chapterIdx });
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          showBinderContextMenu(e.clientX, e.clientY, "chapter", chapterIdx);
        }}
        onKeyDown={async (e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          e.stopPropagation();
          setExpandedChapters((prev) => ({ ...prev, [chapterIdx]: true }));
          const created = await addScene(chapterIdx);
          if (created && typeof created.sceneIdx === "number") {
            selectScene(chapterIdx, created.sceneIdx);
          }
        }}
        tabIndex={0}
      >
        <button
          onClick={(e) => {
            e.stopPropagation();
            setExpandedChapters((prev) => ({ ...prev, [chapterIdx]: !isExpanded }));
          }}
          className="p-0.5 hover:bg-white/10 rounded"
        >
          {isExpanded ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
        </button>
        <span className="text-sm cursor-grab">📁</span>
        <span className="text-[11px] font-bold truncate flex-1">{chapter.title}</span>
        {onPinRelationships && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onPinRelationships(chapterIdx, chapter.title);
            }}
            className="p-0.5 rounded transition-all opacity-0 group-hover/chapter:opacity-100 text-gray-600 hover:text-[#FF8705]"
            title="📌 Pin สถานะความสัมพันธ์ ณ Chapter นี้"
          >
            <Pin size={10} />
          </button>
        )}
        <span className="text-[8px] text-gray-600">{(chapter.scenes || []).length}</span>
      </div>

      {isExpanded && (
        <div
          className="ml-4 border-l border-[#1a1a1a]/50 min-h-[6px]"
          onDragOver={(e) => {
            if (!e.dataTransfer.types.includes("binder-scene")) return;
            e.preventDefault();
            if (e.target === e.currentTarget) {
              e.currentTarget.classList.add("bg-indigo-500/10");
            }
          }}
          onDragLeave={(e) => {
            if (e.target === e.currentTarget) {
              e.currentTarget.classList.remove("bg-indigo-500/10");
            }
          }}
          onDrop={(e) => {
            if (!e.dataTransfer.types.includes("binder-scene")) return;
            if (e.target !== e.currentTarget) return;
            e.preventDefault();
            e.currentTarget.classList.remove("bg-indigo-500/10");
            const data = e.dataTransfer.getData("binder-scene");
            if (!data) return;
            const source = JSON.parse(data);
            const appendIdx = (chapter.scenes || []).length;
            moveScene(source.chapterIdx, source.sceneIdx, chapterIdx, appendIdx);
          }}
        >
          {(chapter.scenes || []).map((scene, sceneIdx) => (
            <BinderSceneItem
              key={scene.id || sceneIdx}
              scene={scene}
              chapterIdx={chapterIdx}
              sceneIdx={sceneIdx}
              selectedScene={selectedScene}
              selectScene={selectScene}
              renameScene={renameScene}
              moveScene={moveScene}
              isRenamingBinder={isRenamingBinder}
              setIsRenamingBinder={setIsRenamingBinder}
              renameValue={renameValue}
              setRenameValue={setRenameValue}
              showBinderContextMenu={showBinderContextMenu}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default BinderChapterItem;
