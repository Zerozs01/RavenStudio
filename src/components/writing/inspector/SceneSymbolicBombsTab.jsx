import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Layers, Plus, Tag, X } from "lucide-react";
import { useDocumentStore } from "../../../stores";
import {
  SCENE_SYMBOL_STAGE_DEFINITIONS,
  normalizeSceneSymbolBeats,
} from "../../../utils/sceneMetadata";
import {
  buildProjectSymbolAnalytics,
  getSceneSymbolInsights,
} from "../../../utils/symbolAnalytics";

const EMPTY_SYMBOL_REGISTRY = [];

const STATUS_STYLES = {
  awaiting_payoff: {
    label: "Awaiting Payoff",
    className:
      "border-amber-400/20 bg-amber-500/10 text-amber-200 shadow-[0_10px_24px_rgba(245,158,11,0.08)]",
    Icon: AlertTriangle,
  },
  resolved: {
    label: "Resolved",
    className:
      "border-violet-400/20 bg-violet-500/10 text-violet-200 shadow-[0_10px_24px_rgba(139,92,246,0.08)]",
    Icon: CheckCircle2,
  },
  echo_only: {
    label: "Echo Only",
    className:
      "border-fuchsia-400/20 bg-fuchsia-500/10 text-fuchsia-200 shadow-[0_10px_24px_rgba(162,28,175,0.08)]",
    Icon: Tag,
  },
  unseen: {
    label: "Unseen",
    className: "border-[#2a2e36] bg-white/[0.03] text-gray-400",
    Icon: Layers,
  },
};

const STAGE_STYLE_BY_KEY = Object.fromEntries(
  SCENE_SYMBOL_STAGE_DEFINITIONS.map((stage) => [stage.key, stage]),
);
const getTrackedStages = (stageCounts = {}) =>
  SCENE_SYMBOL_STAGE_DEFINITIONS.filter(
    (stage) => (stageCounts?.[stage.key] || 0) > 0,
  );

const SYMBOLIC_BOMBS_VIEW_MODES = [
  { key: "scene", label: "Scene Beats" },
  { key: "project", label: "Project Tracking" },
];

const SYMBOLIC_BOMBS_TOOLTIP =
  "ใช้จัดเส้น setup / trigger / payoff / echo ของ motif แต่ละตัวแบบเป็น scene beat";

