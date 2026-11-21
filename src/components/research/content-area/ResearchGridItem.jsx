import React from "react";
import { ExternalLink, FileText, Folder, Hash, Trash2 } from "lucide-react";
import { resolveVaultUrl } from "../../../utils/electronBridge";

const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".svg"];
const IMAGE_FILE_TYPES = ["jpg", "jpeg", "png", "webp", "gif"];

const getItemDisplayName = (item) => {
  if (item.type !== "link") return item.name;
  return item.title || item.url?.split("/").pop()?.split("?")[0] || item.name;
};

const getItemMetaText = (item) => {
  if (item.type === "folder") return `${item.children?.length || 0} items`;
  if (item.type === "link") return item.siteName || "Link";
  return item.size ? `${(item.size / 1024).toFixed(0)} KB` : "";
};

const ResearchGridItem = ({
  item,
  index,
  isCut,
  itemIsSelected,
  ghostPreview,
  singleClickNav,
  tagById,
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
  onOpenLink,
  onOpenPreview,
  onDeleteItem,
}) => {
  const isFolder = item.type === "folder";
  const isLink = item.type === "link";
  const isImageFile = item.fileType && IMAGE_FILE_TYPES.includes(item.fileType);

  const itemName = getItemDisplayName(item);
  const itemMeta = getItemMetaText(item);
  const isGhostTarget = ghostPreview.active && ghostPreview.targetFolder?.id === item.id;

  const isDirectImageUrl =
    isLink &&
    item.url &&
    IMAGE_EXTENSIONS.some((ext) => item.url.toLowerCase().includes(ext));
  const previewImage = isDirectImageUrl ? item.url : item.image;

  return (
    <div
      data-item-id={item.id}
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
      onDoubleClick={(event) => {
        if (singleClickNav && isFolder) return;
        if (isFolder) {
          onEnterFolder(item);
        } else if (isLink) {
          onOpenLink(item.url);
        } else {
          onOpenPreview(item);
        }
      }}
      className={`group relative aspect-[3/4] bg-white/5 border rounded-xl overflow-hidden cursor-pointer transition-all ${
        itemIsSelected
          ? "border-violet-500 ring-2 ring-violet-500/70 bg-violet-500/10"
          : "border-white/10 hover:bg-white/10 hover:border-violet-500/40 hover:shadow-lg hover:shadow-violet-500/10 hover:-translate-y-1"
      } ${isCut ? "opacity-40 grayscale" : ""} ${
        isGhostTarget ? "border-emerald-400 ring-2 ring-emerald-400/50 bg-emerald-500/10 scale-105" : ""
      }`}
    >
      <div className="absolute top-2 right-2 z-20 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={(event) => onDeleteItem(event, item)}
          className="p-1.5 bg-black/50 hover:bg-red-500/80 text-white rounded backdrop-blur-sm"
          title="Delete"
        >
          <Trash2 size={12} />
        </button>
      </div>

      <div className="h-2/3 w-full bg-black/20 flex items-center justify-center overflow-hidden relative">
        {isFolder ? (
          <Folder
            size={48}
            className="group-hover:scale-105 transition-all"
            style={{
              color: item.color || "#eab308",
              filter: item.color ? `drop-shadow(0 0 10px ${item.color}80)` : undefined,
            }}
          />
        ) : isLink ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-3 relative">
            {previewImage ? (
              <img
                src={previewImage}
                className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity absolute inset-0"
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={(event) => {
                  event.target.style.display = "none";
                }}
              />
            ) : null}
            <div className="relative flex flex-col items-center z-10">
              {!previewImage &&
                (item.favicon ? (
                  <img
                    src={item.favicon}
                    className="w-10 h-10 rounded-lg shadow-lg mb-2"
                    onError={(event) => {
                      event.target.style.display = "none";
                    }}
                  />
                ) : (
                  <ExternalLink size={36} className="text-emerald-400 mb-2" />
                ))}
              {!previewImage && (
                <span className="text-[10px] text-gray-400 bg-black/60 px-2 py-0.5 rounded-full backdrop-blur-sm">
                  {item.siteName || "Link"}
                </span>
              )}
            </div>
            <button
              onClick={(event) => {
                event.stopPropagation();
                onOpenLink(item.url);
              }}
              className="absolute top-2 left-2 p-1.5 bg-emerald-500/80 hover:bg-emerald-400 text-white rounded backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity"
              title="Open in Browser"
            >
              <ExternalLink size={12} />
            </button>
          </div>
        ) : isImageFile ? (
          <img
            src={resolveVaultUrl(item.path)}
            className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
            loading="lazy"
          />
        ) : (
          <FileText size={40} className="text-gray-400 group-hover:text-white transition-colors" />
        )}

        {!isFolder && !isLink && (
          <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/60 rounded text-[9px] font-mono text-gray-300 uppercase backdrop-blur-md">
            {item.fileType}
          </div>
        )}
        {isLink && (
          <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-emerald-600/60 rounded text-[9px] font-bold text-white uppercase backdrop-blur-md">
            🔗 Link
          </div>
        )}
      </div>

      <div className="h-1/3 p-3 flex flex-col justify-start bg-gradient-to-t from-black/80 to-transparent">
        <p
          className={`text-xs font-medium truncate w-full transition-colors ${
            itemIsSelected ? "text-violet-200" : "group-hover:text-violet-200"
          }`}
          title={isLink ? item.title || item.url : item.name}
        >
          {itemName}
        </p>
        <p className="text-[10px] text-gray-500 mt-1">{itemMeta}</p>
        {item.tags && item.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5">
            {item.tags.slice(0, 3).map((tagId) => {
              const tag = tagById.get(tagId);
              if (!tag) return null;
              return (
                <span
                  key={tagId}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[8px] font-medium"
                  style={{
                    backgroundColor: `${tag.color || "#6366f1"}30`,
                    color: tag.color || "#6366f1",
                  }}
                >
                  <Hash size={7} /> {tag.title}
                </span>
              );
            })}
            {item.tags.length > 3 && (
              <span className="text-[8px] text-gray-500">+{item.tags.length - 3}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default React.memo(ResearchGridItem);
