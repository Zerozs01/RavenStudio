import React from "react";
import { ChevronDown, ChevronRight, FileText, FolderOpen } from "lucide-react";

const CorkboardView = ({
  manuscript,
  viewExpandedChapters,
  setViewExpandedChapters,
  selectedScene,
  selectedChapter,
  selectScene,
  selectChapter,
}) => {
  const isChapterExpanded = (chapterIdx) => {
    return viewExpandedChapters[chapterIdx] !== false;
  };

  return (
    <div className="flex-1 overflow-auto p-6 custom-scrollbar bg-[#080808]">
      <div className="flex items-center justify-between mb-6 px-2">
        <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Corkboard View</h3>
        <div className="flex gap-4 text-[9px] text-gray-600">
          <span className="flex items-center gap-1"><FolderOpen size={10}/> {manuscript.length} Chapters</span>
          <span className="flex items-center gap-1"><FileText size={10}/> {manuscript.reduce((sum, ch) => sum + (ch.scenes?.length || 0), 0)} Scenes</span>
        </div>
      </div>

      <div className="space-y-6">
        {manuscript.map((chapter, chapterIdx) => {
          const isExpanded = isChapterExpanded(chapterIdx);
          const scenes = chapter.scenes || [];
          const chapterWordCount = scenes.reduce((sum, s) => sum + (s.content?.split(/\s+/).filter(Boolean).length || 0), 0);

          return (
            <div key={chapter.id || chapterIdx} className="bg-[#0a0a0a] rounded-xl border border-white/5 overflow-hidden">
              <div
                onClick={() => selectChapter(chapterIdx)}
                className={`px-4 py-3 flex items-center justify-between cursor-pointer transition-all ${
                  selectedChapter === chapterIdx
                    ? "bg-amber-950/40 border-b border-amber-900/30"
                    : "hover:bg-white/5 border-b border-white/5"
                }`}
              >
                <div className="flex items-center gap-3">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setViewExpandedChapters((prev) => ({ ...prev, [chapterIdx]: !isExpanded }));
                    }}
                    className="text-amber-500 hover:text-amber-400 p-1 -ml-1"
                  >
                    {isExpanded ? <ChevronDown size={16}/> : <ChevronRight size={16}/>}
                  </button>
                  <FolderOpen size={16} className="text-amber-500"/>
                  <span className="font-bold text-amber-400">{chapter.title}</span>
                  <span className="text-[10px] text-gray-600 bg-amber-950/30 px-2 py-0.5 rounded-full">
                    {scenes.length} {scenes.length === 1 ? "scene" : "scenes"}
                  </span>
                </div>
                <div className="flex items-center gap-3">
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
                  <span className="text-[10px] text-gray-500 font-mono">{chapterWordCount.toLocaleString()} words</span>
                </div>
              </div>

              {isExpanded && scenes.length > 0 && (
                <div className="p-4 grid grid-cols-3 gap-3">
                  {scenes.map((scene, sceneIdx) => {
                    const wordCount = scene.content?.split(/\s+/).filter(Boolean).length || 0;
                    const targetWords = scene.targetWords || 1000;
                    const progress = Math.min(100, Math.round((wordCount / targetWords) * 100));
                    const isSelected = selectedScene?.chapterIdx === chapterIdx && selectedScene?.sceneIdx === sceneIdx;

                    return (
                      <div
                        key={scene.id || sceneIdx}
                        onClick={() => selectScene(chapterIdx, sceneIdx)}
                        className={`p-4 rounded-lg cursor-pointer transition-all border relative overflow-hidden ${
                          isSelected
                            ? "bg-indigo-950/30 border-indigo-500/50 ring-2 ring-indigo-500"
                            : "bg-[#0d0d0d] border-white/10 hover:border-indigo-500/30"
                        }`}
                      >
                        {scene.label && scene.label !== "none" && (
                          <div
                            className={`absolute top-0 left-0 right-0 h-1 ${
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

                        <div className="flex items-center gap-2 mb-2">
                          <FileText size={14} className="text-gray-500 flex-shrink-0"/>
                          <span className="text-sm font-bold text-white truncate">{scene.title}</span>
                        </div>

                        <p className="text-[10px] text-gray-500 line-clamp-3 mb-3 min-h-[36px]">
                          {scene.synopsis || "No synopsis..."}
                        </p>

                        <div className="flex items-center gap-2 mb-2">
                          <div className="flex-1 h-1.5 bg-[#1a1a1a] rounded-full overflow-hidden">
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

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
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
                          <span className="text-[9px] text-gray-600 font-mono">
                            {wordCount.toLocaleString()}/{targetWords.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {isExpanded && scenes.length === 0 && (
                <div className="p-8 text-center text-gray-600 text-sm">
                  No scenes in this chapter
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CorkboardView;
