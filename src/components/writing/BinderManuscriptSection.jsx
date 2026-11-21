import React, { useState } from "react";
import { ChevronDown, ChevronRight, FolderOpen, Plus } from "lucide-react";
import BinderChapterItem from "./BinderChapterItem";

const BinderManuscriptSection = ({
  defaultOpen = true,
  getManuscript,
  selectedScene,
  selectedChapter,
  expandedChapters,
  setExpandedChapters,
  selectScene,
  selectChapter,
  addChapter,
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
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const rawManuscript = getManuscript();
  const manuscript = Array.isArray(rawManuscript) ? rawManuscript : [];

  return (
    <div className="px-2 mb-3">
      <div
        className="flex items-center gap-1.5 px-2 py-1.5 text-[10px] font-black text-[#FF8705] uppercase tracking-wider cursor-pointer hover:bg-white/5 rounded group select-none"
        onClick={() => setIsOpen((prev) => !prev)}
        onContextMenu={(e) => {
          e.preventDefault();
          showBinderContextMenu(e.clientX, e.clientY, "manuscript");
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            addChapter();
          }
        }}
        tabIndex={0}
      >
        <span className="text-[#FF8705]/70">
          {isOpen ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
        </span>
        <FolderOpen size={14} />
        <span className="flex-1">Manuscript</span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            addChapter();
          }}
          className="p-0.5 text-[#FF8705]/80 hover:text-[#FF8705] opacity-0 group-hover:opacity-100 transition-opacity"
          title="Add Chapter"
        >
          <Plus size={10} />
        </button>
      </div>

      {isOpen && (
        <div className="ml-2 border-l border-[#1a1a1a]">
          {manuscript.map((chapter, chapterIdx) => {
            const isExpanded = expandedChapters[chapterIdx] !== false;
            return (
              <BinderChapterItem
                key={chapter.id || chapterIdx}
                chapter={chapter}
                chapterIdx={chapterIdx}
                isExpanded={isExpanded}
                setExpandedChapters={setExpandedChapters}
                selectedChapter={selectedChapter}
                selectedScene={selectedScene}
                selectChapter={selectChapter}
                selectScene={selectScene}
                addScene={addScene}
                renameChapter={renameChapter}
                renameScene={renameScene}
                moveChapter={moveChapter}
                moveScene={moveScene}
                isRenamingBinder={isRenamingBinder}
                setIsRenamingBinder={setIsRenamingBinder}
                renameValue={renameValue}
                setRenameValue={setRenameValue}
                showBinderContextMenu={showBinderContextMenu}
                onPinRelationships={onPinRelationships}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

export default BinderManuscriptSection;
