import React from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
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
}) => {
  if (isRenamingBinder?.type === "chapter" && isRenamingBinder?.chapterIdx === chapterIdx) {
    return (
      <input
        ref={(input) => input && input.focus()}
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
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData("binder-chapter", String(chapterIdx));
          e.dataTransfer.effectAllowed = "move";
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.currentTarget.classList.add("border-t-2", "border-indigo-500");
        }}
        onDragLeave={(e) => {
          e.currentTarget.classList.remove("border-t-2", "border-indigo-500");
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.currentTarget.classList.remove("border-t-2", "border-indigo-500");
          const fromIdx = parseInt(e.dataTransfer.getData("binder-chapter"), 10);
          if (!Number.isNaN(fromIdx)) {
            moveChapter(fromIdx, chapterIdx);
          }
        }}
        className={`flex items-center gap-1 px-1 py-1 mx-1 rounded cursor-pointer transition-all group
          ${
            selectedChapter === chapterIdx
              ? "bg-amber-600/20 text-amber-300"
              : "text-gray-400 hover:bg-white/5 hover:text-white"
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
        <span className="text-[8px] text-gray-600">{(chapter.scenes || []).length}</span>
      </div>

      {isExpanded && (
        <div className="ml-4 border-l border-[#1a1a1a]/50">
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
