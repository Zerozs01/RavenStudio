import React from "react";
import { ChevronDown, ChevronRight, Layers, StickyNote, Maximize2, X, Eye, Edit3 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { normalizeSceneRating } from "../../../utils/sceneMetadata";
import { SCENE_LABEL_OPTIONS, getSceneLabelStyle } from "../../../utils/sceneLabelPalette";

const SYNOPSIS_MARKDOWN_COMPONENTS = {
  p: ({ children }) => (
    <p className="mb-2 last:mb-0 leading-relaxed text-gray-300 break-words whitespace-pre-line">
      {children}
    </p>
  ),
  strong: ({ children }) => (
    <strong className="font-bold text-white tracking-tight">{children}</strong>
  ),
  em: ({ children }) => <em className="italic text-gray-200">{children}</em>,
  h1: ({ children }) => (
    <h1 className="text-xs font-black text-white mt-2 mb-1 border-b border-white/10 pb-0.5 tracking-wide">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="text-[11px] font-black text-white mt-1.5 mb-1 tracking-wide">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="text-[10px] font-bold text-indigo-300 mt-1 mb-0.5">
      {children}
    </h3>
  ),
  ul: ({ children }) => (
    <ul className="list-disc pl-4 space-y-1 my-1.5 text-gray-300 marker:text-indigo-400">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal pl-4 space-y-1 my-1.5 text-gray-300 marker:text-indigo-400">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="leading-relaxed pl-0.5">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-indigo-500/60 pl-2.5 my-1.5 text-gray-400 italic bg-white/[0.02] py-0.5 rounded-r">
      {children}
    </blockquote>
  ),
  code: ({ children }) => (
    <code className="px-1 py-0.5 bg-white/10 rounded text-[10px] font-mono text-amber-300">
      {children}
    </code>
  ),
  hr: () => <hr className="my-2 border-white/10" />,
};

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
  const [isEditingSynopsis, setIsEditingSynopsis] = React.useState(false);
  const [isLabelMenuOpen, setIsLabelMenuOpen] = React.useState(false);
  const labelMenuRef = React.useRef(null);

  // Reset to preview mode and close menus when switching scenes
  React.useEffect(() => {
    setIsEditingSynopsis(false);
    setIsLabelMenuOpen(false);
  }, [selectedScene?.chapterIdx, selectedScene?.sceneIdx]);

  React.useEffect(() => {
    if (!isLabelMenuOpen) return;
    const handleClickOutside = (e) => {
      if (labelMenuRef.current && !labelMenuRef.current.contains(e.target)) {
        setIsLabelMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isLabelMenuOpen]);

  const manuscript = getManuscript();
  const scene = selectedScene ? getSelectedSceneObj() : null;
  const chapter = selectedScene ? manuscript?.[selectedScene.chapterIdx] : null;
  const sceneRating = normalizeSceneRating(scene?.rating);
  const sceneRatingAccent = getSceneRatingAccent(sceneRating);
  const activeLabelStyle = getSceneLabelStyle(scene?.label);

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
    <div className="min-h-full flex flex-col justify-between">
      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <h4 className="text-[9px] font-black text-gray-500 uppercase tracking-widest">
              Synopsis
            </h4>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setIsEditingSynopsis((prev) => !prev)}
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold transition-all ${
                isEditingSynopsis
                  ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                  : "hover:bg-white/5 text-gray-400 hover:text-gray-200"
              }`}
              title={isEditingSynopsis ? "View Markdown Preview (Esc)" : "Edit Synopsis (Markdown supported)"}
            >
              {isEditingSynopsis ? (
                <>
                  <Eye size={10} />
                  <span>Preview</span>
                </>
              ) : (
                <>
                  <Edit3 size={10} />
                  <span>Edit</span>
                </>
              )}
            </button>
          </div>
        </div>

        {isEditingSynopsis ? (
          <textarea
            autoFocus
            value={scene?.synopsis || ""}
            onChange={(e) => {
              patchScene({ synopsis: e.target.value });
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setIsEditingSynopsis(false);
              }
            }}
            placeholder="Write a brief summary of this scene... (Supports **bold**, *italic*, # header, - list)"
            className="w-full h-72 bg-[#111] border border-indigo-500/50 rounded-lg p-2.5 text-[11px] text-gray-300 outline-none resize-none placeholder:text-gray-700 transition-colors minimal-scrollbar font-sans"
          />
        ) : (
          <div
            onClick={() => setIsEditingSynopsis(true)}
            title="Click to edit synopsis"
            className="group relative w-full h-72 overflow-y-auto minimal-scrollbar bg-[#111] border border-white/5 hover:border-white/10 rounded-lg p-2.5 text-[11px] text-gray-300 cursor-text transition-colors select-text"
          >
            {scene?.synopsis?.trim() ? (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={SYNOPSIS_MARKDOWN_COMPONENTS}
              >
                {scene.synopsis}
              </ReactMarkdown>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-gray-600 gap-1.5 select-none">
                <Edit3 size={14} className="opacity-40 group-hover:text-indigo-400 group-hover:opacity-100 transition-all" />
                <span className="italic text-[10px] group-hover:text-gray-400 transition-colors">
                  Click to write synopsis (Markdown supported)...
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="border-t border-[#1a1c23] pt-2">
        <div
          onClick={() => setNotesOpen((prev) => !prev)}
          className="flex w-full items-center justify-between py-2 text-left transition-colors cursor-pointer select-none"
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
        </div>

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

      {/* Footer: Scene Status & Label */}
      <div className="mt-auto pt-3 border-t border-[#1a1c23] sticky bottom-0 bg-[#0a0a0a]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">
            Status
          </span>
          <div className="flex items-center gap-2">
            {/* Label Color Toggle Menu */}
            <div className="relative" ref={labelMenuRef}>
              <button
                type="button"
                onClick={() => setIsLabelMenuOpen((prev) => !prev)}
                className="w-4 h-4 rounded-full transition-all ring-1 ring-white/30 hover:ring-white hover:scale-110 flex-shrink-0"
                style={{ backgroundColor: activeLabelStyle.fill }}
                title={`Label: ${scene?.label || "None"}`}
              />
              {isLabelMenuOpen && (
                <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 p-1.5 bg-[#141416] border border-white/10 rounded-full shadow-2xl flex flex-col items-center gap-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                  {SCENE_LABEL_OPTIONS.map((option) => (
                    <button
                      type="button"
                      key={option.key}
                      onClick={() => {
                        patchScene({ label: option.value });
                        setIsLabelMenuOpen(false);
                      }}
                      className={`w-4 h-4 rounded-full transition-all ${
                        (scene?.label ?? null) === option.value
                          ? "ring-2 ring-white ring-offset-1 ring-offset-[#141416] scale-110"
                          : "opacity-60 hover:opacity-100 hover:scale-110"
                      }`}
                      style={{ backgroundColor: option.fill }}
                      title={option.label || option.key}
                    />
                  ))}
                </div>
              )}
            </div>

            <select
              value={scene?.status || "todo"}
              onChange={(e) => {
                patchScene({ status: e.target.value });
              }}
              className="bg-[#111] text-[9px] text-indigo-400 border border-white/10 rounded px-2 py-1 outline-none font-bold cursor-pointer hover:border-white/20 transition-colors"
            >
              <option value="todo">TODO</option>
              <option value="in_progress">IN PROGRESS</option>
              <option value="first_draft">FIRST DRAFT</option>
              <option value="revised_draft">REVISED DRAFT</option>
              <option value="final_draft">FINAL DRAFT</option>
              <option value="done">DONE</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SceneInfoTab;
