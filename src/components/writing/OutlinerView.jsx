import React from "react";
import { ChevronDown, ChevronRight, FolderOpen, Info } from "lucide-react";
import ChapterMetricInlineSummary from "./metrics/ChapterMetricInlineSummary";
import EditorialFilterDropdown from "./EditorialFilterDropdown";
import { getSceneLabelStyle } from "../../utils/sceneLabelPalette";
import SceneMetricStrip from "./metrics/SceneMetricStrip";
import { normalizeChapterRating } from "../../utils/chapterMetadata";
import { buildChapterMetricSummary } from "../../utils/chapterMetrics";
import {
  normalizeSceneRating,
  normalizeSceneSymbolBeats,
  SCENE_SYMBOL_STAGE_DEFINITIONS,
} from "../../utils/sceneMetadata";
import { buildWriterEditorialFilterModel } from "../../utils/writerEditorialFilters";

const getStatusBadgeClass = (status) => {
  if (status === "done" || status === "final_draft") {
    return "bg-emerald-900/30 text-emerald-400";
  }
  if (status === "revised_draft") {
    return "bg-blue-900/30 text-blue-400";
  }
  if (status === "first_draft") {
    return "bg-yellow-900/30 text-yellow-400";
  }
  if (status === "in_progress") {
    return "bg-purple-900/30 text-purple-400";
  }
  return "bg-gray-800 text-gray-500";
};

const getChapterRatingAccent = (rating) => {
  if (rating >= 9) return "#c026d3";
  if (rating >= 7) return "#8b5cf6";
  if (rating >= 5) return "#3b82f6";
  if (rating >= 3) return "#22d3ee";
  if (rating >= 1) return "#f59e0b";
  return "#6b7280";
};

const getChapterSymbolStageCounts = (chapter) => {
  const counts = SCENE_SYMBOL_STAGE_DEFINITIONS.reduce((acc, definition) => {
    acc[definition.key] = 0;
    return acc;
  }, {});

  (chapter?.scenes || []).forEach((scene) => {
    normalizeSceneSymbolBeats(scene?.symbolBeats, scene?.symbols).forEach(
      (entry) => {
        if (entry?.stage && entry.stage in counts) {
          counts[entry.stage] += 1;
        }
      },
    );
  });

  return SCENE_SYMBOL_STAGE_DEFINITIONS.map((definition) => ({
    ...definition,
    count: counts[definition.key] || 0,
  }));
};

const getSceneSymbolStageCounts = (scene) => {
  const counts = SCENE_SYMBOL_STAGE_DEFINITIONS.reduce((acc, definition) => {
    acc[definition.key] = 0;
    return acc;
  }, {});

  normalizeSceneSymbolBeats(scene?.symbolBeats, scene?.symbols).forEach(
    (entry) => {
      if (entry?.stage && entry.stage in counts) {
        counts[entry.stage] += 1;
      }
    },
  );

  return SCENE_SYMBOL_STAGE_DEFINITIONS.map((definition) => ({
    ...definition,
    count: counts[definition.key] || 0,
  }));
};

const CHAPTER_PULSE_WIDTH = 150;
const CHAPTER_PULSE_HEIGHT = 65;
const CHAPTER_PULSE_PADDING_X = 8;
const CHAPTER_PULSE_PADDING_Y = 6;
const OUTLINE_GRID_CLASS =
  "grid grid-cols-[minmax(160px,2.8fr)_minmax(100px,1.2fr)_minmax(160px,2fr)_minmax(100px,1fr)_minmax(120px,1.4fr)] gap-3 items-center";
const OUTLINE_CHAPTER_GRID_CLASS =
  "grid grid-cols-[minmax(160px,2.8fr)_minmax(100px,1.2fr)_minmax(160px,2fr)_minmax(100px,1fr)_minmax(120px,1.4fr)] gap-3 items-center";

const formatChapterAverageRating = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "0.0";
  return Number.isInteger(numeric) ? `${numeric}.0` : numeric.toFixed(1);
};

