import React from "react";
import { ChevronDown, ChevronRight, FileText, FolderOpen } from "lucide-react";
import { getSceneMetricEntries } from "../../utils/sceneMetadata";
import ChapterMetricInlineSummary from "./metrics/ChapterMetricInlineSummary";
import SceneMetricHistogram from "./metrics/SceneMetricHistogram";
import WriterEditorialFilterBar from "./WriterEditorialFilterBar";
import { getSceneLabelStyle } from "../../utils/sceneLabelPalette";
import { buildWriterEditorialFilterModel } from "../../utils/writerEditorialFilters";

const CorkboardView = ({
  manuscript,
  viewExpandedChapters,
  setViewExpandedChapters,
  selectedScene,
  selectedChapter,
  selectScene,
  selectChapter,
  symbolRegistry,
  editorialFilterKeys,
  setEditorialFilterKeys,
}) => {
  const activeChapterIdx = selectedScene?.chapterIdx ?? selectedChapter;
  const filterModel = React.useMemo(
    () =>
      buildWriterEditorialFilterModel(
        manuscript,
        symbolRegistry,
        editorialFilterKeys,
      ),
    [editorialFilterKeys, manuscript, symbolRegistry],
  );
  const visibleChapters = filterModel.chapters;

  const isChapterExpanded = (chapterIdx) => {
    return viewExpandedChapters[chapterIdx] !== false;
  };
  const toggleEditorialFilter = (filterKey) => {
    setEditorialFilterKeys?.((current) =>
      current.includes(filterKey)
        ? current.filter((key) => key !== filterKey)
        : [...current, filterKey],
    );
  };

  return (
    <div className="flex-1 overflow-auto p-6 custom-scrollbar bg-[#080808]">
      <div className="flex items-center justify-between mb-6 px-2">
        <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Corkboard View</h3>
        <div className="flex gap-4 text-[9px] text-gray-600">
          <span className="flex items-center gap-1"><FolderOpen size={10}/> {filterModel.totalVisibleChapters} / {filterModel.totalChapters} Chapters</span>
          <span className="flex items-center gap-1"><FileText size={10}/> {filterModel.totalVisibleScenes} / {filterModel.totalScenes} Scenes</span>
        </div>
      </div>

      <div className="mb-6 rounded-2xl border border-[#151920] bg-[linear-gradient(180deg,rgba(12,12,15,0.88),rgba(9,10,13,0.94))]">
        <WriterEditorialFilterBar
          activeFilterKeys={editorialFilterKeys}
          countsByKey={filterModel.countsByKey}
          totalVisibleScenes={filterModel.totalVisibleScenes}
          totalScenes={filterModel.totalScenes}
          onToggleFilter={toggleEditorialFilter}
          onClearFilters={() => setEditorialFilterKeys?.([])}
        />
      </div>

      <div className="space-y-6">
        {visibleChapters.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[#1d222b] px-6 py-10 text-center text-gray-600">
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-gray-400">
              No scenes match the active editorial filters
            </p>
            <p className="mt-2 text-[10px] text-gray-600">
              ลอง clear filter เพื่อกลับมาดูทุก chapter
            </p>
          </div>
        )}

        {visibleChapters.map((chapterEntry) => {
          const { chapter, chapterIdx, scenes: visibleScenes, totalSceneCount } =
            chapterEntry;
          const isExpanded = isChapterExpanded(chapterIdx);
          const isActiveChapter = activeChapterIdx === chapterIdx;
          const scenes = chapter.scenes || [];
          const chapterWordCount = scenes.reduce((sum, s) => sum + (s.content?.split(/\s+/).filter(Boolean).length || 0), 0);

          return (
            <div key={chapter.id || chapterIdx} className="bg-[#0a0a0a] rounded-xl border border-white/5 overflow-hidden">
              <div
                onClick={() => selectChapter(chapterIdx)}
                className={`px-5 py-4 flex flex-wrap items-center gap-3 cursor-pointer border-b transition-all ${
                  isActiveChapter
                    ? "bg-[linear-gradient(180deg,rgba(34,35,42,0.98),rgba(20,21,26,0.96))] border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
                    : "bg-[linear-gradient(180deg,rgba(28,29,34,0.96),rgba(18,19,24,0.94))] border-white/[0.07] hover:bg-[linear-gradient(180deg,rgba(34,35,40,0.98),rgba(22,23,28,0.96))]"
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
                  <span className="inline-flex rounded-full bg-[linear-gradient(135deg,rgba(34,211,238,0.96),rgba(59,130,246,0.98),rgba(139,92,246,0.96))] p-[1px] shadow-[0_12px_26px_rgba(76,116,255,0.18)]">
                    <span className="rounded-full bg-[linear-gradient(180deg,rgba(19,23,34,0.96),rgba(13,16,24,0.98))] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                      {editorialFilterKeys.length > 0
                        ? `${visibleScenes.length}/${totalSceneCount} scenes`
                        : `${scenes.length} ${scenes.length === 1 ? "scene" : "scenes"}`}
                    </span>
                  </span>
                </div>
                {scenes.length > 0 && (
                  <ChapterMetricInlineSummary
                    chapter={chapter}
                    chapterIdx={chapterIdx}
                    className="min-w-[18rem] flex-1 justify-center"
                  />
                )}
                <div className="ml-auto flex items-center gap-3">
                  {chapter.label && chapter.label !== "none" && (
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: getSceneLabelStyle(chapter.label).fill }}
                    />
                  )}
                  <span className="text-[10px] text-gray-500 font-mono">{chapterWordCount.toLocaleString()} words</span>
                </div>
              </div>

              {isExpanded && scenes.length > 0 && (
                <div className="p-5 grid grid-cols-3 gap-4">
                    {visibleScenes.map(({ scene, sceneIdx }) => {
                      const wordCount = scene.content?.split(/\s+/).filter(Boolean).length || 0;
                      const targetWords = scene.targetWords || 1000;
                      const progress = Math.min(100, Math.round((wordCount / targetWords) * 100));
                      const isSelected = selectedScene?.chapterIdx === chapterIdx && selectedScene?.sceneIdx === sceneIdx;
                      const sceneMetricEntries = getSceneMetricEntries(scene?.metrics);
                      const labelStyle = getSceneLabelStyle(scene.label);
                      const cardBorderColor = labelStyle.border;
                      const cardGlow = labelStyle.glow;
                      const cardBackground = isSelected
                        ? "linear-gradient(180deg, rgba(20,20,26,0.98), rgba(12,12,16,0.98))"
                        : "linear-gradient(180deg, rgba(16,16,18,0.98), rgba(12,12,14,0.96))";

                      return (
                        <div
                          key={scene.id || sceneIdx}
                          onClick={() => selectScene(chapterIdx, sceneIdx)}
                          className="p-5 rounded-2xl cursor-pointer transition-all border relative overflow-hidden"
                          style={{
                            background: cardBackground,
                            borderColor: cardBorderColor,
                            boxShadow: isSelected
                              ? `0 0 0 1px ${cardBorderColor}, 0 18px 36px ${cardGlow}`
                              : `0 12px 28px rgba(0,0,0,0.18)`,
                          }}
                        >
                          <div
                            className="absolute inset-x-0 top-0 h-px opacity-70"
                            style={{
                              background: `linear-gradient(90deg, transparent, ${labelStyle.edge}, transparent)`,
                            }}
                          />

                          <div className="flex items-center gap-2 mb-2">
                            <FileText size={14} className="text-gray-500 flex-shrink-0"/>
                            <span className="text-sm font-bold text-white truncate">{scene.title}</span>
                          </div>

                          <p className="text-[10px] text-gray-500 line-clamp-2 mb-4 min-h-[30px]">
                            {scene.synopsis || "No synopsis..."}
                          </p>

                          <SceneMetricHistogram
                            entries={sceneMetricEntries}
                            className="mb-4"
                            titlePrefix={`${scene.title} scene histogram`}
                          />

                          <div className="flex items-center gap-2 mb-4">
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