const SceneSymbolicBombsTab = ({
  selectedScene,
  getSelectedSceneObj,
  getManuscript,
  updateSceneMetadata,
}) => {
  const symbolRegistry = useDocumentStore(
    (state) => state.currentDoc?.symbolRegistry ?? EMPTY_SYMBOL_REGISTRY,
  );
  const manuscript = Array.isArray(getManuscript?.()) ? getManuscript() : [];
  const scene = selectedScene ? getSelectedSceneObj?.() : null;
  const sceneSymbolBeats = normalizeSceneSymbolBeats(
    scene?.symbolBeats,
    scene?.symbols,
  );
  const [symbolBeatDrafts, setSymbolBeatDrafts] = useState([]);
  const [newSymbolName, setNewSymbolName] = useState("");
  const [activeViewMode, setActiveViewMode] = useState("scene");
  const sceneSymbolBeatSignature = JSON.stringify(sceneSymbolBeats);

  useEffect(() => {
    setSymbolBeatDrafts(sceneSymbolBeats);
  }, [scene?.id, sceneSymbolBeatSignature]);

  const workingManuscript = useMemo(() => {
    if (!Array.isArray(manuscript)) return [];
    if (!selectedScene) return manuscript;
    if (!manuscript[selectedScene.chapterIdx]?.scenes?.[selectedScene.sceneIdx]) {
      return manuscript;
    }

    const nextManuscript = [...manuscript];
    const nextChapter = {
      ...nextManuscript[selectedScene.chapterIdx],
      scenes: [...nextManuscript[selectedScene.chapterIdx].scenes],
    };
    nextChapter.scenes[selectedScene.sceneIdx] = {
      ...nextChapter.scenes[selectedScene.sceneIdx],
      symbols: symbolBeatDrafts.map((entry) => entry.label),
      symbolBeats: symbolBeatDrafts,
    };
    nextManuscript[selectedScene.chapterIdx] = nextChapter;
    return nextManuscript;
  }, [manuscript, selectedScene, symbolBeatDrafts]);

  const sceneInsights = useMemo(
    () =>
      getSceneSymbolInsights(
        symbolBeatDrafts,
        workingManuscript,
        symbolRegistry,
      ),
    [symbolBeatDrafts, workingManuscript, symbolRegistry],
  );

  const projectAnalytics = useMemo(
    () => buildProjectSymbolAnalytics(workingManuscript, symbolRegistry),
    [workingManuscript, symbolRegistry],
  );

  const unresolvedProjectSymbols = useMemo(
    () =>
      projectAnalytics.filter((entry) => entry.status === "awaiting_payoff"),
    [projectAnalytics],
  );
  const projectTrackingItems = unresolvedProjectSymbols.slice(0, 6);

  if (!selectedScene) {
    return (
      <div className="py-8 text-center text-gray-600">
        <Layers size={32} className="mx-auto mb-3 opacity-30" />
        <p className="text-[10px]">Select a scene from the Binder</p>
      </div>
    );
  }

  const patchScene = (patch) => {
    updateSceneMetadata(selectedScene.chapterIdx, selectedScene.sceneIdx, patch);
  };

  const commitSymbolBeats = (nextBeats) => {
    setSymbolBeatDrafts(nextBeats);
    patchScene({ symbolBeats: nextBeats });
  };

  const updateSymbolBeat = (symbolId, patch) => {
    const nextBeats = symbolBeatDrafts.map((entry) =>
      entry.id === symbolId ? { ...entry, ...patch } : entry,
    );
    commitSymbolBeats(nextBeats);
  };

  const removeSymbolBeat = (symbolId) => {
    commitSymbolBeats(symbolBeatDrafts.filter((entry) => entry.id !== symbolId));
  };

  const addSymbolBeat = () => {
    const label = String(newSymbolName || "").trim();
    if (!label) return;

    const dedupeKey = label.toLowerCase();
    if (
      symbolBeatDrafts.some(
        (entry) => entry.label.trim().toLowerCase() === dedupeKey,
      )
    ) {
      setNewSymbolName("");
      return;
    }

    const nextBeats = [
      ...symbolBeatDrafts,
      {
        id: `${label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "symbol"}_${Date.now()}`,
        symbolId: "",
        label,
        stage: "setup",
        note: "",
      },
    ];
    setNewSymbolName("");
    commitSymbolBeats(nextBeats);
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <h4 className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-gray-500">
            <span className="group relative inline-flex items-center">
              <Tag size={10} className="cursor-help" title={SYMBOLIC_BOMBS_TOOLTIP} />
              <span
                role="tooltip"
                className="pointer-events-none absolute left-0 top-full z-30 mt-2 w-64 rounded-lg border border-[#2f3542] bg-[#0f1219] px-2.5 py-2 text-[9px] font-medium normal-case tracking-normal text-gray-300 opacity-0 shadow-[0_12px_30px_rgba(0,0,0,0.35)] transition-opacity duration-150 group-hover:opacity-100"
              >
                {SYMBOLIC_BOMBS_TOOLTIP}
              </span>
            </span>
            Symbolic Bombs
          </h4>

          <div className="text-right font-mono text-[9px] uppercase tracking-[0.14em] text-gray-500">
            <div>{projectAnalytics.length} tracked</div>
            <div className="mt-1 text-amber-300/70">
              {unresolvedProjectSymbols.length} awaiting payoff
            </div>
          </div>
        </div>

        <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl border border-[#232833] bg-[#0a0d12] p-1">
          {SYMBOLIC_BOMBS_VIEW_MODES.map((mode) => {
            const isActive = activeViewMode === mode.key;
            return (
              <button
                key={mode.key}
                type="button"
                onClick={() => setActiveViewMode(mode.key)}
                className={`rounded-lg px-2.5 py-1.5 text-[9px] font-black uppercase tracking-[0.16em] transition-all ${
                  isActive
                    ? "border border-cyan-300/40 bg-cyan-500/18 text-cyan-100 shadow-[0_8px_24px_rgba(14,116,144,0.22)]"
                    : "border border-transparent text-gray-500 hover:border-[#343b49] hover:bg-white/[0.02] hover:text-gray-200"
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>

        {activeViewMode === "scene" ? (
          <div className="rounded-2xl border border-[#232631] bg-[linear-gradient(180deg,rgba(14,15,19,0.98),rgba(8,9,12,0.98))] p-3">
            <div className="flex items-center gap-2">
              <input
                value={newSymbolName}
                onChange={(e) => setNewSymbolName(e.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addSymbolBeat();
                  }
                }}
                placeholder="Add symbol or motif..."
                className="min-w-0 flex-1 rounded-xl border border-[#2b2f39] bg-[#0d0f14] px-3 py-2 text-[11px] text-white outline-none placeholder:text-gray-700 focus:border-[#4a5060]"
              />
              <button
                type="button"
                onClick={addSymbolBeat}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-[#454c5a] bg-[linear-gradient(135deg,rgba(70,51,180,0.92),rgba(120,52,171,0.92))] px-3 py-2 text-[10px] font-black uppercase tracking-[0.14em] text-white transition-all hover:border-[#596174] hover:brightness-110"
              >
                <Plus size={11} />
                <span className="hidden sm:inline">Add</span>
              </button>
            </div>

            <div className="mt-2 text-right font-mono text-[9px] uppercase tracking-[0.14em] text-gray-500">
              <span>{symbolBeatDrafts.length} scene tracked</span>
            </div>

            {symbolBeatDrafts.length === 0 ? (
              <div className="mt-3 rounded-xl border border-dashed border-[#2c3039] bg-black/20 px-3 py-4 text-center">
                <p className="text-[10px] font-black uppercase tracking-[0.16em] text-gray-500">
                  No symbolic beats yet
                </p>
                <p className="mt-1 text-[10px] text-gray-600">
                  track setup, trigger, payoff, or echo per scene
                </p>
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                {symbolBeatDrafts.map((entry) => {
                  const insight = sceneInsights.find(
                    (item) => item.beat.id === entry.id,
                  )?.summary;
                  const statusStyle =
                    STATUS_STYLES[insight?.status] || STATUS_STYLES.unseen;
                  const StatusIcon = statusStyle.Icon;
                  const trackedStages = getTrackedStages(insight?.stageCounts);
                  const recentOccurrences = Array.isArray(insight?.occurrences)
                    ? insight.occurrences.slice(-3).reverse()
                    : [];

                  return (
                    <div
                      key={entry.id}
                      className="rounded-[1.2rem] border border-[#2a2d36] bg-white/[0.02] p-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <input
                          value={entry.label}
                          onChange={(event) =>
                            updateSymbolBeat(entry.id, {
                              label: event.target.value,
                            })
                          }
                          className="min-w-0 flex-1 rounded-lg border border-[#303540] bg-[#0b0d11] px-3 py-1.5 text-[11px] font-bold text-white outline-none focus:border-[#4a5060]"
                        />
                        <button
                          type="button"
                          onClick={() => removeSymbolBeat(entry.id)}
                          className="rounded-lg border border-transparent p-1.5 text-gray-500 transition-all hover:border-rose-500/20 hover:bg-rose-500/10 hover:text-rose-200"
                          title="Remove symbol"
                        >
                          <X size={12} />
                        </button>
                      </div>

                      <div className="mt-3 grid grid-cols-4 gap-1">
                        {SCENE_SYMBOL_STAGE_DEFINITIONS.map((stage) => (
                          <button
                            key={`${entry.id}-${stage.key}`}
                            type="button"
                            onClick={() =>
                              updateSymbolBeat(entry.id, { stage: stage.key })
                            }
                            className={`rounded-lg px-1.5 py-1 text-[8px] font-black uppercase tracking-[0.1em] transition-all ${
                              entry.stage === stage.key
                                ? "text-white shadow-[0_10px_24px_rgba(0,0,0,0.18)]"
                                : "border border-[#2b2f39] bg-[#0e1015] text-gray-500 hover:border-[#404654] hover:text-white"
                            }`}
                            style={
                              entry.stage === stage.key
                                ? {
                                    background: `${stage.color}`,
                                  }
                                : undefined
                            }
                          >
                            {stage.shortLabel}
                          </button>
                        ))}
                      </div>

                      <div className="mt-3 rounded-xl border border-[#232833] bg-[#0b0d12] p-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <div
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[9px] font-black uppercase tracking-[0.14em] ${statusStyle.className}`}
                          >
                            <StatusIcon size={10} />
                            {statusStyle.label}
                          </div>
                          {trackedStages.map((stage) => {
                            const count = insight?.stageCounts?.[stage.key] || 0;
                            return (
                              <span
                                key={`${entry.id}-${stage.key}-count`}
                                className="rounded-full border px-2 py-1 text-[9px] font-black uppercase tracking-[0.14em]"
                                style={{
                                  borderColor: `${stage.color}33`,
                                  background: `${stage.color}14`,
                                  color: stage.color,
                                }}
                              >
                                {stage.shortLabel} {count}
                              </span>
                            );
                          })}
                        </div>

                        <div className="mt-2 grid gap-1 text-[9px] text-gray-500">
                          <p>
                            {insight?.occurrences?.length || 0} scene
                            {insight?.occurrences?.length === 1 ? "" : "s"} tracked
                            {insight?.latestOccurrence
                              ? ` • latest ${insight.latestOccurrence.locationLabel}`
                              : ""}
                          </p>
                          {insight?.status === "awaiting_payoff" && (
                            <p className="text-amber-300/80">
                              motif นี้มี scene ที่ปูไว้แล้ว แต่ยังไม่มี scene ไหนถูก mark เป็น payoff
                            </p>
                          )}
                        </div>

                        {recentOccurrences.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {recentOccurrences.map((occurrence) => {
                              const stageStyle =
                                STAGE_STYLE_BY_KEY[occurrence.stage] ||
                                STAGE_STYLE_BY_KEY.setup;
                              return (
                                <div
                                  key={`${entry.id}-${occurrence.chapterIdx}-${occurrence.sceneIdx}-${occurrence.stage}`}
                                  className="flex items-start justify-between gap-2 text-[9px]"
                                >
                                  <span className="min-w-0 truncate text-gray-500">
                                    {occurrence.locationLabel}
                                  </span>
                                  <span
                                    className="shrink-0 rounded-full px-2 py-0.5 font-black uppercase tracking-[0.14em]"
                                    style={{
                                      background: `${stageStyle.color}18`,
                                      color: stageStyle.color,
                                    }}
                                  >
                                    {stageStyle.shortLabel}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <textarea
                        value={entry.note || ""}
                        onChange={(event) =>
                          updateSymbolBeat(entry.id, {
                            note: event.target.value,
                          })
                        }
                        placeholder="What changes in this scene for this symbol?"
                        className="mt-3 min-h-[68px] w-full resize-none rounded-xl border border-[#2b2f39] bg-[#0d0f14] px-3 py-2 text-[10px] text-gray-200 outline-none placeholder:text-gray-700 focus:border-[#4a5060]"
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#232631] bg-[linear-gradient(180deg,rgba(14,15,19,0.98),rgba(8,9,12,0.98))] p-3">
            <p className="text-[10px] text-gray-600">
              motif ที่ยังค้าง payoff ใน manuscript
            </p>

            {unresolvedProjectSymbols.length === 0 ? (
              <div className="mt-3 border border-dashed border-[#20242d] px-3 py-4">
                <p className="text-[10px] font-black uppercase tracking-[0.16em] text-gray-300">
                  Clear
                </p>
                <p className="mt-1 text-[10px] text-gray-600">
                  motif ที่มี setup หรือ trigger ตอนนี้มี payoff แล้ว หรือยังไม่ถูกใช้
                </p>
              </div>
            ) : (
              <div className="mt-3 overflow-hidden rounded-[1.15rem] border border-[#1d2129] bg-[#0b0d12]/72">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-[#1a1d24] px-3 py-2 text-[8px] font-black uppercase tracking-[0.18em] text-gray-600">
                  <span>Motif</span>
                  <span>Trail</span>
                </div>

                {projectTrackingItems.map((entry, index) => (
                  <div
                    key={entry.symbolId}
                    className={`grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-3 py-2.5 transition-colors hover:bg-white/[0.02] ${
                      index === projectTrackingItems.length - 1
                        ? ""
                        : "border-b border-[#171a21]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-300/70" />
                        <p className="truncate text-[10px] font-bold text-gray-100">
                          {entry.label}
                        </p>
                      </div>
                      <p className="mt-1 truncate pl-3.5 text-[9px] text-gray-500">
                        latest {entry.latestOccurrence?.locationLabel || "unplaced"}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1.5">
                      <div className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.14em] text-gray-500">
                        {getTrackedStages(entry.stageCounts).map((stage) => {
                          const count = entry.stageCounts[stage.key] || 0;
                          return (
                            <span
                              key={`${entry.symbolId}-${stage.key}-summary`}
                              className="rounded-full border px-2 py-0.5"
                              style={{
                                borderColor:
                                  count > 0 ? `${stage.color}26` : "#232833",
                                background:
                                  count > 0 ? `${stage.color}12` : "transparent",
                                color: count > 0 ? stage.color : "#687180",
                              }}
                            >
                              {stage.shortLabel} {count}
                            </span>
                          );
                        })}
                      </div>
                      <p className="text-[8px] font-mono uppercase tracking-[0.18em] text-amber-300/58">
                        Awaiting payoff
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SceneSymbolicBombsTab;
