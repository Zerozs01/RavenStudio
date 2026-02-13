import React from "react";
import { ChevronDown, ChevronRight, FolderOpen, Plus } from "lucide-react";

const BinderManuscriptSection = ({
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
}) => {
  const manuscript = getManuscript();

  return (
    <div className="px-2 mb-3">
      <div
        className="flex items-center gap-2 px-2 py-1.5 text-[10px] font-black text-amber-500 uppercase tracking-wider cursor-pointer hover:bg-white/5 rounded group"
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
        <FolderOpen size={14} />
        <span className="flex-1">Manuscript</span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            addChapter();
          }}
          className="p-0.5 text-amber-600 hover:text-amber-400 opacity-0 group-hover:opacity-100 transition-opacity"
          title="Add Chapter"
        >
          <Plus size={10} />
        </button>
      </div>

      <div className="ml-2 border-l border-[#1a1a1a]">
        {manuscript.map((chapter, chapterIdx) => {
          const isExpanded = expandedChapters[chapterIdx] !== false;
          return (
            <ChapterItem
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
            />
          );
        })}
      </div>
    </div>
  );
};

const ChapterItem = ({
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
            <SceneItem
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

const SceneItem = ({
  scene,
  chapterIdx,
  sceneIdx,
  selectedScene,
  selectScene,
  renameScene,
  moveScene,
  isRenamingBinder,
  setIsRenamingBinder,
  renameValue,
  setRenameValue,
  showBinderContextMenu,
}) => {
  if (
    isRenamingBinder?.type === "scene" &&
    isRenamingBinder?.chapterIdx === chapterIdx &&
    isRenamingBinder?.sceneIdx === sceneIdx
  ) {
    return (
      <input
        ref={(input) => input && input.focus()}
        onFocus={(e) => e.target.select()}
        value={renameValue}
        onChange={(e) => setRenameValue(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") {
            renameScene(chapterIdx, sceneIdx, renameValue);
            setIsRenamingBinder(null);
          } else if (e.key === "Escape") {
            setIsRenamingBinder(null);
          }
        }}
        onBlur={() => {
          renameScene(chapterIdx, sceneIdx, renameValue);
          setIsRenamingBinder(null);
        }}
        onClick={(e) => e.stopPropagation()}
        className="w-full mx-1 px-2 py-0.5 bg-[#111] border border-indigo-500 rounded text-[10px] text-white outline-none"
      />
    );
  }

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.stopPropagation();
        e.dataTransfer.setData("binder-scene", JSON.stringify({ chapterIdx, sceneIdx }));
        e.dataTransfer.effectAllowed = "move";
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.classList.add("border-t-2", "border-indigo-500");
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.classList.remove("border-t-2", "border-indigo-500");
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.classList.remove("border-t-2", "border-indigo-500");
        const data = e.dataTransfer.getData("binder-scene");
        if (data) {
          const source = JSON.parse(data);
          moveScene(source.chapterIdx, source.sceneIdx, chapterIdx, sceneIdx);
        }
      }}
      onClick={(e) => {
        e.stopPropagation();
        selectScene(chapterIdx, sceneIdx);
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        setRenameValue(scene.title);
        setIsRenamingBinder({ type: "scene", chapterIdx, sceneIdx });
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        showBinderContextMenu(e.clientX, e.clientY, "scene", chapterIdx, sceneIdx);
      }}
      tabIndex={0}
      className={`flex items-center gap-2 px-2 py-1 mx-1 rounded cursor-pointer transition-all
        ${
          selectedScene?.chapterIdx === chapterIdx && selectedScene?.sceneIdx === sceneIdx
            ? "bg-indigo-600/20 text-indigo-300"
            : "text-gray-500 hover:bg-white/5 hover:text-white"
        }
      `}
    >
      <span className="text-xs cursor-grab">📄</span>
      <span className="text-[10px] truncate">{scene.title}</span>
    </div>
  );
};

export default BinderManuscriptSection;
