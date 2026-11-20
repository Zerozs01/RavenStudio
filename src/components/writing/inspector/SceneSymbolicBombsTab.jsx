import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Layers,
  Plus,
  Tag,
  X,
  Flame,
  Sparkles,
  Target,
  Radio,
  Trash2,
  Compass,
  ArrowRight,
  Info,
  Zap,
} from "lucide-react";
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
    badgeBg: "bg-amber-500/10 border-amber-500/30 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.15)]",
    dotColor: "bg-amber-400 animate-pulse",
    Icon: Flame,
    desc: "มี Setup/Trigger ปูไว้แล้ว แต่ยังไม่มี Payoff",
  },
  resolved: {
    label: "Resolved",
    badgeBg: "bg-emerald-500/10 border-emerald-500/30 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.15)]",
    dotColor: "bg-emerald-400",
    Icon: CheckCircle2,
    desc: "ได้รับการเฉลย (Payoff) เรียบร้อยแล้ว",
  },
  echo_only: {
    label: "Echo Only",
    badgeBg: "bg-fuchsia-500/10 border-fuchsia-500/30 text-fuchsia-300 shadow-[0_0_12px_rgba(217,70,239,0.15)]",
    dotColor: "bg-fuchsia-400",
    Icon: Radio,
    desc: "เป็นฉากสะท้อนผลกระทบย้อนหลัง",
  },
  unseen: {
    label: "Unseen",
    badgeBg: "bg-[#1e2330] border-gray-700/50 text-gray-400",
    dotColor: "bg-gray-500",
    Icon: Layers,
    desc: "ยังไม่มีข้อมูลบันทึก",
  },
};

const STAGE_THEMES = {
  setup: {
    label: "Setup",
    desc: "ปูสัญลักษณ์ไว้ในเรื่อง",
    activeClass: "bg-amber-500/20 text-amber-200 border-amber-500/50 shadow-[0_0_12px_rgba(245,158,11,0.2)]",
    hoverClass: "hover:border-amber-500/40 hover:text-amber-300",
    badgeColor: "bg-amber-500/15 border-amber-500/30 text-amber-300",
    color: "#f59e0b",
  },
  trigger: {
    label: "Trigger",
    desc: "สะกิด / จุดชนวนความหมาย",
    activeClass: "bg-sky-500/20 text-sky-200 border-sky-500/50 shadow-[0_0_12px_rgba(14,165,233,0.2)]",
    hoverClass: "hover:border-sky-500/40 hover:text-sky-300",
    badgeColor: "bg-sky-500/15 border-sky-500/30 text-sky-300",
    color: "#3b82f6",
  },
  payoff: {
    label: "Payoff",
    desc: "เฉลยปม / ระเบิดผลลัพธ์",
    activeClass: "bg-violet-500/20 text-violet-200 border-violet-500/50 shadow-[0_0_12px_rgba(139,92,246,0.25)]",
    hoverClass: "hover:border-violet-500/40 hover:text-violet-300",
    badgeColor: "bg-violet-500/15 border-violet-500/30 text-violet-300",
    color: "#8b5cf6",
  },
  echo: {
    label: "Echo",
    desc: "สะท้อนความหมายย้อนหลัง",
    activeClass: "bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-500/50 shadow-[0_0_12px_rgba(217,70,239,0.2)]",
    hoverClass: "hover:border-fuchsia-500/40 hover:text-fuchsia-300",
    badgeColor: "bg-fuchsia-500/15 border-fuchsia-500/30 text-fuchsia-300",
    color: "#a21caf",
  },
};

