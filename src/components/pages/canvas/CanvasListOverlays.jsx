import React, { useMemo } from "react";
import {
  Edit2,
  Network,
  Plus,
  Save,
  Search,
  Settings,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";

const CanvasListOverlays = ({
  showNewCanvasModal,
  setShowNewCanvasModal,
  newCanvasName,
  setNewCanvasName,
  onCreateCanvas,
  contextMenu,
  setContextMenu,
  renameModal,
  setRenameModal,
  onRenameCanvas,
  tagModal,
  setTagModal,
  tagInput,
  setTagInput,
  dbTags,
  onUpdateTags,
  onCreateTagFromInput,
  onDeleteCanvas,
  settingsModal,
  setSettingsModal,
  onSaveSettings,
  onCoverUpload,
  deleteConfirmModal,
  setDeleteConfirmModal,
  onConfirmDeleteCanvas,
}) => {
  const tagById = useMemo(() => {
    const map = new Map();
    (dbTags || []).forEach((tag) => {
      if (tag?.id) map.set(tag.id, tag);
    });
    return map;
  }, [dbTags]);

  return (
    <>
      {showNewCanvasModal && (
        <>
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[200]"
            onClick={() => setShowNewCanvasModal(false)}
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[201] bg-[#0d0d0d] border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-black text-white mb-4 flex items-center gap-2">
              <Network className="text-red-500" size={24} />
              สร้าง Canvas ใหม่
            </h2>

            <input
              type="text"
              value={newCanvasName}
              onChange={(e) => setNewCanvasName(e.target.value)}
              placeholder="ชื่อ Canvas..."
              className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-red-600 mb-4"
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && onCreateCanvas()}
            />

            <div className="flex gap-3">
              <button
                onClick={() => setShowNewCanvasModal(false)}
                className="flex-1 py-3 text-gray-500 hover:text-white font-bold rounded-xl hover:bg-white/5 transition-colors"
              >
                ยกเลิก
              </button>
              <button
                onClick={onCreateCanvas}
                disabled={!newCanvasName.trim()}
                className="flex-1 py-3 bg-red-600 hover:bg-red-500 disabled:bg-gray-800 disabled:text-gray-600 text-white font-bold rounded-xl transition-colors"
              >
                สร้าง Canvas
              </button>
            </div>
          </div>
        </>
      )}

      {contextMenu.visible && (
        <div
          className="fixed z-[999] bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl py-1 w-48 animate-in fade-in zoom-in-95 duration-100"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => {
              setRenameModal({
                visible: true,
                canvas: contextMenu.canvas,
                newName: contextMenu.canvas?.name || "",
              });
              setContextMenu({ visible: false, x: 0, y: 0, canvas: null });
            }}
            className="w-full text-left px-4 py-2.5 text-xs font-bold text-gray-300 hover:bg-indigo-600 hover:text-white flex items-center gap-2"
          >
            <Edit2 size={12} /> Rename
          </button>
          <button
            onClick={() => {
              setTagModal({
                visible: true,
                canvas: contextMenu.canvas,
                tags: contextMenu.canvas?.tags || [],
              });
              setContextMenu({ visible: false, x: 0, y: 0, canvas: null });
            }}
            className="w-full text-left px-4 py-2.5 text-xs font-bold text-gray-300 hover:bg-indigo-600 hover:text-white flex items-center gap-2"
          >
            <Tag size={12} /> Manage Tags
          </button>
          <div className="h-px bg-white/10 my-1"></div>
          <button
            onClick={() => {
              if (contextMenu.canvas?.id) onDeleteCanvas(contextMenu.canvas.id);
            }}
            className="w-full text-left px-4 py-2.5 text-xs font-bold text-red-400 hover:bg-red-900/50 hover:text-red-300 flex items-center gap-2"
          >
            <Trash2 size={12} /> Delete
          </button>
        </div>
      )}

      {renameModal.visible && (
        <>
          <div
            className="fixed inset-0 bg-black/80 z-[300]"
            onClick={() =>
              setRenameModal({ visible: false, canvas: null, newName: "" })
            }
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[301] bg-[#0d0d0d] border border-white/10 rounded-2xl p-6 w-full max-w-sm">
            <h3 className="text-white font-bold mb-4">Rename Canvas</h3>
            <input
              value={renameModal.newName}
              onChange={(e) =>
                setRenameModal((prev) => ({ ...prev, newName: e.target.value }))
              }
              className="w-full bg-black border border-white/10 rounded-xl p-3 text-white outline-none focus:border-indigo-600 mb-4"
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && onRenameCanvas()}
            />
            <div className="flex gap-2">
              <button
                onClick={() =>
                  setRenameModal({ visible: false, canvas: null, newName: "" })
                }
                className="flex-1 py-2 text-gray-500 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={onRenameCanvas}
                className="flex-1 py-2 bg-indigo-600 text-white rounded-xl font-bold"
              >
                Save
              </button>
            </div>
          </div>
        </>
      )}

      {tagModal.visible && (
        <>
          <div
            className="fixed inset-0 bg-black/80 z-[300]"
            onClick={() => {
              setTagModal({ visible: false, canvas: null, tags: [] });
              setTagInput("");
            }}
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[301] bg-[#0d0d0d] border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-white font-bold mb-4 flex items-center gap-2">
              <Tag size={16} />
              Edit Tags:{" "}
              <span className="text-gray-400 font-normal truncate max-w-[150px]">
                {tagModal.canvas?.name}
              </span>
            </h3>

            <div className="flex flex-wrap gap-2 mb-4 min-h-[40px] p-3 bg-black/50 rounded-xl border border-white/5">
              {tagModal.tags.length === 0 && (
                <span className="text-gray-600 text-xs italic">No tags selected</span>
              )}
              {tagModal.tags.map((tagId) => {
                const tagRef = tagById.get(tagId);
                const tagName = tagRef ? tagRef.title : tagId;
                const tagColor = tagRef ? tagRef.color : "#6b7280";

                return (
                  <span
                    key={tagId}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold ring-1 ring-white/10"
                    style={{ backgroundColor: tagColor + "20", color: tagColor }}
                  >
                    {tagName}
                    <button
                      onClick={() =>
                        setTagModal((prev) => ({
                          ...prev,
                          tags: prev.tags.filter((item) => item !== tagId),
                        }))
                      }
                      className="hover:text-white"
                    >
                      <X size={10} />
                    </button>
                  </span>
                );
              })}
            </div>

            <div className="relative mb-6">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              />
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                className="w-full bg-black border border-white/10 rounded-xl pl-9 pr-3 py-3 text-white outline-none focus:border-indigo-600 text-sm"
                placeholder="Search or Create tag..."
                autoFocus
              />

              {tagInput && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-[#151515] border border-white/10 rounded-xl shadow-xl overflow-hidden z-20 max-h-40 overflow-y-auto custom-scrollbar">
                  {(() => {
                    const availableTags = dbTags.filter(
                      (tag) =>
                        !tagModal.tags.includes(tag.id) &&
                        tag.title.toLowerCase().includes(tagInput.toLowerCase())
                    );
                    const exactMatch = availableTags.find(
                      (tag) => tag.title.toLowerCase() === tagInput.toLowerCase()
                    );

                    return (
                      <>
                        {availableTags.map((tag) => (
                          <button
                            key={tag.id}
                            onClick={() => {
                              setTagModal((prev) => ({
                                ...prev,
                                tags: [...prev.tags, tag.id],
                              }));
                              setTagInput("");
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-white/5 flex items-center gap-2 group transition-colors"
                          >
                            <div
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: tag.color }}
                            ></div>
                            <span className="text-gray-300 text-sm group-hover:text-white">
                              {tag.title}
                            </span>
                          </button>
                        ))}

                        {!exactMatch && (
                          <button
                            onClick={() => onCreateTagFromInput(tagInput)}
                            className="w-full text-left px-4 py-2 hover:bg-indigo-600 hover:text-white flex items-center gap-2 text-indigo-400 font-bold border-t border-white/5"
                          >
                            <Plus size={12} /> Create "{tagInput}"
                          </button>
                        )}
                      </>
                    );
                  })()}
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => {
                  setTagModal({ visible: false, canvas: null, tags: [] });
                  setTagInput("");
                }}
                className="flex-1 py-2 text-gray-500 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={onUpdateTags}
                className="flex-1 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-500 transition-colors"
              >
                Save Changes
              </button>
            </div>
          </div>
        </>
      )}

      {settingsModal.visible && (
        <>
          <div
            className="fixed inset-0 bg-black/80 z-[300]"
            onClick={() => setSettingsModal((prev) => ({ ...prev, visible: false }))}
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[301] bg-[#0d0d0d] border border-white/10 rounded-2xl p-0 w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-white/5 bg-[#151515]">
              <h3 className="text-white font-bold flex items-center gap-2">
                <Settings size={18} /> Canvas Settings
              </h3>
              <button
                onClick={() => setSettingsModal((prev) => ({ ...prev, visible: false }))}
                className="text-gray-500 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6">
              <div className="flex gap-6">
                <div className="w-1/3">
                  <div className="aspect-[4/3] bg-black border-2 border-dashed border-white/10 rounded-xl relative group overflow-hidden flex items-center justify-center cursor-pointer hover:border-indigo-500 transition-colors">
                    {settingsModal.tempCover ? (
                      <>
                        <img
                          src={settingsModal.tempCover}
                          className="w-full h-full object-cover"
                          alt="Canvas cover"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                          <Upload size={20} className="text-white" />
                          <span className="text-[10px] text-white font-bold uppercase">
                            Change Cover
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="text-center p-2">
                        <div className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-2 text-gray-500 group-hover:text-indigo-500">
                          <Upload size={20} />
                        </div>
                        <span className="text-[10px] text-gray-500 font-bold uppercase">
                          Upload Cover
                        </span>
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      onChange={onCoverUpload}
                    />
                  </div>
                  {settingsModal.tempCover && (
                    <button
                      onClick={() => setSettingsModal((prev) => ({ ...prev, tempCover: "" }))}
                      className="w-full mt-2 py-1.5 text-xs text-red-500 hover:bg-red-900/10 rounded-lg transition-colors flex items-center justify-center gap-1"
                    >
                      <Trash2 size={10} /> Remove Cover
                    </button>
                  )}
                </div>

                <div className="flex-1 space-y-4">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-gray-500 block mb-1">
                      Canvas Name
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        value={settingsModal.canvas?.name || ""}
                        onChange={(e) =>
                          setSettingsModal((prev) => ({
                            ...prev,
                            canvas: { ...prev.canvas, name: e.target.value },
                          }))
                        }
                        className="bg-black border border-white/10 rounded-lg px-3 py-2 text-white w-full outline-none focus:border-indigo-500 italic font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 bg-white/5 p-4 rounded-xl border border-white/5">
                    <div>
                      <span className="text-[10px] text-gray-500 block uppercase font-bold mb-0.5">
                        Size
                      </span>
                      <span className="text-indigo-400 font-mono text-sm">
                        {settingsModal.size}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-500 block uppercase font-bold mb-0.5">
                        Created
                      </span>
                      <span className="text-gray-300 font-mono text-xs">
                        {settingsModal.canvas?.createdAt
                          ? new Date(settingsModal.canvas.createdAt).toLocaleDateString()
                          : "-"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-500 block uppercase font-bold mb-0.5">
                        Nodes
                      </span>
                      <span className="text-gray-300 font-mono text-xs">
                        {settingsModal.canvas?.nodes?.length || 0}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-500 block uppercase font-bold mb-0.5">
                        Edges
                      </span>
                      <span className="text-gray-300 font-mono text-xs">
                        {settingsModal.canvas?.edges?.length || 0}
                      </span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-[10px] text-gray-500 block uppercase font-bold mb-0.5">
                        Last Modified
                      </span>
                      <span className="text-gray-300 font-mono text-xs">
                        {settingsModal.canvas?.updatedAt
                          ? new Date(settingsModal.canvas.updatedAt).toLocaleString()
                          : "-"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-white/5 bg-[#151515] flex justify-end gap-2">
              <button
                onClick={() => setSettingsModal((prev) => ({ ...prev, visible: false }))}
                className="px-4 py-2 rounded-lg text-gray-500 hover:text-white hover:bg-white/5 text-sm font-bold"
              >
                Cancel
              </button>
              <button
                onClick={onSaveSettings}
                className="px-6 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-900/20 text-sm font-bold flex items-center gap-2"
              >
                <Save size={14} /> Save Changes
              </button>
            </div>
          </div>
        </>
      )}

      {deleteConfirmModal.visible && (
        <>
          <div
            className="fixed inset-0 bg-black/80 z-[300] backdrop-blur-sm"
            onClick={() =>
              setDeleteConfirmModal({ visible: false, canvas: null, confirmName: "" })
            }
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[301] bg-[#0d0d0d] border border-red-900/50 rounded-2xl p-6 w-full max-w-sm shadow-2xl shadow-red-900/20">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-900/20 text-red-500">
                <Trash2 size={32} />
              </div>
              <h3 className="text-white font-bold text-lg mb-2">Delete Canvas?</h3>
              <p className="text-gray-400 text-sm mb-4">
                This action cannot be undone. <br />
                Please type{" "}
                <span className="text-red-400 font-mono font-bold select-all">
                  {deleteConfirmModal.canvas?.name}
                </span>{" "}
                to confirm.
              </p>

              <input
                value={deleteConfirmModal.confirmName}
                onChange={(e) =>
                  setDeleteConfirmModal((prev) => ({
                    ...prev,
                    confirmName: e.target.value,
                  }))
                }
                className="w-full bg-black border border-red-900/30 rounded-xl p-3 text-white text-center outline-none focus:border-red-500 font-bold placeholder-gray-700"
                placeholder="Type canvas name here"
                autoFocus
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() =>
                  setDeleteConfirmModal({ visible: false, canvas: null, confirmName: "" })
                }
                className="flex-1 py-3 rounded-xl bg-[#1a1a1a] text-gray-400 hover:text-white hover:bg-[#252525] font-bold transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={onConfirmDeleteCanvas}
                disabled={deleteConfirmModal.confirmName !== deleteConfirmModal.canvas?.name}
                className={`flex-1 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
                  deleteConfirmModal.confirmName === deleteConfirmModal.canvas?.name
                    ? "bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-900/40"
                    : "bg-red-900/10 text-red-900/50 cursor-not-allowed"
                }`}
              >
                <Trash2 size={16} /> Delete
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default CanvasListOverlays;
