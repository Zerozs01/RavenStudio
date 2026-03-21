import React from "react";
import { Layers } from "lucide-react";
import SceneInspectorHeader from "./SceneInspectorHeader";

const SceneInfoTab = ({
  selectedScene,
  getSelectedSceneObj,
  getManuscript,
  updateSceneMetadata,
  content,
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
  const chapter = getManuscript()[selectedScene.chapterIdx];

  const patchScene = (patch) => {
    updateSceneMetadata(selectedScene.chapterIdx, selectedScene.sceneIdx, patch);
  };

  return (
    <div className="space-y-4">
      <SceneInspectorHeader
        chapterTitle={chapter?.title}
        sceneTitle={scene?.title}
      />

      <div>
        <h4 className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-2">
          Synopsis
        </h4>
        <textarea
          value={scene?.synopsis || ""}
          onChange={(e) => {
            patchScene({ synopsis: e.target.value });
          }}
          placeholder="Write a brief summary of this scene..."
          className="w-full h-44 bg-[#111] border border-white/5 rounded-lg p-2.5 text-[11px] text-gray-300 outline-none resize-none placeholder:text-gray-700 focus:border-indigo-500/50 transition-colors"
        />
      </div>

      <div>
        <h4 className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-2">
          Scene Info
        </h4>
        <div className="space-y-2 text-[10px]">
          <div className="flex justify-between">
            <span className="text-gray-600">Status</span>
            <select
              value={scene?.status || "todo"}
              onChange={(e) => {
                patchScene({ status: e.target.value });
              }}
              className="bg-[#111] text-[9px] text-indigo-400 border border-white/10 rounded px-1 py-0.5 outline-none font-bold"
            >
              <option value="todo">TODO</option>
              <option value="in_progress">IN PROGRESS</option>
              <option value="first_draft">FIRST DRAFT</option>
              <option value="revised_draft">REVISED DRAFT</option>
              <option value="final_draft">FINAL DRAFT</option>
              <option value="done">DONE</option>
            </select>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-600">Label</span>
            <div className="flex gap-1">
              {[null, "red", "yellow", "green", "blue", "purple"].map((color) => (
                <button
                  type="button"
                  key={color || "none"}
                  onClick={() => {
                    patchScene({ label: color });
                  }}
                  className={`w-4 h-4 rounded-full transition-all ${
                    color === null
                      ? "bg-gray-600"
                      : color === "red"
                        ? "bg-red-500"
                        : color === "yellow"
                          ? "bg-yellow-500"
                          : color === "green"
                            ? "bg-green-500"
                            : color === "blue"
                              ? "bg-blue-500"
                              : "bg-purple-500"
                  } ${scene?.label === color ? "ring-2 ring-white ring-offset-1 ring-offset-[#0a0a0a]" : "hover:scale-110"}`}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-600">Word Count</span>
            <span className="text-white font-mono">{content.split(/\s+/).filter(Boolean).length}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-600">Target</span>
            <input
              type="number"
              value={scene?.targetWords || 1000}
              onChange={(e) => {
                patchScene({
                  targetWords: parseInt(e.target.value, 10) || 1000,
                });
              }}
              className="w-16 bg-[#111] text-[9px] text-white border border-white/10 rounded px-1 py-0.5 outline-none text-right font-mono"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default SceneInfoTab;
