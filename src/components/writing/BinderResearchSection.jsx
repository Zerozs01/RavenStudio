import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Eye, FolderOpen, Image, Plus, X } from "lucide-react";

const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".svg"];

const getResearchItemName = (item) => item?.name || item?.title || item?.originalName || "Untitled";
const getResearchItemSrc = (item) => item?.url || item?.path;

const isImageItem = (item) => {
  if (!item) return false;
  const src = getResearchItemSrc(item) || "";
  const name = getResearchItemName(item);
  const ext = (name.match(/\.[^.]+$/)?.[0] || "").toLowerCase();
  if (ext && IMAGE_EXTENSIONS.includes(ext)) return true;
  return IMAGE_EXTENSIONS.some((entry) => src.toLowerCase().includes(entry));
};

const getResearchPathParts = (item) => {
  const raw = getResearchItemSrc(item) || item?.id || getResearchItemName(item);
  if (!raw) return [getResearchItemName(item)];
  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    return [getResearchItemName(item) || raw.split("/").pop()];
  }
  let path = raw.replace(/^vault:\/\//, "");
  path = path.replace(/^[A-Za-z]:[\\/]/, "");
  const idx = path.indexOf("research/");
  if (idx >= 0) path = path.slice(idx + "research/".length);
  path = path.replace(/\\/g, "/");
  const parts = path.split("/").filter(Boolean);
  if (!parts.length) return [getResearchItemName(item)];
  return parts;
};

const buildResearchTree = (items = []) => {
  const root = { name: "root", key: "", folders: new Map(), files: [] };

  const addFile = (node, item, displayName) => {
    node.files.push({ item, displayName });
  };

  items.forEach((item) => {
    const parts = getResearchPathParts(item);
    if (parts.length <= 1) {
      addFile(root, item, parts[0] || getResearchItemName(item));
      return;
    }

    let node = root;
    for (let i = 0; i < parts.length - 1; i += 1) {
      const part = parts[i];
      const key = node.key ? `${node.key}/${part}` : part;
      if (!node.folders.has(part)) {
        node.folders.set(part, { name: part, key, folders: new Map(), files: [] });
      }
      node = node.folders.get(part);
    }

    const fileName = parts[parts.length - 1] || getResearchItemName(item);
    addFile(node, item, fileName);
  });

  return root;
};

const BinderResearchSection = ({
  defaultOpen = false,
  researchItems,
  handleAddResearch,
  insertResearchImage,
  deleteResearchFile,
  onPreviewResearch,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [researchExpanded, setResearchExpanded] = useState({});

  const researchTree = useMemo(() => buildResearchTree(researchItems || []), [researchItems]);

  const toggleResearchFolder = (key) => {
    setResearchExpanded((prev) => ({
      ...prev,
      [key]: prev[key] === false,
    }));
  };

  const isResearchFolderExpanded = (key) => researchExpanded[key] !== false;

  const renderResearchFiles = (files) =>
    files.map(({ item, displayName }, idx) => {
      const src = getResearchItemSrc(item);
      return (
        <div
          key={item.id || `research_${idx}`}
          onClick={() => {
            if (src && insertResearchImage) {
              insertResearchImage(src, displayName);
            }
          }}
          className="flex items-center gap-2 px-2 py-1 mx-1 rounded cursor-pointer text-gray-500 hover:bg-white/5 hover:text-white group/research"
          title="Click to insert into document"
        >
          {isImageItem(item) ? (
            <img
              src={src}
              alt={displayName}
              className="w-6 h-6 rounded object-cover border border-white/10"
            />
          ) : (
            <Image size={10} />
          )}
          <span className="text-[10px] truncate flex-1">{displayName}</span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (onPreviewResearch) onPreviewResearch(item);
            }}
            className="p-0.5 text-gray-700 hover:text-blue-400 opacity-0 group-hover/research:opacity-100 transition-opacity"
            title="Preview"
          >
            <Eye size={10} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              deleteResearchFile && deleteResearchFile(item.id || idx);
            }}
            className="p-0.5 text-gray-700 hover:text-red-500 opacity-0 group-hover/research:opacity-100 transition-opacity"
            title="Delete"
          >
            <X size={10} />
          </button>
        </div>
      );
    });

  const renderResearchFolder = (node, depth = 0) => {
    const expanded = isResearchFolderExpanded(node.key);
    const folders = Array.from(node.folders.values()).sort((a, b) => a.name.localeCompare(b.name));

    return (
      <div key={node.key} className="space-y-1">
        <div
          className="flex items-center gap-2 px-2 py-1 mx-1 rounded cursor-pointer text-gray-500 hover:bg-white/5 hover:text-white"
          onClick={() => toggleResearchFolder(node.key)}
          style={{ marginLeft: depth * 8 }}
        >
          {expanded ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
          <FolderOpen size={10} />
          <span className="text-[10px] truncate">{node.name}</span>
        </div>
        {expanded && (
          <div className="space-y-1">
            {folders.map((folder) => renderResearchFolder(folder, depth + 1))}
            {renderResearchFiles(node.files)}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="px-2 mb-3">
      <div
        className="flex items-center gap-1.5 px-2 py-1.5 text-[10px] font-black text-violet-300 uppercase tracking-wider cursor-pointer hover:bg-violet-500/8 rounded group transition-colors select-none"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <span className="text-violet-300/70">
          {isOpen ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
        </span>
        <Image size={14} />
        <span className="flex-1">Research</span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleAddResearch();
          }}
          className="p-0.5 hover:bg-violet-500/20 rounded text-violet-300 hover:text-violet-200 transition-all opacity-0 group-hover:opacity-100"
          title="Add Research"
        >
          <Plus size={10} />
        </button>
      </div>
      {isOpen && (
        <div className="ml-4 border-l border-[#1a1a1a]/50 max-h-[40vh] overflow-y-auto custom-scrollbar">
          {(researchItems || []).length === 0 ? (
            <div className="text-[9px] text-violet-100/35 px-2 py-1 italic">No research files</div>
          ) : (
            <div className="space-y-1">
              {Array.from(researchTree.folders.values()).map((folder) => renderResearchFolder(folder))}
              {renderResearchFiles(researchTree.files)}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default BinderResearchSection;
