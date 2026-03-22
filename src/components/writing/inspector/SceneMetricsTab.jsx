import React from "react";
import { Activity, Layers } from "lucide-react";
import {
  SCENE_METRIC_DEFINITIONS,
  normalizeSceneMetrics,
} from "../../../utils/sceneMetadata";

const METRIC_FIELD_STYLES = {
  tension: {
    help: "แรงกดรวมของฉากนี้",
    valueClass: "text-amber-300",
    activeClass: "bg-amber-500 text-black shadow-[0_0_18px_rgba(245,158,11,0.22)]",
    idleClass: "text-amber-100/85 hover:bg-amber-500/10 hover:text-amber-200",
  },
  infoPressure: {
    help: "ข้อมูลสำคัญถูกกดหรือเปิดเผยแค่ไหน",
    valueClass: "text-cyan-300",
    activeClass: "bg-cyan-400 text-[#032531] shadow-[0_0_18px_rgba(34,211,238,0.22)]",
    idleClass: "text-cyan-100/85 hover:bg-cyan-500/10 hover:text-cyan-200",
  },
  timePressure: {
    help: "เวลาบีบฉากนี้มากแค่ไหน",
    valueClass: "text-blue-300",
    activeClass: "bg-blue-500 text-white shadow-[0_0_18px_rgba(59,130,246,0.22)]",
    idleClass: "text-blue-100/85 hover:bg-blue-500/10 hover:text-blue-200",
  },
  physicalPressure: {
    help: "ความเสี่ยงทางกายภาพหรือการเคลื่อนไหว",
    valueClass: "text-violet-300",
    activeClass: "bg-violet-500 text-white shadow-[0_0_18px_rgba(139,92,246,0.22)]",
    idleClass: "text-violet-100/85 hover:bg-violet-500/10 hover:text-violet-200",
  },
  emotionBeat: {
    help: "แรงกระแทกทางอารมณ์ของฉาก",
    valueClass: "text-fuchsia-300",
    activeClass: "bg-fuchsia-700 text-white shadow-[0_0_18px_rgba(162,28,175,0.26)]",
    idleClass: "text-fuchsia-100/85 hover:bg-fuchsia-700/15 hover:text-fuchsia-200",
  },
};

const METRIC_FIELDS = SCENE_METRIC_DEFINITIONS.map((definition) => ({
  ...definition,
  ...METRIC_FIELD_STYLES[definition.key],
}));

const SceneMetricsTab = ({
  selectedScene,
  getSelectedSceneObj,
  getManuscript,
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
  const sceneMetrics = normalizeSceneMetrics(scene?.metrics);

  const patchScene = (patch) => {
    updateSceneMetadata(selectedScene.chapterIdx, selectedScene.sceneIdx, patch);
  };

  const updateMetric = (key, value) => {
    patchScene({
      metrics: {
        ...sceneMetrics,
        [key]: value,
      },
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-2 flex items-center gap-2">
          <Activity size={10} />
          Scene Metrics
        </h4>
        <div className="space-y-3">
          {METRIC_FIELDS.map((field) => (
            <div
              key={field.key}
              className="rounded-xl border border-white/5 bg-[#0f0f0f] p-2.5"
            >
              <div className="flex items-center justify-between mb-2">
                <div>
                  <p className="text-[10px] font-bold text-white">{field.label}</p>
                  <p className="text-[9px] text-gray-600">{field.help}</p>
                </div>
                <span className={`text-[10px] font-mono ${field.valueClass}`}>
                  {sceneMetrics[field.key]}/5
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1">
                {[0, 1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={`${field.key}-${value}`}
                    type="button"
                    onClick={() => updateMetric(field.key, value)}
                    className={`rounded-md px-0 py-1 text-[10px] font-black transition-colors ${
                      sceneMetrics[field.key] === value
                        ? field.activeClass
                        : `bg-[#111] ${field.idleClass}`
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SceneMetricsTab;
