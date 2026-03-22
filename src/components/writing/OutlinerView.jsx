import React from "react";
import { ChevronDown, ChevronRight, FolderOpen } from "lucide-react";
import ChapterMetricInlineSummary from "./metrics/ChapterMetricInlineSummary";
import { getSceneLabelStyle } from "../../utils/sceneLabelPalette";
import { normalizeChapterRating } from "../../utils/chapterMetadata";
import { useBinderStore } from "../../stores/useBinderStore";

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

const OutlinerView = ({
  manuscript,
  selectedScene,
  selectedChapter,
  selectScene,
  selectChapter,
  expandedOutlineChapters,
  setExpandedOutlineChapters,
}) => {
  const updateChapterMetadata = useBinderStore(
    (state) => state.updateChapterMetadata,
  );
  const [chapterRatingDrafts, setChapterRatingDrafts] = React.useState({});

  const isChapterExpanded = (chapterIdx) =>
    expandedOutlineChapters?.[chapterIdx] !== false;

  const getChapterRatingValue = (chapter, chapterIdx) =>
    chapterRatingDrafts[chapterIdx] ??
    normalizeChapterRating(chapter?.chapterRating);

  const toggleChapter = (chapterIdx, event) => {
    event.stopPropagation();
    setExpandedOutlineChapters?.((prev) => ({
      ...prev,
      [chapterIdx]: !isChapterExpanded(chapterIdx),
    }));
  };

  const updateChapterRatingDraft = (chapterIdx, value) => {
    setChapterRatingDrafts((prev) => ({
      ...prev,
      [chapterIdx]: normalizeChapterRating(value),
    }));
  };

  const commitChapterRating = async (chapterIdx, chapter) => {
    const draftValue = getChapterRatingValue(chapter, chapterIdx);
    const currentValue = normalizeChapterRating(chapter?.chapterRating);
    if (draftValue === currentValue) {
      setChapterRatingDrafts((prev) => {
        if (!(chapterIdx in prev)) return prev;
        const next = { ...prev };
        delete next[chapterIdx];
        return next;
      });
      return;
    }

    await updateChapterMetadata(chapterIdx, {
      chapterRating: draftValue,
    });

    setChapterRatingDrafts((prev) => {
      if (!(chapterIdx in prev)) return prev;
      const next = { ...prev };
      delete next[chapterIdx];
      return next;
    });
  };

  const totalScenes = manuscript.reduce(
    (sum, chapter) => sum + (chapter.scenes?.length || 0),
    0,
  );
  const activeChapterIdx = selectedScene?.chapterIdx ?? selectedChapter;

  return (
    <div className="flex-1 overflow-auto custom-scrollbar bg-[#080808]">
      <div className="sticky top-0 z-10 border-b border-white/10 bg-[linear-gradient(180deg,rgba(16,16,18,0.98),rgba(11,11,12,0.96))]">
        <div className="flex items-center justify-between px-5 py-4">
          <div>
            <h3 className="text-[10px] font-black uppercase tracking-[0.24em] text-slate-400">
              Outline Ledger
            </h3>
          </div>

          <div className="flex items-center gap-4 text-[9px] text-gray-600">
            <span className="flex items-center gap-1">
              <FolderOpen size={10} />
              {manuscript.length} chapters
            </span>
            <span className="flex items-center gap-1">
              {totalScenes} scenes
            </span>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-3 px-5 py-2 text-[9px] font-black uppercase tracking-[0.18em] text-gray-500">
          <div className="col-span-6">Item</div>
          <div className="col-span-2 text-center">Rating</div>
          <div className="col-span-2 text-center">Draft</div>
          <div className="col-span-2 text-center">Progress</div>
        </div>
      </div>

      <div className="divide-y divide-[#242730]">
        {manuscript.map((chapter, chapterIdx) => {
          const scenes = chapter.scenes || [];
          const chapterRating = getChapterRatingValue(chapter, chapterIdx);
          const chapterRatingAccent = getChapterRatingAccent(chapterRating);
          const isActiveChapter = activeChapterIdx === chapterIdx;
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
              className={
                isActiveChapter
                  ? "bg-[linear-gradient(180deg,rgba(28,30,36,0.78),rgba(12,13,17,0.2))]"
                  : ""
              }
            >
              <div
                onClick={() => selectChapter(chapterIdx)}
                className={`grid grid-cols-12 gap-3 px-5 py-4 cursor-pointer border-y transition-all ${
                  isActiveChapter
                    ? "border-[#2b2f39] bg-[linear-gradient(180deg,rgba(40,43,50,0.96),rgba(24,26,32,0.96))] shadow-[inset_0_1px_0_rgba(255,255,255,0.01)]"
                    : "hover:bg-white/[0.03]"
                }`}
              >
                <div className="col-span-6 min-w-0">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(event) => toggleChapter(chapterIdx, event)}
                      className="text-amber-500 hover:text-amber-400"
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
                      {scenes.length}
                    </span>
                  </div>

                  {scenes.length > 0 && (
                    <div className="mt-2 pl-6">
                      <ChapterMetricInlineSummary
                        chapter={chapter}
                        chapterIdx={chapterIdx}
                      />
                    </div>
                  )}
                </div>

                <div className="col-span-2 flex items-center justify-center">
                  <div
                    className={`w-full max-w-[12rem] rounded-2xl border px-3 py-2 shadow-[0_14px_30px_rgba(0,0,0,0.16)] ${
                      isActiveChapter
                        ? "border-white/[0.1] bg-[linear-gradient(180deg,rgba(24,25,30,0.98),rgba(13,14,17,0.98))]"
                        : "border-white/[0.08] bg-[linear-gradient(180deg,rgba(19,19,22,0.96),rgba(11,11,13,0.98))]"
                    }`}
                    onClick={(event) => event.stopPropagation()}
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span className="text-[8px] font-black uppercase tracking-[0.16em] text-gray-500">
                        Rating
                      </span>
                      <span
                        className="rounded-full border px-2 py-0.5 text-[10px] font-black shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
                        style={{
                          color: "#ffffff",
                          borderColor: `${chapterRatingAccent}55`,
                          background:
                            "linear-gradient(180deg,rgba(28,28,34,0.96),rgba(15,15,18,0.98))",
                        }}
                      >
                        {chapterRating}/10
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="10"
                      step="1"
                      value={chapterRating}
                      onChange={(event) =>
                        updateChapterRatingDraft(chapterIdx, event.target.value)
                      }
                      onPointerUp={() => commitChapterRating(chapterIdx, chapter)}
                      onBlur={() => commitChapterRating(chapterIdx, chapter)}
                      className="h-1.5 w-full cursor-pointer accent-violet-500"
                      style={{ accentColor: chapterRatingAccent }}
                    />
                  </div>
                </div>

                <div className="col-span-2 flex items-center justify-end text-[10px] font-mono text-slate-300">
                  {chapterWordCount.toLocaleString()} / {chapterTarget.toLocaleString()}
                </div>

                <div className="col-span-2 flex items-center gap-2">
                  <div className="flex-1 h-1.5 overflow-hidden rounded-full bg-[#1a1a1a]">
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
                  <span className="text-[9px] font-mono text-gray-500">
                    {chapterProgress}%
                  </span>
                </div>
              </div>

              {isChapterExpanded(chapterIdx) &&
                scenes.map((scene, sceneIdx) => {
                  const wordCount =
                    scene.content?.split(/\s+/).filter(Boolean).length || 0;
                  const targetWords = scene.targetWords || 1000;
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
                      className={`grid grid-cols-12 gap-3 px-5 py-3 cursor-pointer transition-all ${
                        isSelected
                          ? "bg-[linear-gradient(180deg,rgba(18,18,28,0.96),rgba(12,12,16,0.96))]"
                          : isActiveChapter
                            ? "hover:bg-white/[0.03]"
                            : "hover:bg-white/[0.02]"
                      }`}
                    >
                      <div className="col-span-6 min-w-0 pl-7">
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

                      <div className="col-span-2 flex items-center justify-center">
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

                      <div className="col-span-2 flex items-center justify-end text-[10px] font-mono text-slate-300">
                        {wordCount.toLocaleString()} / {targetWords.toLocaleString()}
                      </div>

                      <div className="col-span-2 flex items-center gap-2">
                        <div className="flex-1 h-1 overflow-hidden rounded-full bg-[#1a1a1a]">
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
                        <span className="text-[9px] font-mono text-gray-500">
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