const ChapterMetricMiniRibbon = ({ chapter, chapterIdx }) => {
  const summary = buildChapterMetricSummary(chapter, chapterIdx);
  const plotWidth = CHAPTER_PULSE_WIDTH - CHAPTER_PULSE_PADDING_X * 2;
  const plotHeight = CHAPTER_PULSE_HEIGHT - CHAPTER_PULSE_PADDING_Y * 2;
  const getX = (order) =>
    CHAPTER_PULSE_PADDING_X +
    (summary.scenes.length <= 1
      ? plotWidth / 2
      : (order / (summary.scenes.length - 1)) * plotWidth);
  const getY = (value) =>
    CHAPTER_PULSE_PADDING_Y + ((5 - value) / 5) * plotHeight;

  return (
    <div className="relative group rounded-2xl border border-[#242831] bg-[linear-gradient(180deg,rgba(15,16,20,0.96),rgba(10,11,14,0.98))] p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.01)]">
      {/* Metrics Tooltip/Overlay */}
      <div className="absolute top-1 right-1 z-20">
        <div className="relative group/info">
          <button className="p-1 rounded-full text-gray-600 hover:text-amber-500 hover:bg-white/[0.05] transition-all">
            <Info size={12} />
          </button>
          
          <div className="invisible group-hover/info:visible absolute right-0 top-6 z-50 animate-in fade-in zoom-in duration-150 origin-top-right">
            <div className="bg-[#16181d] border border-white/10 rounded-xl p-3 shadow-2xl min-w-[140px]">
              <div className="mb-2 text-[8px] font-black uppercase tracking-widest text-gray-500 border-b border-white/5 pb-1">
                Chapter Metrics
              </div>
              <SceneMetricStrip
                entries={summary.averageEntries}
                variant="compact"
                className="flex-col !items-start"
              />
            </div>
          </div>
        </div>
      </div>

      <svg
        width={CHAPTER_PULSE_WIDTH}
        height={CHAPTER_PULSE_HEIGHT}
        className="block"
        role="img"
        aria-label={`Metrics pulse for ${summary.chapterTitle}`}
      >
        {[0, 1, 2, 3, 4, 5].map((value) => {
          const y = getY(value);
          return (
            <line
              key={`mini-grid-${chapterIdx}-${value}`}
              x1={CHAPTER_PULSE_PADDING_X}
              x2={CHAPTER_PULSE_WIDTH - CHAPTER_PULSE_PADDING_X}
              y1={y}
              y2={y}
              stroke="rgba(255,255,255,0.06)"
              strokeDasharray="3 5"
            />
          );
        })}

        {summary.series.map((metric) => {
          const points = metric.points
            .map((point) => `${getX(point.order)},${getY(point.value)}`)
            .join(" ");

          return (
            <g key={`mini-series-${chapterIdx}-${metric.key}`}>
              {metric.points.length > 1 && (
                <polyline
                  fill="none"
                  stroke={metric.color}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.9"
                  points={points}
                />
              )}
              {metric.points.map((point) => (
                <circle
                  key={point.id}
                  cx={getX(point.order)}
                  cy={getY(point.value)}
                  r={metric.points.length === 1 ? "3" : "2.4"}
                  fill={metric.color}
                  stroke="rgba(8,8,10,0.88)"
                  strokeWidth="0.8"
                />
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

const OutlinerView = ({
  manuscript,
  selectedScene,
  selectedChapter,
  selectScene,
  selectChapter,
  expandedOutlineChapters,
  setExpandedOutlineChapters,
  symbolRegistry,
  editorialFilterKeys,
  setEditorialFilterKeys,
}) => {
  const isChapterExpanded = (chapterIdx) =>
    expandedOutlineChapters?.[chapterIdx] !== false;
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

  const toggleChapter = (chapterIdx, event) => {
    event.stopPropagation();
    setExpandedOutlineChapters?.((prev) => ({
      ...prev,
      [chapterIdx]: !isChapterExpanded(chapterIdx),
    }));
  };


  const activeChapterIdx = selectedScene?.chapterIdx ?? selectedChapter;
  const toggleEditorialFilter = (filterKey) => {
    setEditorialFilterKeys?.((current) =>
      current.includes(filterKey)
        ? current.filter((key) => key !== filterKey)
        : [...current, filterKey],
    );
  };

  return (
    <div className="flex-1 overflow-auto custom-scrollbar bg-[#080808]">
      <div className="sticky top-0 z-10 border-b border-[#161920] bg-[linear-gradient(180deg,rgba(16,16,18,0.98),rgba(11,11,12,0.96))]">
        <div className="flex items-center justify-between px-5 py-4">
          <div className="flex items-center">
            <h3 className="text-[10px] font-black uppercase tracking-[0.24em] text-slate-400">
              Outline Ledger
            </h3>
            <EditorialFilterDropdown
              activeFilterKeys={editorialFilterKeys}
              countsByKey={filterModel.countsByKey}
              onToggleFilter={toggleEditorialFilter}
              onClearFilters={() => setEditorialFilterKeys?.([])}
            />
          </div>

          <div className="flex items-center gap-4 text-[9px] text-gray-600">
            <span className="flex items-center gap-1">
              <FolderOpen size={10} />
              {filterModel.totalVisibleChapters} / {filterModel.totalChapters} chapters
            </span>
            <span className="flex items-center gap-1">
              {filterModel.totalVisibleScenes} / {filterModel.totalScenes} scenes
            </span>
          </div>
        </div>


        <div
          className={`${OUTLINE_GRID_CLASS} px-5 py-2 text-[9px] font-black uppercase tracking-[0.18em] text-gray-500`}
        >
          <div>Item</div>
          <div />
          <div />
          <div className="text-center">Rating</div>
          <div className="text-center">Progress</div>
        </div>
      </div>

      <div>
        {visibleChapters.length === 0 && (
          <div className="px-5 py-12 text-center text-gray-600">
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-gray-400">
              No scenes match the active editorial filters
            </p>
            <p className="mt-2 text-[10px] text-gray-600">
              ลองปิดบาง filter เพื่อกลับมาดู manuscript ทั้งหมด
            </p>
          </div>
        )}

        {visibleChapters.map((chapterEntry) => {
          const { chapter, chapterIdx, scenes: visibleScenes, totalSceneCount } =
            chapterEntry;
          const scenes = chapter.scenes || [];
          const sceneRatings = scenes.map((scene) =>
            normalizeSceneRating(scene?.rating),
          );
          const chapterAverageRating =
            sceneRatings.length > 0
              ? Math.round(
                  (sceneRatings.reduce((sum, rating) => sum + rating, 0) /
                    sceneRatings.length) *
                    10,
                ) / 10
              : normalizeChapterRating(chapter?.chapterRating);
          const chapterRatingAccent = getChapterRatingAccent(
            Math.round(chapterAverageRating),
          );
          const chapterSymbolCounts = getChapterSymbolStageCounts(chapter);
          const isActiveChapter = activeChapterIdx === chapterIdx;
          const shouldShowChapterChart =
            isActiveChapter || isChapterExpanded(chapterIdx);
          const chapterWordCount = scenes.reduce(
            (sum, scene) =>
              sum + (scene.content?.split(/\s+/).filter(Boolean).length || 0),
            0,
          );
          const chapterTarget = scenes.reduce(
            (sum, scene) => sum + (scene.targetWords || 1000),
            0,
          );
          const chapterProgress =
            chapterTarget > 0
              ? Math.min(100, Math.round((chapterWordCount / chapterTarget) * 100))
              : 0;

          return (
            <div
              key={chapter.id || chapterIdx}
              className={`border-b border-[#111318] ${
                isActiveChapter
                  ? "bg-[linear-gradient(180deg,rgba(28,30,36,0.78),rgba(12,13,17,0.2))]"
                  : ""
              }`}
            >
              <div
                onClick={() => selectChapter(chapterIdx)}
                className={`${OUTLINE_CHAPTER_GRID_CLASS} cursor-pointer px-5 py-4 transition-all ${
                  isActiveChapter
                    ? "bg-[linear-gradient(180deg,rgba(40,43,50,0.96),rgba(24,26,32,0.96))] shadow-[inset_0_1px_0_rgba(255,255,255,0.01),inset_0_-1px_0_rgba(17,19,24,1)]"
                    : "shadow-[inset_0_-1px_0_rgba(17,19,24,1)] hover:bg-white/[0.03]"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(event) => toggleChapter(chapterIdx, event)}
                      className="flex h-8 w-8 items-center justify-center rounded-xl text-amber-500 transition-colors hover:bg-white/[0.04] hover:text-amber-400"
                      aria-label={
                        isChapterExpanded(chapterIdx)
                          ? `Collapse ${chapter.title}`
                          : `Expand ${chapter.title}`
                      }
                    >
                      {isChapterExpanded(chapterIdx) ? (
                        <ChevronDown size={14} />
                      ) : (
                        <ChevronRight size={14} />
                      )}
                    </button>
                    <FolderOpen size={14} className="text-amber-500" />
                    <span className="truncate font-bold text-amber-400">
                      {chapter.title}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] ${
                        isActiveChapter
                          ? "bg-white/[0.08] text-white/80"
                          : "bg-white/[0.04] text-gray-500"
                      }`}
                    >
                      {editorialFilterKeys.length > 0
                        ? `${visibleScenes.length}/${totalSceneCount}`
                        : scenes.length}
                    </span>
                  </div>

                  {scenes.length > 0 && (
                    <div className="mt-2 pl-6">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        {chapterSymbolCounts
                          .filter((entry) => entry.count > 0)
                          .map((entry) => (
                            <span
                              key={`${chapterIdx}-inline-${entry.key}`}
                              className="text-[9px] font-black uppercase tracking-[0.12em]"
                              style={{
                                color: entry.color,
                              }}
                            >
                              {entry.shortLabel} {entry.count}
                            </span>
                          ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Column 2: Spacer */}
                <div />

                {/* Column 3: Pulse Chart */}
                <div className="flex items-center justify-center min-w-0">
                  {shouldShowChapterChart ? (
                    <ChapterMetricMiniRibbon
                      chapter={chapter}
                      chapterIdx={chapterIdx}
                    />
                  ) : null}
                </div>

                {/* Column 4: Avg Rating */}
                <div className="flex items-center justify-center">
                  <div
                    className={`w-full max-w-[6.8rem] rounded-xl border px-2.5 py-1.5 text-center shadow-md ${
                      isActiveChapter
                        ? "border-[#2a2f39] bg-[linear-gradient(180deg,rgba(24,25,30,0.98),rgba(13,14,17,0.98))]"
                        : "border-[#242831] bg-[linear-gradient(180deg,rgba(19,19,22,0.96),rgba(11,11,13,0.98))]"
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span className="text-[7.5px] font-black uppercase tracking-[0.14em] text-gray-500">
                        Avg Rating
                      </span>
                      <span
                        className="rounded-full border px-1.5 py-0.5 text-[9px] font-black shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
                        style={{
                          color: "#ffffff",
                          borderColor: `${chapterRatingAccent}55`,
                          background:
                            "linear-gradient(180deg,rgba(28,28,34,0.96),rgba(15,15,18,0.98))",
                        }}
                      >
                        {formatChapterAverageRating(chapterAverageRating)}/10
                      </span>
                    </div>
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-[#2a2d34]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.max(
                            0,
                            Math.min(100, (chapterAverageRating / 10) * 100),
                          )}%`,
                          background: chapterRatingAccent,
                          boxShadow: `0 0 14px ${chapterRatingAccent}26`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1.5">
                  <div className="min-w-[3.2rem] text-right text-[8px] font-mono text-slate-300">
                    {chapterWordCount.toLocaleString()} / {chapterTarget.toLocaleString()}
                  </div>
                  <div className="h-1.5 w-10 overflow-hidden rounded-full bg-[#1a1a1a] sm:w-12">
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
                  <span className="w-5 text-right text-[8px] font-mono text-gray-500">
                    {chapterProgress}%
                  </span>
                </div>
              </div>

              {isChapterExpanded(chapterIdx) &&
                visibleScenes.map(({ scene, sceneIdx }) => {
                  const wordCount =
                    scene.content?.split(/\s+/).filter(Boolean).length || 0;
                  const targetWords = scene.targetWords || 1000;
                  const sceneSymbolCounts = getSceneSymbolStageCounts(scene);
                  const sceneRating = normalizeSceneRating(scene?.rating);
                  const sceneRatingAccent = getChapterRatingAccent(sceneRating);
                  const progress = Math.min(
                    100,
                    Math.round((wordCount / targetWords) * 100),
                  );
                  const isSelected =
                    selectedScene?.chapterIdx === chapterIdx &&
                    selectedScene?.sceneIdx === sceneIdx;

                  return (
                    <div
                      key={scene.id || sceneIdx}
                      onClick={() => selectScene(chapterIdx, sceneIdx)}
                      className={`${OUTLINE_GRID_CLASS} cursor-pointer px-5 py-3 transition-all ${
                        isSelected
                          ? "bg-[linear-gradient(180deg,rgba(18,18,28,0.96),rgba(12,12,16,0.96))]"
                          : isActiveChapter
                            ? "hover:bg-white/[0.03]"
                            : "hover:bg-white/[0.02]"
                      }`}
                    >
                      <div className="min-w-0 pl-7">
                        <div className="flex items-center gap-2">
                          {scene.label && scene.label !== "none" && (
                            <div
                              className="h-2 w-2 rounded-full"
                              style={{
                                backgroundColor: getSceneLabelStyle(scene.label).fill,
                              }}
                            />
                          )}
                          <span className="truncate text-sm text-gray-200">
                            {scene.title}
                          </span>
                        </div>
                        <p className="ml-5 mt-0.5 truncate text-[10px] text-gray-600">
                          {scene.synopsis || "No synopsis yet"}
                        </p>
                      </div>

                      <div className="flex items-center justify-center">
                        {scene.status ? (
                          <span
                            className={`rounded px-2 py-0.5 text-[8px] font-bold ${getStatusBadgeClass(scene.status)}`}
                          >
                            {scene.status.replace(/_/g, " ").toUpperCase()}
                          </span>
                        ) : (
                          <span className="text-[9px] uppercase tracking-[0.14em] text-gray-700">
                            No Status
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-center">
                        <div className="flex flex-wrap items-center justify-start gap-1">
                          {sceneSymbolCounts.some((entry) => entry.count > 0) ? (
                            sceneSymbolCounts.map((entry) =>
                              entry.count > 0 ? (
                                <span
                                  key={`${chapterIdx}-${sceneIdx}-${entry.key}`}
                                  className="text-[9px] font-black uppercase tracking-[0.12em]"
                                  style={{
                                    color: entry.color,
                                  }}
                                >
                                  {entry.shortLabel} {entry.count}
                                </span>
                              ) : null,
                            )
                          ) : (
                            <span className="text-[9px] uppercase tracking-[0.14em] text-gray-700">
                              No Bombs
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-center">
                        <span
                          className="rounded-full border px-2 py-0.5 text-[9px] font-black text-white"
                          style={{
                            borderColor: `${sceneRatingAccent}55`,
                            background: "rgba(15,16,19,0.92)",
                          }}
                        >
                          {sceneRating}/10
                        </span>
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        <div className="min-w-[3.6rem] text-right text-[9px] font-mono text-slate-300">
                          {wordCount.toLocaleString()} / {targetWords.toLocaleString()}
                        </div>
                        <div className="h-1 w-14 overflow-hidden rounded-full bg-[#1a1a1a] sm:w-16">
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
                        <span className="w-7 text-right text-[9px] font-mono text-gray-500">
                          {progress}%
                        </span>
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
