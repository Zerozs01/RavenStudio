import React from 'react';
import { Download, ExternalLink, File, FileText, Folder, Hash, Trash2 } from 'lucide-react';

const ResearchContentArea = ({
  isLoading,
  filteredContent,
  viewMode,
  selectedIds,
  clipboard,
  ghostPreview,
  dbTags,
  singleClickNav,
  onClearSelectedItem,
  onImportAssets,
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
  return (
    <div className="flex-1 px-4 py-2 overflow-y-auto transition-all" onClick={onClearSelectedItem}>
      {!isLoading && filteredContent.length === 0 && (
        <div
          onClick={onImportAssets}
          className="flex flex-col items-center justify-center h-64 text-gray-500 border-2 border-dashed border-white/10 rounded-xl hover:border-indigo-500/30 hover:bg-white/5 transition-all cursor-pointer group"
        >
          <div className="p-4 bg-white/5 rounded-full mb-4 group-hover:scale-110 transition-transform">
            <Download size={32} className="opacity-50" />
          </div>
          <p className="font-medium text-gray-300">This folder is empty</p>
          <p className="text-xs mt-2">Click to import files or drag & drop here</p>
          <p className="text-[10px] uppercase tracking-widest mt-4 text-gray-600">Supports PNG, JPG, PDF, MD</p>
        </div>
      )}

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {filteredContent.map((item, index) => {
            const isCut = clipboard.action === 'cut' && clipboard.items.includes(item.id);
            const itemIsSelected = selectedIds.has(item.id);

            return (
              <div
                key={item.id}
                data-item-id={item.id}
                draggable
                onDragStart={(e) => onDragStart(e, item)}
                onDragOver={(e) => {
                  if (item.type === 'folder') {
                    onDragOver(e);
                    onExternalDragOver(e);
                  }
                }}
                onDragEnter={(e) => {
                  if (item.type === 'folder' && ghostPreview.active) {
                    onFolderDragEnterForGhost(e, item);
                  }
                }}
                onDragLeave={(e) => {
                  if (item.type === 'folder') {
                    onFolderDragLeaveForGhost(e);
                  }
                }}
                onDrop={(e) => {
                  if (item.type === 'folder') {
                    if (
                      e.dataTransfer.types.includes('Files') &&
                      !e.dataTransfer.types.includes('application/raven-research')
                    ) {
                      onExternalDropOnFolder(e, item);
                    } else {
                      onDropOnFolder(e, item);
                    }
                  }
                }}
                onContextMenu={(e) => onContextMenu(e, item)}
                onClick={(e) => {
                  onItemClick(e, item, index);

                  if (singleClickNav && item.type === 'folder' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
                    onEnterFolder(item);
                  }
                }}
                onDoubleClick={(e) => {
                  if (singleClickNav && item.type === 'folder') return;

                  if (item.type === 'folder') {
                    onEnterFolder(item);
                  } else if (item.type === 'link') {
                    onOpenLink(item.url);
                  } else {
                    onOpenPreview(item);
                  }
                }}
                className={`group relative aspect-[3/4] bg-white/5 border rounded-xl overflow-hidden cursor-pointer transition-all ${itemIsSelected ? 'border-indigo-500 ring-2 ring-indigo-500/70 bg-indigo-500/10' : 'border-white/10 hover:bg-white/10 hover:border-indigo-500/50 hover:-translate-y-1'} ${isCut ? 'opacity-40 grayscale' : ''} ${ghostPreview.active && ghostPreview.targetFolder?.id === item.id ? 'border-emerald-400 ring-2 ring-emerald-400/50 bg-emerald-500/10 scale-105' : ''}`}
              >
                <div className="absolute top-2 right-2 z-20 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => onDeleteItem(e, item)}
                    className="p-1.5 bg-black/50 hover:bg-red-500/80 text-white rounded backdrop-blur-sm"
                    title="Delete"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>

                <div className="h-2/3 w-full bg-black/20 flex items-center justify-center overflow-hidden relative">
                  {item.type === 'folder' ? (
                    <Folder
                      size={48}
                      className="group-hover:scale-105 transition-all"
                      style={{
                        color: item.color || '#eab308',
                        filter: item.color ? `drop-shadow(0 0 10px ${item.color}80)` : undefined,
                      }}
                    />
                  ) : item.type === 'link' ? (
                    (() => {
                      const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];
                      const isDirectImageUrl =
                        item.url && imageExtensions.some((ext) => item.url.toLowerCase().includes(ext));
                      const previewImage = isDirectImageUrl ? item.url : item.image;

                      return (
                        <div className="w-full h-full flex flex-col items-center justify-center p-3 relative">
                          {previewImage ? (
                            <img
                              src={previewImage}
                              className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity absolute inset-0"
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                e.target.style.display = 'none';
                              }}
                            />
                          ) : null}
                          <div className="relative flex flex-col items-center z-10">
                            {!previewImage &&
                              (item.favicon ? (
                                <img
                                  src={item.favicon}
                                  className="w-10 h-10 rounded-lg shadow-lg mb-2"
                                  onError={(e) => {
                                    e.target.style.display = 'none';
                                  }}
                                />
                              ) : (
                                <ExternalLink size={36} className="text-emerald-400 mb-2" />
                              ))}
                            {!previewImage && (
                              <span className="text-[10px] text-gray-400 bg-black/60 px-2 py-0.5 rounded-full backdrop-blur-sm">
                                {item.siteName || 'Link'}
                              </span>
                            )}
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenLink(item.url);
                            }}
                            className="absolute top-2 left-2 p-1.5 bg-emerald-500/80 hover:bg-emerald-400 text-white rounded backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity"
                            title="Open in Browser"
                          >
                            <ExternalLink size={12} />
                          </button>
                        </div>
                      );
                    })()
                  ) : item.fileType && ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(item.fileType) ? (
                    <img
                      src={item.path}
                      className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                      loading="lazy"
                    />
                  ) : (
                    <FileText size={40} className="text-gray-400 group-hover:text-white transition-colors" />
                  )}

                  {item.type !== 'folder' && item.type !== 'link' && (
                    <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/60 rounded text-[9px] font-mono text-gray-300 uppercase backdrop-blur-md">
                      {item.fileType}
                    </div>
                  )}
                  {item.type === 'link' && (
                    <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-emerald-600/60 rounded text-[9px] font-bold text-white uppercase backdrop-blur-md">
                      🔗 Link
                    </div>
                  )}
                </div>

                <div className="h-1/3 p-3 flex flex-col justify-start bg-gradient-to-t from-black/80 to-transparent">
                  <p
                    className={`text-xs font-medium truncate w-full transition-colors ${itemIsSelected ? 'text-indigo-300' : 'group-hover:text-indigo-300'}`}
                    title={item.type === 'link' ? item.title || item.url : item.name}
                  >
                    {item.type === 'link'
                      ? item.title || item.url?.split('/').pop()?.split('?')[0] || item.name
                      : item.name}
                  </p>
                  <p className="text-[10px] text-gray-500 mt-1">
                    {item.type === 'folder'
                      ? `${item.children?.length || 0} items`
                      : item.type === 'link'
                        ? item.siteName || 'Link'
                        : item.size
                          ? `${(item.size / 1024).toFixed(0)} KB`
                          : ''}
                  </p>
                  {item.tags && item.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {item.tags.slice(0, 3).map((tagId) => {
                        const tag = dbTags.find((t) => t.id === tagId);
                        if (!tag) return null;
                        return (
                          <span
                            key={tagId}
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[8px] font-medium"
                            style={{
                              backgroundColor: `${tag.color || '#6366f1'}30`,
                              color: tag.color || '#6366f1',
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
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          {filteredContent.map((item, index) => {
            const itemIsSelected = selectedIds.has(item.id);
            return (
              <div
                key={item.id}
                draggable
                onDragStart={(e) => onDragStart(e, item)}
                onDragOver={(e) => {
                  if (item.type === 'folder') {
                    onDragOver(e);
                    onExternalDragOver(e);
                  }
                }}
                onDragEnter={(e) => {
                  if (item.type === 'folder' && ghostPreview.active) {
                    onFolderDragEnterForGhost(e, item);
                  }
                }}
                onDragLeave={(e) => {
                  if (item.type === 'folder') {
                    onFolderDragLeaveForGhost(e);
                  }
                }}
                onDrop={(e) => {
                  if (item.type === 'folder') {
                    if (
                      e.dataTransfer.types.includes('Files') &&
                      !e.dataTransfer.types.includes('application/raven-research')
                    ) {
                      onExternalDropOnFolder(e, item);
                    } else {
                      onDropOnFolder(e, item);
                    }
                  }
                }}
                onContextMenu={(e) => onContextMenu(e, item)}
                onClick={(e) => {
                  onItemClick(e, item, index);

                  if (singleClickNav && item.type === 'folder' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
                    onEnterFolder(item);
                  }
                }}
                onDoubleClick={(e) => {
                  if (singleClickNav && item.type === 'folder') return;
                  item.type === 'folder' ? onEnterFolder(item) : onOpenPreview(item);
                }}
                className={`flex items-center gap-3 p-2 rounded-lg border cursor-pointer group transition-all ${itemIsSelected ? 'bg-indigo-500/10 border-indigo-500 ring-1 ring-indigo-500/50' : 'bg-white/5 border-white/10 hover:border-indigo-500/50'} ${ghostPreview.active && ghostPreview.targetFolder?.id === item.id ? 'border-emerald-400 ring-2 ring-emerald-400/50 bg-emerald-500/10' : ''}`}
              >
                <div className="w-8 h-8 flex items-center justify-center bg-black/20 rounded">
                  {item.type === 'folder' ? (
                    <Folder size={16} style={{ color: item.color || '#eab308' }} />
                  ) : (
                    <File size={16} className="text-gray-400" />
                  )}
                </div>
                <span
                  className={`flex-1 text-sm transition-colors truncate ${itemIsSelected ? 'text-indigo-300' : 'group-hover:text-indigo-300'}`}
                >
                  {item.name}
                </span>
                <span className="text-xs text-gray-500 w-20 text-right uppercase">{item.fileType || 'DIR'}</span>

                <button
                  onClick={(e) => onDeleteItem(e, item)}
                  className="p-1.5 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ResearchContentArea;
