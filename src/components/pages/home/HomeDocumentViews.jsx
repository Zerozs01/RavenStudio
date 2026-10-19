import React, { useEffect, useRef, useState } from "react";
import { FileText } from "lucide-react";

const HomeDocumentViews = ({
  visibleDocs,
  homeViewMode,
  gridScale,
  setGridScale,
  clipboard,
  selection,
  settings,
  currentPath,
  showContextMenu,
  getDraggedDocumentIds,
  moveDocumentsToParent,
  setDocumentDragPayload,
  clearDocumentDragPayload,
  toggleDocumentSelection,
  openFolder,
  openDocument,
  setSelection,
  folderChildCountById,
  tagById,
}) => {
  const gridContainerRef = useRef(null);
  const [dragOverFolderId, setDragOverFolderId] = useState(null);
  const isDraggingRef = useRef(false);
  const dragEndTimeRef = useRef(0);

  // จัดการการซูม Grid Scale ด้วย Wheel เมาส์ร่วมกับ Ctrl แบบ non-passive เพื่อเลี่ยงข้อผิดพลาดใน Console
  useEffect(() => {
    const container = gridContainerRef.current;
    if (!container) return;

    const handleWheel = (e) => {
      if (e.ctrlKey) {
        e.preventDefault();
        if (e.deltaY < 0) {
          setGridScale((prev) => Math.max(2, prev - 1));
        } else {
          setGridScale((prev) => Math.min(6, prev + 1));
        }
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      container.removeEventListener('wheel', handleWheel);
    };
  }, [homeViewMode, setGridScale]);

  if (visibleDocs.length === 0) {
    return (
      <div
        className="border-2 border-dashed border-[#222] rounded-[2rem] p-16 text-center shadow-inner hover:border-indigo-900/30 transition-colors"
        onDragOver={(e) => e.preventDefault()}
        onContextMenu={(e) => {
          e.preventDefault();
          showContextMenu(e.clientX, e.clientY, { _type: "empty_area" });
        }}
        onDrop={async (e) => {
          e.preventDefault();
          const draggedIds = getDraggedDocumentIds(e);
          if (draggedIds.length === 0) return;
          const currentId =
            currentPath.length > 0 ? currentPath[currentPath.length - 1].id : null;
          await moveDocumentsToParent(draggedIds, currentId);
        }}
      >
        <FileText size={48} className="mx-auto text-gray-800 mb-4" />
        <p className="text-gray-600 text-sm mb-6">Folder นี้ว่างเปล่า</p>
      </div>
    );
  }

  if (homeViewMode === "grid") {
    return (
      <div
        ref={gridContainerRef}
        className="grid gap-4 transition-all duration-200"
        style={{ gridTemplateColumns: `repeat(${gridScale}, minmax(0, 1fr))` }}
      >
        {visibleDocs.map((doc, index) => {
          const isCut = clipboard.op === "cut" && clipboard.items.includes(doc.id);
          const isFolder = doc.type === "folder";
          const isDragOver = dragOverFolderId === doc.id;
          return (
            <div
              key={doc.id || `doc-${index}`}
              draggable
              onDragStart={(e) => {
                isDraggingRef.current = true;
                setDocumentDragPayload(e, doc.id);
              }}
              onDragEnd={() => {
                isDraggingRef.current = false;
                dragEndTimeRef.current = Date.now();
                setDragOverFolderId(null);
                clearDocumentDragPayload?.();
              }}
              onDragEnter={(e) => {
                if (isFolder) {
                  e.preventDefault();
                  e.stopPropagation();
                  e.dataTransfer.dropEffect = "move";
                  setDragOverFolderId(doc.id);
                }
              }}
              onDragOver={(e) => {
                if (isFolder) {
                  e.preventDefault();
                  e.stopPropagation();
                  e.dataTransfer.dropEffect = "move";
                  if (dragOverFolderId !== doc.id) {
                    setDragOverFolderId(doc.id);
                  }
                }
              }}
              onDragLeave={(e) => {
                if (isFolder && !e.currentTarget.contains(e.relatedTarget)) {
                  setDragOverFolderId((prev) => (prev === doc.id ? null : prev));
                }
              }}
              onDrop={async (e) => {
                e.preventDefault();
                e.stopPropagation();
                dragEndTimeRef.current = Date.now();
                setDragOverFolderId(null);
                const draggedIds = getDraggedDocumentIds(e);
                if (draggedIds.length === 0) return;

                if (isFolder) {
                  await moveDocumentsToParent(draggedIds, doc.id, { excludeId: doc.id });
                }
                clearDocumentDragPayload?.();
              }}
              onClick={(e) => {
                if (isDraggingRef.current || Date.now() - dragEndTimeRef.current < 250) return;
                if (e.ctrlKey) {
                  toggleDocumentSelection(doc.id);
                } else if (settings.singleClickNav) {
                  if (isFolder) {
                    openFolder(doc, { clearSelectionAfter: true });
                  } else {
                    openDocument(doc);
                  }
                } else {
                  setSelection([doc.id]);
                }
              }}
              onDoubleClick={() => {
                if (!settings.singleClickNav) {
                  if (isFolder) {
                    openFolder(doc, { clearSelectionAfter: true });
                  } else {
                    openDocument(doc);
                  }
                }
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                showContextMenu(e.clientX, e.clientY, doc);
              }}
              className={`select-none rounded-2xl relative group cursor-pointer transition-all shadow-lg flex flex-col h-auto min-h-[120px] overflow-hidden
                ${
                  isDragOver
                    ? "border-2 border-indigo-400 bg-indigo-950/80 ring-4 ring-indigo-500/50 scale-[1.03] shadow-indigo-500/30 shadow-2xl z-10"
                    : selection.includes(doc.id)
                      ? "border border-indigo-500 ring-1 ring-indigo-500/50 bg-[#15151b]"
                      : "bg-[#0d0d0d] border border-[#1a1a1a] hover:border-indigo-500/50 hover:shadow-indigo-900/10"
                }
                ${isCut ? "opacity-40 grayscale border-dashed border-gray-600" : ""}
              `}
            >
              <div
                className={`h-1 w-full pointer-events-none ${
                  doc.label === "red"
                    ? "bg-red-500"
                    : doc.label === "yellow"
                      ? "bg-yellow-500"
                      : doc.label === "green"
                        ? "bg-green-500"
                        : doc.label === "blue"
                          ? "bg-blue-500"
                          : doc.label === "purple"
                            ? "bg-purple-500"
                            : "bg-transparent"
                }`}
              ></div>

              <div className="flex-1 flex flex-col items-center justify-center p-4 pointer-events-none">
                <span
                  className="text-3xl mb-2 drop-shadow-lg"
                  style={
                    doc.folderColor ? { filter: `drop-shadow(0 0 8px ${doc.folderColor})` } : {}
                  }
                >
                  {doc.icon || (doc.type === "folder" ? "📁" : "📄")}
                </span>
                <h4 className="text-xs font-black text-white truncate w-full text-center px-2 pointer-events-none">
                  {doc.title}
                </h4>
                {doc.type === "folder" && (
                  <span className="text-[8px] font-mono text-gray-600 uppercase pointer-events-none mt-1">
                    {folderChildCountById.get(doc.id) || 0} items
                  </span>
                )}

                {isDragOver && (
                  <span className="mt-2 px-2.5 py-0.5 rounded-full bg-indigo-500 text-white text-[8px] font-black uppercase tracking-wider shadow-lg animate-pulse pointer-events-none">
                    📥 Drop to move
                  </span>
                )}

                {!isDragOver && doc.status && (
                  <span
                    className={`mt-2 px-2 py-0.5 rounded text-[8px] font-bold uppercase pointer-events-none ${
                      doc.status === "done"
                        ? "bg-green-900/30 text-green-400"
                        : doc.status === "first_draft"
                          ? "bg-yellow-900/30 text-yellow-400"
                          : doc.status === "revised_draft"
                            ? "bg-blue-900/30 text-blue-400"
                            : doc.status === "in_progress"
                              ? "bg-purple-900/30 text-purple-400"
                              : "bg-gray-800 text-gray-500"
                    }`}
                  >
                    {doc.status.replace("_", " ")}
                  </span>
                )}
              </div>

              {(() => {
                const validTags = (doc.tags || []).filter((tagId) => tagById.has(tagId));
                if (validTags.length === 0) return null;
                return (
                  <div className="mt-2 mb-3 pt-2 border-t border-white/5 flex flex-wrap gap-1 justify-center pointer-events-none">
                    {validTags.slice(0, 2).map((tagId) => {
                      const tag = tagById.get(tagId);
                      return (
                        <span
                          key={tagId}
                          className="px-1.5 py-0.5 rounded text-[7px] font-bold truncate max-w-[70px] border"
                          style={{
                            backgroundColor: (tag?.color || "#666") + "15",
                            color: tag?.color || "#888",
                            borderColor: (tag?.color || "#666") + "30",
                          }}
                        >
                          {tag?.title || "?"}
                        </span>
                      );
                    })}
                    {validTags.length > 2 && (
                      <span className="text-[7px] text-gray-600 self-center">
                        +{validTags.length - 2}
                      </span>
                    )}
                  </div>
                );
              })()}
            </div>
          );
        })}
      </div>
    );
  }

  if (homeViewMode === "corkboard") {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {visibleDocs.map((doc, index) => {
          const isCut = clipboard.op === "cut" && clipboard.items.includes(doc.id);
          const isFolder = doc.type === "folder";
          const isDragOver = dragOverFolderId === doc.id;
          const wordCount = doc.content?.split(/\s+/).filter(Boolean).length || 0;
          return (
            <div
              key={doc.id || `doc-cork-${index}`}
              draggable
              onDragStart={(e) => {
                isDraggingRef.current = true;
                setDocumentDragPayload(e, doc.id);
              }}
              onDragEnd={() => {
                isDraggingRef.current = false;
                dragEndTimeRef.current = Date.now();
                setDragOverFolderId(null);
                clearDocumentDragPayload?.();
              }}
              onDragEnter={(e) => {
                if (isFolder) {
                  e.preventDefault();
                  e.stopPropagation();
                  e.dataTransfer.dropEffect = "move";
                  setDragOverFolderId(doc.id);
                }
              }}
              onDragOver={(e) => {
                if (isFolder) {
                  e.preventDefault();
                  e.stopPropagation();
                  e.dataTransfer.dropEffect = "move";
                  if (dragOverFolderId !== doc.id) setDragOverFolderId(doc.id);
                }
              }}
              onDragLeave={(e) => {
                if (isFolder && !e.currentTarget.contains(e.relatedTarget)) {
                  setDragOverFolderId((prev) => (prev === doc.id ? null : prev));
                }
              }}
              onDrop={async (e) => {
                e.preventDefault();
                e.stopPropagation();
                dragEndTimeRef.current = Date.now();
                setDragOverFolderId(null);
                const draggedIds = getDraggedDocumentIds(e);
                if (draggedIds.length === 0) return;
                if (isFolder) {
                  await moveDocumentsToParent(draggedIds, doc.id, { excludeId: doc.id });
                }
                clearDocumentDragPayload?.();
              }}
              onClick={(e) => {
                if (isDraggingRef.current || Date.now() - dragEndTimeRef.current < 250) return;
                if (settings.singleClickNav && !e.ctrlKey) {
                  if (isFolder) {
                    openFolder(doc);
                  } else {
                    openDocument(doc);
                  }
                } else if (e.ctrlKey) {
                  toggleDocumentSelection(doc.id);
                } else {
                  setSelection([doc.id]);
                }
              }}
              onDoubleClick={() => {
                if (!settings.singleClickNav) {
                  if (isFolder) {
                    openFolder(doc);
                  } else {
                    openDocument(doc);
                  }
                }
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                showContextMenu(e.clientX, e.clientY, doc);
              }}
              className={`select-none border rounded-xl overflow-hidden cursor-pointer group transition-all
                ${
                  isDragOver
                    ? "border-2 border-indigo-400 bg-indigo-950/80 ring-4 ring-indigo-500/50 scale-[1.02] shadow-xl shadow-indigo-500/30"
                    : selection.includes(doc.id)
                      ? "bg-[#1a1a1a] border-indigo-500 ring-1 ring-indigo-500/50"
                      : "bg-[#1a1a1a] border-white/5 hover:border-indigo-500/50 hover:shadow-lg hover:shadow-indigo-900/10"
                }
                ${isCut ? "opacity-40 grayscale" : ""}
              `}
            >
              <div
                className={`h-1.5 w-full pointer-events-none ${
                  doc.label === "red"
                    ? "bg-red-500"
                    : doc.label === "yellow"
                      ? "bg-yellow-500"
                      : doc.label === "green"
                        ? "bg-green-500"
                        : doc.label === "blue"
                          ? "bg-blue-500"
                          : doc.label === "purple"
                            ? "bg-purple-500"
                            : "bg-gray-700"
                }`}
              ></div>

              <div className="p-4 pointer-events-none">
                <h4 className="text-sm font-bold text-white mb-2 group-hover:text-indigo-300 transition-colors line-clamp-1 flex items-center gap-2">
                  <span className="text-lg">{doc.icon || (doc.type === "folder" ? "📁" : "📄")}</span>
                  {doc.title}
                </h4>

                {isDragOver && (
                  <div className="mb-2 px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-[8px] font-black uppercase tracking-wider shadow-lg animate-pulse inline-block">
                    📥 Drop into folder
                  </div>
                )}

                <p className="text-[10px] text-gray-500 leading-relaxed line-clamp-4 mb-3 min-h-[3.5em]">
                  {doc.synopsis ||
                    doc.content?.replace(/<[^>]*>/g, "").substring(0, 150) ||
                    "No content yet..."}
                </p>

                <div className="flex items-center justify-between pt-2 border-t border-white/5">
                  <span
                    className={`text-[8px] font-bold px-2 py-0.5 rounded-full ${
                      doc.status === "done"
                        ? "bg-green-900/30 text-green-400"
                        : doc.status === "first_draft"
                          ? "bg-yellow-900/30 text-yellow-400"
                          : doc.status === "revised_draft"
                            ? "bg-blue-900/30 text-blue-400"
                            : doc.status === "in_progress"
                              ? "bg-purple-900/30 text-purple-400"
                              : "bg-gray-800 text-gray-500"
                    }`}
                  >
                    {doc.status?.replace("_", " ")?.toUpperCase() || "TODO"}
                  </span>
                  <span className="text-[9px] text-gray-600 font-mono">{wordCount} words</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl overflow-hidden">
      <div className="sticky top-0 z-10 bg-[#0d0d0d] border-b border-[#1a1a1a] grid grid-cols-12 gap-2 px-4 py-2.5 text-[9px] font-black text-gray-500 uppercase tracking-wider">
        <div className="col-span-4">Title & Synopsis</div>
        <div className="col-span-1">Label</div>
        <div className="col-span-2">Status</div>
        <div className="col-span-2">Section Type</div>
        <div className="col-span-1 text-right">Target</div>
        <div className="col-span-2 text-right">Progress</div>
      </div>

      <div className="divide-y divide-[#1a1a1a]">
        {visibleDocs.map((doc, index) => {
          const isCut = clipboard.op === "cut" && clipboard.items.includes(doc.id);
          const isFolder = doc.type === "folder";
          const isDragOver = dragOverFolderId === doc.id;
          const wordCount = doc.content?.split(/\s+/).filter(Boolean).length || 0;
          const targetWords = doc.targetWords || 1000;
          const progress = Math.min(100, Math.round((wordCount / targetWords) * 100));

          return (
            <div
              key={doc.id || `doc-list-${index}`}
              draggable
              onDragStart={(e) => {
                isDraggingRef.current = true;
                setDocumentDragPayload(e, doc.id);
              }}
              onDragEnd={() => {
                isDraggingRef.current = false;
                dragEndTimeRef.current = Date.now();
                setDragOverFolderId(null);
                clearDocumentDragPayload?.();
              }}
              onDragEnter={(e) => {
                if (isFolder) {
                  e.preventDefault();
                  e.stopPropagation();
                  e.dataTransfer.dropEffect = "move";
                  setDragOverFolderId(doc.id);
                }
              }}
              onDragOver={(e) => {
                if (isFolder) {
                  e.preventDefault();
                  e.stopPropagation();
                  e.dataTransfer.dropEffect = "move";
                  if (dragOverFolderId !== doc.id) setDragOverFolderId(doc.id);
                }
              }}
              onDragLeave={(e) => {
                if (isFolder && !e.currentTarget.contains(e.relatedTarget)) {
                  setDragOverFolderId((prev) => (prev === doc.id ? null : prev));
                }
              }}
              onDrop={async (e) => {
                e.preventDefault();
                e.stopPropagation();
                dragEndTimeRef.current = Date.now();
                setDragOverFolderId(null);
                const draggedIds = getDraggedDocumentIds(e);
                if (draggedIds.length === 0) return;
                if (isFolder) {
                  await moveDocumentsToParent(draggedIds, doc.id, { excludeId: doc.id });
                }
                clearDocumentDragPayload?.();
              }}
              onClick={(e) => {
                if (isDraggingRef.current || Date.now() - dragEndTimeRef.current < 250) return;
                if (settings.singleClickNav && !e.ctrlKey && !e.shiftKey) {
                  if (isFolder) {
                    openFolder(doc, { clearSelectionAfter: true });
                  } else {
                    openDocument(doc);
                  }
                  return;
                }
                if (e.ctrlKey) {
                  toggleDocumentSelection(doc.id);
                } else {
                  setSelection([doc.id]);
                }
              }}
              onDoubleClick={() => {
                if (!settings.singleClickNav) {
                  if (isFolder) {
                    openFolder(doc, { clearSelectionAfter: true });
                  } else {
                    openDocument(doc);
                  }
                }
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                showContextMenu(e.clientX, e.clientY, doc);
              }}
              className={`select-none grid grid-cols-12 gap-2 px-4 py-3 cursor-pointer transition-colors
                ${
                  isDragOver
                    ? "bg-indigo-900/50 ring-2 ring-indigo-500 scale-[1.01]"
                    : selection.includes(doc.id)
                      ? "bg-indigo-900/20"
                      : "hover:bg-white/5"
                }
                ${isFolder ? "bg-amber-950/5" : ""}
                ${isCut ? "opacity-40 grayscale" : ""}
              `}
            >
              <div className="col-span-4 flex items-start gap-2">
                <span
                  className="text-lg mt-0.5"
                  style={
                    doc.folderColor ? { filter: `drop-shadow(0 0 6px ${doc.folderColor})` } : {}
                  }
                >
                  {doc.icon || (doc.type === "folder" ? "📁" : "📄")}
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-white truncate">{doc.title}</p>
                  <p className="text-[9px] text-gray-600 truncate">
                    {doc.synopsis || doc.description || "No synopsis"}
                  </p>
                </div>
              </div>

              <div className="col-span-1 flex items-center">
                <div
                  className={`w-3 h-3 rounded-full ${
                    doc.label === "red"
                      ? "bg-red-500"
                      : doc.label === "yellow"
                        ? "bg-yellow-500"
                        : doc.label === "green"
                          ? "bg-green-500"
                          : doc.label === "blue"
                            ? "bg-blue-500"
                            : doc.label === "purple"
                              ? "bg-purple-500"
                              : "bg-gray-700 border border-gray-600"
                  }`}
                ></div>
              </div>

              <div className="col-span-2 flex items-center">
                <span
                  className={`text-[8px] font-bold px-2 py-0.5 rounded-full ${
                    doc.status === "done"
                      ? "bg-green-900/30 text-green-400"
                      : doc.status === "final_draft"
                        ? "bg-emerald-900/30 text-emerald-400"
                        : doc.status === "revised_draft"
                          ? "bg-blue-900/30 text-blue-400"
                          : doc.status === "first_draft"
                            ? "bg-yellow-900/30 text-yellow-400"
                            : doc.status === "in_progress"
                              ? "bg-purple-900/30 text-purple-400"
                              : "bg-gray-800 text-gray-500"
                  }`}
                >
                  {doc.status?.replace("_", " ")?.toUpperCase() || "TODO"}
                </span>
              </div>

              <div className="col-span-2 flex items-center">
                <span className="text-[9px] text-gray-500">
                  {doc.type === "folder" ? "Chapter Header" : "Scene"}
                </span>
              </div>

              <div className="col-span-1 flex items-center justify-end">
                <span className="text-[9px] text-gray-600 font-mono">{targetWords}</span>
              </div>

              <div className="col-span-2 flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-[#1a1a1a] rounded-full overflow-hidden">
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
                  ></div>
                </div>
                <span className="text-[9px] text-gray-500 font-mono w-10 text-right">
                  {wordCount}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default HomeDocumentViews;
