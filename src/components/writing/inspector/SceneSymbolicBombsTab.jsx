import React, { useEffect, useState } from "react";
import { Layers, Plus, Tag, X } from "lucide-react";
import {
  SCENE_SYMBOL_STAGE_DEFINITIONS,
  normalizeSceneSymbolBeats,
} from "../../../utils/sceneMetadata";

const SceneSymbolicBombsTab = ({
  selectedScene,
  getSelectedSceneObj,
  updateSceneMetadata,
}) => {
  if (!selectedScene) {
    return (
      <div className="text-center py-8 text-gray-600">
        <Layers size={32} className="mx-auto mb-3 opacity-30" />
        <p className="text-[10px]">Select a scene from the Binder</p>
      </div>
    );
  }

  const scene = getSelectedSceneObj();
  const sceneSymbolBeats = normalizeSceneSymbolBeats(
    scene?.symbolBeats,
    scene?.symbols,
  );
  const [symbolBeatDrafts, setSymbolBeatDrafts] = useState([]);
  const [newSymbolName, setNewSymbolName] = useState("");

  useEffect(() => {
    setSymbolBeatDrafts(sceneSymbolBeats);
  }, [scene?.id, JSON.stringify(sceneSymbolBeats)]);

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
        <h4 className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-2 flex items-center gap-2">
          <Tag size={10} />
          Symbolic Bombs
        </h4>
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
              className="flex-1 rounded-xl border border-[#2b2f39] bg-[#0d0f14] px-3 py-2 text-[11px] text-white outline-none placeholder:text-gray-700 focus:border-[#4a5060]"
            />
            <button
              type="button"
              onClick={addSymbolBeat}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#454c5a] bg-[linear-gradient(135deg,rgba(70,51,180,0.92),rgba(120,52,171,0.92))] px-3 py-2 text-[10px] font-black uppercase tracking-[0.14em] text-white hover:border-[#596174] hover:brightness-110 transition-all"
            >
              <Plus size={11} />
              Add
            </button>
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
              {symbolBeatDrafts.map((entry) => (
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

                  <div className="mt-3 grid grid-cols-4 gap-1.5">
                    {SCENE_SYMBOL_STAGE_DEFINITIONS.map((stage) => (
                      <button
                        key={`${entry.id}-${stage.key}`}
                        type="button"
                        onClick={() =>
                          updateSymbolBeat(entry.id, { stage: stage.key })
                        }
                        className={`rounded-lg px-2 py-1.5 text-[9px] font-black uppercase tracking-[0.12em] transition-all ${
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
              ))}
            </div>
          )}

          <div className="mt-3 flex items-center justify-between">
            <p className="text-[9px] text-gray-600">
              ใช้จัดเส้น setup / trigger / payoff / echo ของ motif แต่ละตัวแบบเป็น scene beat
            </p>
            <span className="text-[9px] font-mono text-gray-500">
              {symbolBeatDrafts.length} tracked
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SceneSymbolicBombsTab;
