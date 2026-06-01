import React from "react";
import { ChevronDown, ChevronRight, Layers, StickyNote, Maximize2, X } from "lucide-react";
import SceneInspectorHeader from "./SceneInspectorHeader";
import { normalizeSceneRating } from "../../../utils/sceneMetadata";
import { SCENE_LABEL_OPTIONS, getSceneLabelStyle } from "../../../utils/sceneLabelPalette";

const CHAPTER_RATING_COLORS = [
  "#f3f4f6",
  "#9ca3af",
  "#fbbf24",
  "#fb923c",
  "#22d3ee",
  "#3b82f6",
  "#4f46e5",
  "#8b5cf6",
  "#7c3aed",
  "#ec4899",
  "#be185d",
];

const getSceneRatingAccent = (rating) => {
  return CHAPTER_RATING_COLORS[
    Math.min(Math.max(Number(rating) || 0, 0), CHAPTER_RATING_COLORS.length - 1)
  ];
};

const buildRatingSegments = (rating, accentColor) =>
  Array.from({ length: 10 }, (_, index) => {
    const active = index < rating;
    return {
      value: index + 1,
      style: active
        ? {
            background: accentColor,
            boxShadow: `0 0 14px ${accentColor}20`,
          }
        : undefined,
      className: active ? "border-transparent" : "border-[#3a3d45] bg-[#23252c]",
    };
  });

const SceneInfoTab = ({
  selectedScene,
  getSelectedSceneObj,
  getManuscript,
  updateSceneMetadata,
  content,
  docNotes,
  setDocNotes,
}) => {
  const [notesOpen, setNotesOpen] = React.useState(true);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const manuscript = getManuscript();
  const scene = selectedScene ? getSelectedSceneObj() : null;
  const chapter = selectedScene ? manuscript?.[selectedScene.chapterIdx] : null;
  const sceneRating = normalizeSceneRating(scene?.rating);
  const sceneRatingAccent = getSceneRatingAccent(sceneRating);
  const ratingSegments = buildRatingSegments(
    sceneRating,
    sceneRatingAccent,
  );

  if (!selectedScene || !scene) {
    return (
      <div className="text-center py-8 text-gray-600">
        <Layers size={32} className="mx-auto mb-3 opacity-30" />
        <p className="text-[10px]">Select a scene from the Binder</p>
      </div>
    );
  }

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
              {SCENE_LABEL_OPTIONS.map((option) => (
                <button
                  type="button"
                  key={option.key}
                  onClick={() => {
                    patchScene({ label: option.value });
                  }}
                  className={`w-4 h-4 rounded-full transition-all ${
                    scene?.label === option.value ? "ring-2 ring-white ring-offset-1 ring-offset-[#0a0a0a]" : "hover:scale-110"
                  }`}
                  style={{ backgroundColor: getSceneLabelStyle(option.value).fill }}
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

          <div className="flex items-start justify-between gap-3 pt-1">
            <span className="pt-1 text-gray-600">Rating</span>
            <div className="w-[10.75rem]">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[8px] font-black uppercase tracking-[0.16em] text-gray-500">
                  Scene Score
                </span>
                <span className="text-[10px] font-black text-white">
                  {sceneRating}/10
                </span>
              </div>
              <div className="grid grid-cols-10 gap-1">
                {ratingSegments.map((segment) => (
                  <button
                    key={`rating-${segment.value}`}
                    type="button"
                    onClick={() => {
                      patchScene({ rating: segment.value });
                    }}
                    className={`h-4 rounded-[4px] border transition-all ${segment.className}`}
                    style={segment.style}
                    aria-label={`Set scene score ${segment.value}/10`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-[#1a1c23] pt-2">
        <button
          type="button"
          onClick={() => setNotesOpen((prev) => !prev)}
          className="flex w-full items-center justify-between py-2 text-left transition-colors"
        >
          <div className="flex items-center gap-2">
            <StickyNote size={12} className="text-gray-600" />
            <span className="text-[9px] font-black uppercase tracking-widest text-gray-500">
              Notes
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsModalOpen(true);
              }}
              className="p-1 rounded-md hover:bg-white/5 text-gray-600 hover:text-gray-300 transition-colors"
              title="Read full size"
            >
              <Maximize2 size={10} />
            </button>
            {notesOpen ? (
              <ChevronDown size={12} className="text-gray-600" />
            ) : (
              <ChevronRight size={12} className="text-gray-600" />
            )}
          </div>
        </button>

        {notesOpen && (
          <div
            className="overflow-hidden rounded-lg border bg-[#111]"
            style={{
              borderColor: `${sceneRatingAccent}26`,
              boxShadow: `0 0 0 1px ${sceneRatingAccent}08 inset`,
            }}
          >
            <textarea
              value={docNotes}
              onChange={(e) => setDocNotes(e.target.value)}
              placeholder="Add notes for this document..."
              className="min-h-[140px] w-full resize-none bg-transparent p-3 text-[10px] text-gray-300 outline-none placeholder:text-gray-700 minimal-scrollbar"
            />
          </div>
        )}

        {/* Full Size Notes Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-8 animate-in fade-in duration-200">
            <div 
              className="relative w-full max-w-4xl h-[80vh] bg-[#0c0d11] border border-white/10 rounded-2xl shadow-2xl flex flex-col animate-in zoom-in-95 duration-200"
              style={{ borderColor: `${sceneRatingAccent}33` }}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
                    <StickyNote size={18} />
                  </div>
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-widest text-white">Full Notes</h3>
                    <p className="text-[10px] text-gray-500">{scene?.title || 'Untitled Scene'}</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 rounded-full hover:bg-white/5 text-gray-500 hover:text-white transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="flex-1 p-6">
                <textarea
                  autoFocus
                  value={docNotes}
                  onChange={(e) => setDocNotes(e.target.value)}
                  placeholder="Start writing your detailed notes here..."
                  className="w-full h-full bg-transparent text-sm leading-relaxed text-gray-300 outline-none resize-none placeholder:text-gray-800 minimal-scrollbar"
                />
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-white/5 flex justify-end">
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white text-[10px] font-black uppercase tracking-widest transition-all"
                >
                  Close View
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SceneInfoTab;
