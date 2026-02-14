import React from "react";
import { ChevronDown, ChevronRight, FileText, FolderOpen } from "lucide-react";

const OutlinerView = ({
  manuscript,
  selectedScene,
  selectedChapter,
  selectScene,
  selectChapter,
  expandedOutlineChapters,
  setExpandedOutlineChapters,
}) => {
  const isChapterExpanded = (chapterIdx) => {
    return expandedOutlineChapters?.[chapterIdx] !== false;
  };

  const toggleChapter = (chapterIdx, e) => {
    e.stopPropagation();
    setExpandedOutlineChapters?.((prev) => ({
      ...prev,
      [chapterIdx]: !isChapterExpanded(chapterIdx),
    }));
  };

  return (
    <div className="flex-1 overflow-auto custom-scrollbar bg-[#080808]">
      <div className="sticky top-0 bg-[#0d0d0d] border-b border-white/10 z-10">
        <div className="grid grid-cols-12 gap-2 px-4 py-2 text-[9px] font-black uppercase tracking-widest text-gray-500">
          <div className="col-span-4">Title & Synopsis</div>
          <div className="col-span-1 text-center">Label</div>
          <div className="col-span-2 text-center">Status</div>
          <div className="col-span-2 text-center">Chapter</div>
          <div className="col-span-1 text-center">Target</div>
          <div className="col-span-1 text-center">Words</div>
          <div className="col-span-1 text-center">Progress</div>
        </div>
      </div>

      <div className="divide-y divide-white/5">
        {manuscript.map((chapter, chapterIdx) => {
          const chapterWordCount = (chapter.scenes || []).reduce((sum, s) =>
            sum + (s.content?.split(/\s+/).filter(Boolean).length || 0), 0
          );
          const chapterTarget = (chapter.scenes || []).reduce((sum, s) =>
            sum + (s.targetWords || 1000), 0
          );
          const chapterProgress = chapterTarget > 0
            ? Math.min(100, Math.round((chapterWordCount / chapterTarget) * 100))
            : 0;

          return (
            <div key={chapter.id || chapterIdx}>
              <div
                onClick={() => selectChapter(chapterIdx)}
                className={`grid grid-cols-12 gap-2 px-4 py-3 cursor-pointer transition-all ${
                  selectedChapter === chapterIdx
                    ? "bg-amber-950/30"
                    : "hover:bg-white/5"
                }`}
              >
                <div className="col-span-4 flex items-center gap-2">
                  <button
                    onClick={(e) => toggleChapter(chapterIdx, e)}
                    className="text-amber-500 hover:text-amber-400"
                  >
                    {isChapterExpanded(chapterIdx) ? <ChevronDown size={14}/> : <ChevronRight size={14}/>}
                  </button>
                  <FolderOpen size={14} className="text-amber-500"/>
                  <span className="font-bold text-amber-400 truncate">{chapter.title}</span>
                  <span className="text-[10px] text-gray-600 ml-1">({(chapter.scenes || []).length})</span>
                </div>
                <div className="col-span-1 flex justify-center items-center">
                  {chapter.label && chapter.label !== "none" && (
                    <div
                      className={`w-3 h-3 rounded-full ${
                        chapter.label === "red"
                          ? "bg-red-500"
                          : chapter.label === "yellow"
                            ? "bg-yellow-500"
                            : chapter.label === "green"
                              ? "bg-green-500"
                              : chapter.label === "blue"
                                ? "bg-blue-500"
                                : "bg-purple-500"
                      }`}
                    />
                  )}
                </div>
                <div className="col-span-2 flex justify-center items-center">
                  {chapter.status && (
                    <span
                      className={`text-[8px] font-bold px-2 py-0.5 rounded ${
                        chapter.status === "done" || chapter.status === "final_draft"
                          ? "bg-emerald-900/30 text-emerald-400"
                          : chapter.status === "revised_draft"
                            ? "bg-blue-900/30 text-blue-400"
                            : chapter.status === "first_draft"
                              ? "bg-yellow-900/30 text-yellow-400"
                              : chapter.status === "in_progress"
                                ? "bg-purple-900/30 text-purple-400"
                                : "bg-gray-800 text-gray-500"
                      }`}
                    >
                      {(chapter.status || "").replace(/_/g, " ").toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="col-span-2" />
                <div className="col-span-1 text-center text-[10px] text-gray-500 font-mono">
                  {chapterTarget.toLocaleString()}
                </div>
                <div className="col-span-1 text-center text-[10px] text-gray-400 font-mono">
                  {chapterWordCount.toLocaleString()}
                </div>
                <div className="col-span-1 flex items-center gap-1 px-1">
                  <div className="flex-1 h-1.5 bg-[#1a1a1a] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        chapterProgress >= 100
                          ? "bg-green-500"
                          : chapterProgress >= 75
                            ? "bg-blue-500"
                            : chapterProgress >= 50
                              ? "bg-yellow-500"
                              : "bg-gray-600"
                      }`}
                      style={{ width: `${chapterProgress}%` }}
                    />
                  </div>
                  <span className="text-[9px] text-gray-500 font-mono">{chapterProgress}%</span>
                </div>
              </div>

              {isChapterExpanded(chapterIdx) && (chapter.scenes || []).map((scene, sceneIdx) => {
                const wordCount = scene.content?.split(/\s+/).filter(Boolean).length || 0;
                const targetWords = scene.targetWords || 1000;
                const progress = Math.min(100, Math.round((wordCount / targetWords) * 100));
                const isSelected = selectedScene?.chapterIdx === chapterIdx && selectedScene?.sceneIdx === sceneIdx;

                return (
                  <div
                    key={scene.id || sceneIdx}
                    onClick={() => selectScene(chapterIdx, sceneIdx)}
                    className={`grid grid-cols-12 gap-2 px-4 py-2 cursor-pointer transition-all ${
                      isSelected ? "bg-indigo-950/30" : "hover:bg-white/5"
                    }`}
                  >
                    <div className="col-span-4 pl-10 flex flex-col justify-center">
                      <div className="flex items-center gap-2">
                        <FileText size={12} className="text-gray-500 flex-shrink-0"/>
                        <span className="text-sm text-gray-300 truncate">{scene.title}</span>
                      </div>
                      {scene.synopsis && (
                        <p className="text-[10px] text-gray-600 truncate ml-5 mt-0.5">{scene.synopsis}</p>
                      )}
                    </div>
                    <div className="col-span-1 flex justify-center items-center">
                      {scene.label && scene.label !== "none" && (
                        <div
                          className={`w-2.5 h-2.5 rounded-full ${
                            scene.label === "red"
                              ? "bg-red-500"
                              : scene.label === "yellow"
                                ? "bg-yellow-500"
                                : scene.label === "green"
                                  ? "bg-green-500"
                                  : scene.label === "blue"
                                    ? "bg-blue-500"
                                    : "bg-purple-500"
                          }`}
                        />
                      )}
                    </div>
                    <div className="col-span-2 flex justify-center items-center">
                      {scene.status && (
                        <span
                          className={`text-[8px] font-bold px-2 py-0.5 rounded ${
                            scene.status === "done" || scene.status === "final_draft"
                              ? "bg-emerald-900/30 text-emerald-400"
                              : scene.status === "revised_draft"
                                ? "bg-blue-900/30 text-blue-400"
                                : scene.status === "first_draft"
                                  ? "bg-yellow-900/30 text-yellow-400"
                                  : scene.status === "in_progress"
                                    ? "bg-purple-900/30 text-purple-400"
                                    : "bg-gray-800 text-gray-500"
                          }`}
                        >
                          {scene.status.replace(/_/g, " ").toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="col-span-2 flex justify-center items-center">
                      <span className="text-[10px] text-amber-500/70 truncate">{chapter.title}</span>
                    </div>
                    <div className="col-span-1 text-center text-[10px] text-gray-500 font-mono">
                      {targetWords.toLocaleString()}
                    </div>
                    <div className="col-span-1 text-center text-[10px] text-gray-400 font-mono">
                      {wordCount.toLocaleString()}
                    </div>
                    <div className="col-span-1 flex items-center gap-1 px-1">
                      <div className="flex-1 h-1 bg-[#1a1a1a] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            progress >= 100
                              ? "bg-green-500"
                              : progress >= 75
                                ? "bg-blue-500"
                                : progress >= 50
                                  ? "bg-yellow-500"
                                  : "bg-gray-600"
                          }`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <span className="text-[9px] text-gray-500 font-mono">{progress}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default OutlinerView;
