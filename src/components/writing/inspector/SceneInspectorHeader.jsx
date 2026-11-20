import React from "react";

const SceneInspectorHeader = ({ chapterTitle, sceneTitle }) => {
  return (
    <div className="mb-2 border-b border-white/5 pb-2 pt-1 text-center">
      <p className="text-[9px] leading-none text-amber-500/70">{chapterTitle}</p>
      <p className="mt-1 text-[13px] font-bold leading-tight text-white">
        {sceneTitle}
      </p>
    </div>
  );
};

export default SceneInspectorHeader;
