import React, { useEffect, useState } from "react";
import { CheckCircle2, ChevronDown, Edit3, FileText, Plus, Trash2 } from "lucide-react";

const ICON_OPTIONS = [
  "📁",
  "📂",
  "🗂️",
  "📄",
  "📝",
  "✏️",
  "📕",
  "📚",
  "📖",
  "🎯",
  "💡",
  "⭐",
  "🔥",
  "💎",
  "🎨",
  "🎭",
  "🎬",
  "📷",
  "🎵",
  "🎮",
  "💼",
  "📊",
  "🧪",
  "🔬",
];

const GLOW_COLORS = [
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#ef4444",
  "#f59e0b",
  "#10b981",
  "#3b82f6",
  null,
];

const TAG_COLORS = [
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#ef4444",
  "#f59e0b",
  "#10b981",
  "#3b82f6",
  "#06b6d4",
  "#84cc16",
  "#f97316",
];

const LABEL_OPTIONS = ["red", "yellow", "green", "blue", "purple", null];

const STATUS_OPTIONS = [
  { id: "todo", label: "TODO", color: "text-gray-500 bg-gray-900/50" },
  {
    id: "in_progress",
    label: "IN PROGRESS",
    color: "text-purple-400 bg-purple-900/30",
  },
  {
    id: "first_draft",
    label: "1ST DRAFT",
    color: "text-yellow-400 bg-yellow-900/30",
  },
  { id: "revised_draft", label: "REVISED", color: "text-blue-400 bg-blue-900/30" },
  { id: "final_draft", label: "FINAL", color: "text-emerald-400 bg-emerald-900/30" },
  { id: "done", label: "DONE", color: "text-green-400 bg-green-900/30" },
];

