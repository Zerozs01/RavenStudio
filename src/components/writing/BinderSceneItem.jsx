import React from "react";

const BinderSceneItem = ({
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
        autoFocus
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
      data-binder-item="scene"
      draggable
      onDragStart={(e) => {
        e.stopPropagation();
        e.dataTransfer.setData("binder-scene", JSON.stringify({ chapterIdx, sceneIdx }));
        e.dataTransfer.effectAllowed = "move";
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const rect = e.currentTarget.getBoundingClientRect();
        const isAfter = e.clientY > rect.top + rect.height / 2;
        e.currentTarget.dataset.dropPosition = isAfter ? "after" : "before";
        e.currentTarget.classList.remove("border-t-2", "border-b-2");
        e.currentTarget.classList.add(isAfter ? "border-b-2" : "border-t-2", "border-indigo-500");
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        e.stopPropagation();
        delete e.currentTarget.dataset.dropPosition;
        e.currentTarget.classList.remove("border-t-2", "border-b-2", "border-indigo-500");
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const dropPosition = e.currentTarget.dataset.dropPosition;
        delete e.currentTarget.dataset.dropPosition;
        e.currentTarget.classList.remove("border-t-2", "border-b-2", "border-indigo-500");
        const data = e.dataTransfer.getData("binder-scene");
        if (data) {
          const source = JSON.parse(data);
          const targetIdx = dropPosition === "after" ? sceneIdx + 1 : sceneIdx;
          moveScene(source.chapterIdx, source.sceneIdx, chapterIdx, targetIdx);
        }
      }}
      onClick={(e) => {
        e.stopPropagation();
        selectScene(chapterIdx, sceneIdx);
        e.currentTarget.focus();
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
      className={`flex items-center gap-2 px-2 py-1 mx-1 rounded cursor-pointer transition-all border outline-none
        ${
          selectedScene?.chapterIdx === chapterIdx && selectedScene?.sceneIdx === sceneIdx
            ? "bg-indigo-950/40 text-indigo-300/80 border-transparent focus:bg-indigo-600/35 focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400/40 focus:text-white"
            : "text-gray-500 border-transparent hover:bg-white/5 hover:text-white focus:bg-white/10 focus:border-gray-500/40 focus:text-gray-200"
        }
      `}
    >
      <span className="text-xs cursor-grab">📄</span>
      <span className="text-[10px] truncate">{scene.title}</span>
    </div>
  );
};

export default BinderSceneItem;
