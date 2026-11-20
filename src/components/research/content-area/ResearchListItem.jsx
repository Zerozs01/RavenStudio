import React from "react";
import { File, Folder, Trash2 } from "lucide-react";

const ResearchListItem = ({
  item,
  index,
  itemIsSelected,
  ghostPreview,
  singleClickNav,
  onDragStart,
  onDragOver,
  onExternalDragOver,
  onFolderDragEnterForGhost,
  onFolderDragLeaveForGhost,
  onExternalDropOnFolder,
  onDropOnFolder,
  onContextMenu,
  onItemClick,
  onEnterFolder,
  onOpenPreview,
  onDeleteItem,
}) => {
  const isFolder = item.type === "folder";
  const isGhostTarget = ghostPreview.active && ghostPreview.targetFolder?.id === item.id;

  return (
    <div
      draggable
      onDragStart={(event) => onDragStart(event, item)}
      onDragOver={(event) => {
        if (isFolder) {
          onDragOver(event);
          onExternalDragOver(event);
        }
      }}
      onDragEnter={(event) => {
        if (isFolder && ghostPreview.active) {
          onFolderDragEnterForGhost(event, item);
        }
      }}
      onDragLeave={(event) => {
        if (isFolder) {
          onFolderDragLeaveForGhost(event);
        }
      }}
      onDrop={(event) => {
        if (!isFolder) return;
        if (
          event.dataTransfer.types.includes("Files") &&
          !event.dataTransfer.types.includes("application/raven-research")
        ) {
          onExternalDropOnFolder(event, item);
        } else {
          onDropOnFolder(event, item);
        }
      }}
      onContextMenu={(event) => onContextMenu(event, item)}
      onClick={(event) => {
        onItemClick(event, item, index);

        if (singleClickNav && isFolder && !event.shiftKey && !event.ctrlKey && !event.metaKey) {
          onEnterFolder(item);
        }
      }}
      onDoubleClick={() => {
        if (singleClickNav && isFolder) return;
        if (isFolder) {
          onEnterFolder(item);
        } else {
          onOpenPreview(item);
        }
      }}
      className={`flex items-center gap-3 p-2 rounded-lg border cursor-pointer group transition-all ${
        itemIsSelected
          ? "bg-violet-500/10 border-violet-500 ring-1 ring-violet-500/50"
          : "bg-white/5 border-white/10 hover:border-violet-500/40"
      } ${
        isGhostTarget ? "border-emerald-400 ring-2 ring-emerald-400/50 bg-emerald-500/10" : ""
      }`}
    >
      <div className="w-8 h-8 flex items-center justify-center bg-black/20 rounded">
        {isFolder ? (
          <Folder size={16} style={{ color: item.color || "#eab308" }} />
        ) : (
          <File size={16} className="text-gray-400" />
        )}
      </div>
      <span
        className={`flex-1 text-sm transition-colors truncate ${
          itemIsSelected ? "text-violet-200" : "group-hover:text-violet-200"
        }`}
      >
        {item.name}
      </span>
      <span className="text-xs text-gray-500 w-20 text-right uppercase">{item.fileType || "DIR"}</span>

      <button
        onClick={(event) => onDeleteItem(event, item)}
        className="p-1.5 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
};

export default React.memo(ResearchListItem);