const AppContextMenu = ({
  contextMenu,
  hideContextMenu,
  setModals,
  updateDocumentById,
  dbTags,
  saveToVault,
  updateContextMenuTarget,
  currentPath,
  setCurrentPath,
}) => {
  const [iconSubmenuOpen, setIconSubmenuOpen] = useState(false);

  useEffect(() => {
    if (!contextMenu.visible) {
      setIconSubmenuOpen(false);
    }
  }, [contextMenu.visible]);

  if (!contextMenu.visible) return null;

  const menuLeft = Math.min(contextMenu.x, window.innerWidth - 280);
  const menuTop = Math.min(contextMenu.y, window.innerHeight - 520);

  return (
    <>
      <div
        className="fixed z-[200] animate-in zoom-in-95 duration-150"
        style={{ left: menuLeft, top: menuTop }}
        onClick={() => hideContextMenu()}
      >
        <div
          className="bg-[#111] border border-white/10 rounded-2xl shadow-2xl overflow-hidden min-w-[240px] max-h-[500px] overflow-y-auto custom-scrollbar"
          onClick={(e) => e.stopPropagation()}
        >
          {contextMenu.target?._type === "empty_area" ? (
            <div className="p-2">
              <button
                onClick={() => {
                  setModals({ active: "newFolder", data: null });
                  hideContextMenu();
                }}
                className="w-full px-4 py-2.5 text-left text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2 rounded-lg"
              >
                <Plus size={12} /> New Folder
              </button>
              <button
                onClick={() => {
                  setModals({ active: "newDocument", data: null });
                  hideContextMenu();
                }}
                className="w-full px-4 py-2.5 text-left text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2 rounded-lg"
              >
                <Plus size={12} /> New Document
              </button>
            </div>
          ) : (
            <>
              <div className="p-3 border-b border-white/5 flex items-center gap-2">
                <span className="text-lg">
                  {contextMenu.target?.icon || (contextMenu.target?._type === "tag" ? "#" : "📁")}
                </span>
                <span className="text-xs font-black text-white truncate">
                  {contextMenu.target?.title}
                </span>
              </div>

              {!contextMenu.target?._type && (
                <div className="border-b border-white/5">
                  <div
                    className="px-4 py-2.5 flex items-center justify-between text-xs text-gray-400 hover:text-white hover:bg-white/5 cursor-pointer transition-colors"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIconSubmenuOpen(!iconSubmenuOpen);
                    }}
                  >
                    <span className="flex items-center gap-2">
                      <span className="text-sm">{contextMenu.target?.icon || "📁"}</span>
                      Appearance
                    </span>
                    <ChevronDown
                      size={12}
                      className={`transition-transform duration-200 ${
                        iconSubmenuOpen ? "rotate-180" : ""
                      }`}
                    />
                  </div>

                  {iconSubmenuOpen && (
                    <div className="px-3 pb-3 animate-in slide-in-from-top-2 duration-150">
                      <label className="text-[8px] text-gray-500 uppercase font-bold mb-2 block tracking-wider px-1">
                        Select Icon
                      </label>
                      <div className="grid grid-cols-6 gap-1 mb-3 bg-black/30 p-2 rounded-lg">
                        {ICON_OPTIONS.map((emoji) => (
                          <button
                            key={emoji}
                            onClick={async () => {
                              if (contextMenu.target?.id) {
                                await updateDocumentById(contextMenu.target.id, {
                                  icon: emoji,
                                  updatedAt: new Date().toISOString(),
                                });
                              }
                              hideContextMenu();
                            }}
                            className="text-xl p-1.5 hover:bg-white/10 rounded-lg transition-all hover:scale-110"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>

                      <div className="pt-2 border-t border-white/10">
                        <label className="text-[8px] text-gray-500 uppercase font-bold mb-2 block tracking-wider px-1">
                          Glow Color
                        </label>
                        <div className="flex gap-1.5 flex-wrap bg-black/30 p-2 rounded-lg">
                          {GLOW_COLORS.map((color, i) => (
                            <button
                              key={i}
                              onClick={async () => {
                                if (contextMenu.target?.id) {
                                  await updateDocumentById(contextMenu.target.id, {
                                    folderColor: color,
                                    updatedAt: new Date().toISOString(),
                                  });
                                }
                                hideContextMenu();
                              }}
                              className={`w-6 h-6 rounded-full border-2 hover:scale-110 transition-transform ${
                                !color
                                  ? "bg-gradient-to-br from-gray-600 to-gray-800 border-gray-600"
                                  : contextMenu.target?.folderColor === color
                                    ? "border-white ring-1 ring-white/50"
                                    : "border-white/20"
                              }`}
                              style={color ? { backgroundColor: color } : {}}
                              title={color || "None"}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {contextMenu.target?._type === "tag" && (
                <div className="p-2">
                  <label className="text-[8px] text-gray-600 uppercase font-bold px-2">Tag Color</label>
                  <div className="flex flex-wrap gap-1 p-2">
                    {TAG_COLORS.map((color, i) => (
                      <button
                        key={i}
                        onClick={async () => {
                          const newTags = [...dbTags];
                          const idx = newTags.findIndex((t) => t.id === contextMenu.target?.id);
                          if (idx !== -1) {
                            newTags[idx] = {
                              ...newTags[idx],
                              color,
                              updatedAt: new Date().toISOString(),
                            };
                            await saveToVault("tags", newTags[idx]);
                          }
                          hideContextMenu();
                        }}
                        className={`w-5 h-5 rounded-full border-2 hover:scale-125 transition-transform ${
                          contextMenu.target?.color === color
                            ? "ring-2 ring-white ring-offset-2 ring-offset-black"
                            : "border-white/20"
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {!contextMenu.target?._type && (
                <div className="p-2 border-t border-white/5">
                  <label className="text-[8px] text-gray-600 uppercase font-bold px-2">
                    Project Label
                  </label>
                  <div className="flex gap-1 p-2">
                    {LABEL_OPTIONS.map((label, i) => (
                      <button
                        key={i}
                        onClick={async () => {
                          if (contextMenu.target?.id) {
                            await updateDocumentById(contextMenu.target.id, {
                              label: label || "gray",
                              updatedAt: new Date().toISOString(),
                            });
                          }
                          hideContextMenu();
                        }}
                        className={`w-5 h-5 rounded-full border border-white/20 hover:scale-125 transition-transform ${
                          !label
                            ? "bg-gray-700"
                            : label === "red"
                              ? "bg-red-500"
                              : label === "yellow"
                                ? "bg-yellow-500"
                                : label === "green"
                                  ? "bg-green-500"
                                  : label === "blue"
                                    ? "bg-blue-500"
                                    : "bg-purple-500"
                        }`}
                        title={label || "None"}
                      />
                    ))}
                  </div>
                </div>
              )}

              {!contextMenu.target?._type && (
                <div className="p-2 border-t border-white/5">
                  <label className="text-[8px] text-gray-600 uppercase font-bold px-2 mb-1 block">
                    Project Status
                  </label>
                  <div className="grid grid-cols-2 gap-1 px-1">
                    {STATUS_OPTIONS.map((status) => (
                      <button
                        key={status.id}
                        onClick={async () => {
                          if (contextMenu.target?.id) {
                            await updateDocumentById(contextMenu.target.id, {
                              status: status.id,
                              updatedAt: new Date().toISOString(),
                            });
                          }
                          hideContextMenu();
                        }}
                        className={`text-[9px] font-bold px-2 py-1.5 rounded text-center transition-all hover:brightness-125 border border-white/5 ${
                          status.color
                        } ${contextMenu.target?.status === status.id ? "ring-1 ring-white/50" : ""}`}
                      >
                        {status.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!contextMenu.target?._type && (
                <div className="p-2 border-t border-white/5">
                  <label className="text-[8px] text-gray-600 uppercase font-bold px-2 mb-1 block">
                    Tags
                  </label>
                  <div className="max-h-32 overflow-y-auto px-1 space-y-0.5 custom-scrollbar">
                    {dbTags.map((tag) => {
                      const isApplied = (contextMenu.target?.tags || []).includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          onClick={async (e) => {
                            e.stopPropagation();
                            const target = contextMenu.target;
                            const currentTags = target.tags || [];
                            const newTags = isApplied
                              ? currentTags.filter((t) => t !== tag.id)
                              : [...currentTags, tag.id];

                            if (target?.id) {
                              await updateDocumentById(target.id, {
                                tags: newTags,
                                updatedAt: new Date().toISOString(),
                              });
                            }
                            updateContextMenuTarget({ tags: newTags });
                          }}
                          className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-[10px] transition-colors ${
                            isApplied
                              ? "bg-indigo-900/20 text-indigo-300"
                              : "text-gray-400 hover:bg-white/5"
                          }`}
                        >
                          <div
                            className={`w-3 h-3 rounded-sm border flex items-center justify-center transition-colors ${
                              isApplied ? "border-indigo-500 bg-indigo-500" : "border-gray-700"
                            }`}
                          >
                            {isApplied && <CheckCircle2 size={8} className="text-white" />}
                          </div>
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: tag.color || "#444" }}
                          ></span>
                          <span className="truncate flex-1 text-left">{tag.title}</span>
                        </button>
                      );
                    })}
                    {dbTags.length === 0 && (
                      <div className="text-[9px] text-gray-600 italic px-2 py-1 text-center">
                        No tags created
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="border-t border-white/5">
                {contextMenu.target?.type === "folder" && !contextMenu.target?._type && (
                  <button
                    onClick={() => {
                      setCurrentPath([
                        ...currentPath,
                        { id: contextMenu.target.id, title: contextMenu.target.title },
                      ]);
                      setModals({ active: "newFolder", data: null });
                      hideContextMenu();
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2"
                  >
                    <Plus size={12} /> Create Subfolder
                  </button>
                )}

                {contextMenu.target?._type === "tag" && (
                  <button
                    onClick={() => {
                      setModals({ active: "newTag", data: { parentId: contextMenu.target.id } });
                      hideContextMenu();
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2"
                  >
                    <Plus size={12} /> Create Sub-tag
                  </button>
                )}

                {!contextMenu.target?._type && (
                  <button
                    onClick={() => {
                      setModals({ active: "renameItem", data: contextMenu.target });
                      hideContextMenu();
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2"
                  >
                    <FileText size={12} /> Rename
                  </button>
                )}

                {contextMenu.target?._type === "tag" && (
                  <button
                    onClick={() => {
                      setModals({ active: "renameTag", data: contextMenu.target });
                      hideContextMenu();
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2"
                  >
                    <Edit3 size={12} /> Rename Tag
                  </button>
                )}

                <button
                  onClick={() => {
                    setModals({ active: "deleteItem", data: contextMenu.target });
                    hideContextMenu();
                  }}
                  className="w-full px-4 py-2.5 text-left text-xs text-red-400 hover:text-red-300 hover:bg-red-950/30 transition-colors flex items-center gap-2"
                >
                  <Trash2 size={12} />{" "}
                  {contextMenu.target?._type === "tag" ? "Delete Tag" : "Move to Trash"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="fixed inset-0 z-[150]" onClick={() => hideContextMenu()} />
    </>
  );
};

export default AppContextMenu;