const SYMBOLIC_BOMBS_TOOLTIP =
  " Symbolic Bombs: ใช้ติดตามพัฒนาการของ Motif/สัญลักษณ์ ตั้งแต่ขั้น Setup (ปูเรื่อง), Trigger (จุดชนวน), Payoff (เฉลยปม) จนถึง Echo (สะท้อนย้อนหลัง)";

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
  const [showTooltip, setShowTooltip] = useState(false);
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

  if (!selectedScene) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#2a2e3d] bg-gradient-to-b from-[#181c28] to-[#0f121a] text-gray-500 shadow-inner">
          <Flame size={22} className="opacity-40" />
        </div>
        <p className="mt-3 text-xs font-semibold text-gray-400">กรุณาเลือกฉากจาก Binder</p>
        <p className="mt-1 text-[10px] text-gray-600">เพื่อจัดการและติดตาม Symbolic Bombs ในฉากนี้</p>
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

  const addSymbolBeat = (nameToAdd) => {
    const label = String(nameToAdd || newSymbolName || "").trim();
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
    <div className="space-y-3 font-sans">
      {/* Top Title & Header Status */}
      <div className="rounded-2xl border border-[#232836] bg-gradient-to-b from-[#151822] via-[#0d0f16] to-[#0a0b10] p-3 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.15)]">
              <Flame size={14} className="animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-gray-200">
                  Symbolic Bombs
                </h4>
                <div className="relative">
                  <button
                    type="button"
                    onMouseEnter={() => setShowTooltip(true)}
                    onMouseLeave={() => setShowTooltip(false)}
                    onClick={() => setShowTooltip(!showTooltip)}
                    className="text-gray-500 hover:text-amber-400 transition-colors"
                  >
                    <Info size={11} />
                  </button>
                  {showTooltip && (
                    <div className="absolute left-0 top-full z-50 mt-2 w-60 rounded-xl border border-[#2e3547] bg-[#0d1017] p-2.5 text-[10px] text-gray-300 shadow-2xl backdrop-blur-md">
                      {SYMBOLIC_BOMBS_TOOLTIP}
                    </div>
                  )}
                </div>
              </div>
              <p className="text-[9px] text-gray-500">Motif & Theme Beat Tracker</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {unresolvedProjectSymbols.length > 0 && (
              <span className="flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[9px] font-medium text-amber-300 shadow-sm" title="Motif ที่รอการเฉลยในนิยาย">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-ping" />
                {unresolvedProjectSymbols.length} Pending
              </span>
            )}
            <span className="rounded-full border border-[#262c3d] bg-[#121622] px-2 py-0.5 text-[9px] font-mono text-gray-400">
              {projectAnalytics.length} Total
            </span>
          </div>
        </div>

        {/* View Mode Segmented Control Switcher */}
        <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl border border-[#1e2330] bg-[#080a0e] p-1">
          <button
            type="button"
            onClick={() => setActiveViewMode("scene")}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[10px] font-semibold transition-all duration-150 ${
              activeViewMode === "scene"
                ? "border border-amber-500/40 bg-gradient-to-r from-amber-500/20 to-orange-500/15 text-amber-200 shadow-sm"
                : "border border-transparent text-gray-400 hover:text-gray-200 hover:bg-white/[0.03]"
            }`}
          >
            <Sparkles size={12} className={activeViewMode === "scene" ? "text-amber-400" : ""} />
            <span>Scene Beats ({symbolBeatDrafts.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveViewMode("project")}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[10px] font-semibold transition-all duration-150 ${
              activeViewMode === "project"
                ? "border border-indigo-500/40 bg-gradient-to-r from-indigo-500/20 to-violet-500/15 text-indigo-200 shadow-sm"
                : "border border-transparent text-gray-400 hover:text-gray-200 hover:bg-white/[0.03]"
            }`}
          >
            <Compass size={12} className={activeViewMode === "project" ? "text-indigo-400" : ""} />
            <span>Project Tracker</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {activeViewMode === "scene" ? (
        <div className="space-y-3">
          {/* Add Symbol Input Bar */}
          <div className="rounded-xl border border-[#222736] bg-[#0c0e15] p-2 shadow-inner">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Tag size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  value={newSymbolName}
                  onChange={(e) => setNewSymbolName(e.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addSymbolBeat();
                    }
                  }}
                  placeholder="เพิ่ม Symbol หรือ Motif ในฉาก..."
                  className="w-full rounded-lg border border-[#272c3b] bg-[#121520] pl-8 pr-3 py-1.5 text-[11px] text-white outline-none placeholder:text-gray-600 focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/30 transition-all"
                />
              </div>
              <button
                type="button"
                onClick={() => addSymbolBeat()}
                disabled={!newSymbolName.trim()}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-gradient-to-r from-amber-500 to-amber-600 px-3 py-1.5 text-[10px] font-bold text-gray-950 shadow-md transition-all hover:brightness-110 active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
              >
                <Plus size={12} strokeWidth={2.5} />
                <span>Add</span>
              </button>
            </div>
          </div>

          {/* Cards List or Empty State */}
          {symbolBeatDrafts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#232836] bg-[#0c0e14]/50 py-8 px-4 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-amber-500/20 bg-amber-500/10 text-amber-400/80 mb-2">
                <Target size={18} />
              </div>
              <p className="text-xs font-bold text-gray-300">ยังไม่มี Symbolic Beats ในฉากนี้</p>
              <p className="mt-1 text-[10px] text-gray-500 max-w-[220px]">
                บันทึกสัญลักษณ์สำคัญ (เช่น นาฬิกาโบราณ, รอยแผลเป็น, เสียงฝน) เพื่อวางปมและตามผลในภายหลัง
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {symbolBeatDrafts.map((entry) => {
                const insight = sceneInsights.find(
                  (item) => item.beat.id === entry.id,
                )?.summary;
                const statusStyle =
                  STATUS_STYLES[insight?.status] || STATUS_STYLES.unseen;
                const StatusIcon = statusStyle.Icon;
                const recentOccurrences = Array.isArray(insight?.occurrences)
                  ? insight.occurrences.slice(-3).reverse()
                  : [];

                return (
                  <div
                    key={entry.id}
                    className="group rounded-2xl border border-[#232836] bg-gradient-to-b from-[#131620] to-[#0d0f16] p-3 shadow-md transition-all hover:border-[#32394d]"
                  >
                    {/* Card Header: Title & Delete */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-1 items-center gap-2">
                        <Tag size={13} className="shrink-0 text-amber-400/80" />
                        <input
                          value={entry.label}
                          onChange={(event) =>
                            updateSymbolBeat(entry.id, {
                              label: event.target.value,
                            })
                          }
                          placeholder="ชื่อ Motif / สัญลักษณ์..."
                          className="w-full bg-transparent text-[12px] font-bold text-white outline-none focus:border-b focus:border-amber-400/60 pb-0.5"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeSymbolBeat(entry.id)}
                        className="rounded-lg p-1 text-gray-500 opacity-60 transition-all hover:bg-rose-500/10 hover:text-rose-400 hover:opacity-100"
                        title="ลบสัญลักษณ์นี้"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    {/* Stage Selector Pills */}
                    <div className="mt-2.5 grid grid-cols-4 gap-1 rounded-xl border border-[#1b1f2b] bg-[#090b10] p-1">
                      {SCENE_SYMBOL_STAGE_DEFINITIONS.map((stage) => {
                        const stageTheme = STAGE_THEMES[stage.key] || STAGE_THEMES.setup;
                        const isSelected = entry.stage === stage.key;

                        return (
                          <button
                            key={`${entry.id}-${stage.key}`}
                            type="button"
                            onClick={() =>
                              updateSymbolBeat(entry.id, { stage: stage.key })
                            }
                            title={stageTheme.desc}
                            className={`flex flex-col items-center justify-center rounded-lg py-1 px-1 transition-all ${
                              isSelected
                                ? stageTheme.activeClass
                                : `border border-transparent text-gray-400 ${stageTheme.hoverClass}`
                            }`}
                          >
                            <span className="text-[9px] font-bold tracking-tight">
                              {stage.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Motif Status & Narrative Insights */}
                    <div className="mt-2.5 rounded-xl border border-[#1d2230] bg-[#090b11] p-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[#181c28] pb-2">
                        <div className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[9px] font-semibold ${statusStyle.badgeBg}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dotColor}`} />
                          <StatusIcon size={10} />
                          <span>{statusStyle.label}</span>
                        </div>

                        <div className="flex items-center gap-1 font-mono text-[9px] text-gray-400">
                          <span className="text-amber-400/90">{insight?.stageCounts?.setup || 0}S</span>
                          <span className="text-gray-600">•</span>
                          <span className="text-sky-400/90">{insight?.stageCounts?.trigger || 0}T</span>
                          <span className="text-gray-600">•</span>
                          <span className="text-violet-400/90">{insight?.stageCounts?.payoff || 0}P</span>
                          <span className="text-gray-600">•</span>
                          <span className="text-fuchsia-400/90">{insight?.stageCounts?.echo || 0}E</span>
                        </div>
                      </div>

                      {/* Scene Occurrences Trail */}
                      {recentOccurrences.length > 0 ? (
                        <div className="mt-2 space-y-1">
                          <p className="text-[8px] uppercase tracking-wider font-bold text-gray-500">
                            Narrative Trail ({insight?.occurrences?.length || 0} scenes)
                          </p>
                          {recentOccurrences.map((occ) => {
                            const occTheme = STAGE_THEMES[occ.stage] || STAGE_THEMES.setup;
                            return (
                              <div
                                key={`${entry.id}-${occ.chapterIdx}-${occ.sceneIdx}-${occ.stage}`}
                                className="flex items-center justify-between text-[9px] text-gray-400 bg-white/[0.02] px-2 py-0.5 rounded border border-white/[0.02]"
                              >
                                <span className="truncate max-w-[170px] text-gray-300">
                                  {occ.locationLabel}
                                </span>
                                <span className={`px-1.5 py-0.2 rounded text-[8px] font-bold uppercase ${occTheme.badgeColor}`}>
                                  {occ.stage}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="mt-2 text-[9px] text-gray-500 italic">
                          ยังไม่พบการใช้งาน Motif นี้ในฉากอื่น
                        </p>
                      )}
                    </div>

                    {/* Beat Note Textarea */}
                    <div className="mt-2">
                      <textarea
                        value={entry.note || ""}
                        onChange={(event) =>
                          updateSymbolBeat(entry.id, {
                            note: event.target.value,
                          })
                        }
                        placeholder="บันทึกรายละเอียดของสัญลักษณ์นี้ในฉากนี้..."
                        rows={2}
                        className="w-full resize-none rounded-xl border border-[#1f2433] bg-[#08090e] px-2.5 py-1.5 text-[10px] text-gray-200 outline-none placeholder:text-gray-600 focus:border-amber-500/40 focus:ring-1 focus:ring-amber-500/20 transition-all"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Project Tracker View Mode */
        <div className="rounded-2xl border border-[#222736] bg-gradient-to-b from-[#131620] to-[#0a0c12] p-3 shadow-md">
          <div className="flex items-center justify-between mb-3 border-b border-[#1c212f] pb-2">
            <div>
              <h5 className="text-[11px] font-bold text-gray-200 flex items-center gap-1.5">
                <Compass size={13} className="text-indigo-400" />
                <span>Manuscript Motif Pipeline</span>
              </h5>
              <p className="text-[9px] text-gray-500">ติดตาม Motif ทั้งหมดที่ถูกปูไว้ในนิยาย</p>
            </div>
            <span className="text-[9px] font-bold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full">
              {unresolvedProjectSymbols.length} Unresolved
            </span>
          </div>

          {projectAnalytics.length === 0 ? (
            <div className="py-8 text-center text-gray-500">
              <Zap size={20} className="mx-auto mb-1 opacity-30 text-indigo-400" />
              <p className="text-xs font-semibold">ยังไม่มี Symbolic Beats ทั้งโปรเจกต์</p>
              <p className="text-[10px] text-gray-600 mt-0.5">สลับกลับไปที่ Scene Beats เพื่อเริ่มสร้าง</p>
            </div>
          ) : (
            <div className="space-y-2">
              {projectAnalytics.map((item) => {
                const statusStyle = STATUS_STYLES[item.status] || STATUS_STYLES.unseen;
                const StatusIcon = statusStyle.Icon;

                return (
                  <div
                    key={item.symbolId}
                    className="rounded-xl border border-[#1e2330] bg-[#0c0e15] p-2.5 transition-all hover:border-[#2d3448]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Tag size={12} className="text-amber-400/80 shrink-0" />
                        <span className="text-[11px] font-bold text-white truncate">
                          {item.label}
                        </span>
                      </div>
                      <div className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[8px] font-semibold ${statusStyle.badgeBg}`}>
                        <StatusIcon size={9} />
                        <span>{statusStyle.label}</span>
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[9px] text-gray-400 border-t border-[#171a25] pt-1.5">
                      <span className="truncate text-gray-500">
                        {item.latestOccurrence
                          ? `ล่าสุด: ${item.latestOccurrence.locationLabel}`
                          : "ยังไม่จัดวางในฉาก"}
                      </span>

                      <div className="flex items-center gap-1 font-mono text-[8px]">
                        <span className="text-amber-400">{item.stageCounts.setup} Set</span>
                        <span>/</span>
                        <span className="text-sky-400">{item.stageCounts.trigger} Trig</span>
                        <span>/</span>
                        <span className="text-violet-400">{item.stageCounts.payoff} Pay</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SceneSymbolicBombsTab;

