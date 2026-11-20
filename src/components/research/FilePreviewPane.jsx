import React, { useEffect, useState, useRef } from 'react';
import { resolveVaultUrl } from '../../utils/electronBridge';
import { ExternalLink, File, Hash, Link, PanelRightClose, Pin, Plus, ZoomIn, ZoomOut } from 'lucide-react';

const FilePreviewPane = ({ 
  item, 
  isPinned, 
  onPin, 
  onUnpin, 
  onClose, 
  onRate, 
  onOpenProperties, 
  onOpenTags,
  onOpenLink,
  dbTags 
}) => {
  // Local state for zoom/pan
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Reset zoom/pan when item changes
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [item.id]);

  const containerRef = useRef(null);

  // Handle wheel zoom
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      setZoom(prev => Math.min(Math.max(0.1, prev * delta), 5));
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      container.removeEventListener('wheel', handleWheel);
    };
  }, []);
  
  const handleStartPan = (e) => {
    e.preventDefault();
    setIsPanning(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };
  
  const handlePan = (e) => {
    if (!isPanning) return;
    setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };
  
  const handleStopPan = () => setIsPanning(false);

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a0a0a] min-w-[300px] border-r border-white/5 last:border-r-0 relative group">
      {/* 1. Header */}
      <div className="min-h-[48px] px-3 border-b border-white/10 flex items-center justify-between gap-3 bg-[#0a0a0a] z-10 shrink-0">
        {/* Name & Rating */}
        <div className="flex items-center gap-2 overflow-hidden flex-1">
          <h3 className="text-xs font-bold text-white truncate max-w-[60%]" title={item.name}>
            {item.name}
          </h3>
          {/* Stars */}
          <div className="flex items-center">
            {[1, 2, 3, 4, 5].map(star => (
              <button
                key={star}
                onClick={() => onRate(item, item.rating === star ? 0 : star)}
                className={`text-xs transition-colors px-0.5 ${(item.rating || 0) >= star ? 'text-yellow-400' : 'text-gray-800 hover:text-yellow-600'}`}
              >
                ★
              </button>
            ))}
          </div>
        </div>
        
        {/* Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <button 
            onClick={() => isPinned ? onUnpin(item) : onPin(item)} 
            className={`p-1.5 rounded transition-colors ${isPinned ? 'bg-violet-600 text-white' : 'hover:bg-white/10 text-gray-500 hover:text-violet-200'}`}
            title={isPinned ? "Unpin" : "Pin"}
          >
             <Pin size={12} fill={isPinned ? "currentColor" : "none"} />
          </button>
          <button onClick={() => onOpenProperties(item)} className="p-1.5 rounded hover:bg-white/10 text-gray-500 hover:text-white" title="Properties">
             <Link size={12} />
          </button>
          <div className="w-px h-3 bg-white/10 mx-1" />
          <button 
            onClick={() => onClose(item)}
            className="p-1.5 hover:bg-white/10 rounded transition-colors text-gray-500 hover:text-white"
            title="Close"
          >
              <PanelRightClose size={12} />
          </button>
        </div>
      </div>

      {/* 2. Content Body */}
      <div 
        ref={containerRef}
        className="flex-1 overflow-hidden relative bg-[#050505] cursor-grab active:cursor-grabbing flex items-center justify-center"
        onMouseDown={handleStartPan}
        onMouseMove={handlePan}
        onMouseUp={handleStopPan}
        onMouseLeave={handleStopPan}
      >
        {/* Float Controls */}
        <div className="absolute top-2 right-2 z-20 bg-black/60 backdrop-blur rounded flex items-center gap-1 px-1.5 py-1 text-[10px] text-white border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity">
           <button onClick={() => setZoom(z => Math.max(0.1, z - 0.1))} className="hover:text-violet-300 p-0.5"><ZoomOut size={10} /></button>
           <span className="min-w-[24px] text-center">{Math.round(zoom * 100)}%</span>
           <button onClick={() => setZoom(z => Math.min(5, z + 0.1))} className="hover:text-violet-300 p-0.5"><ZoomIn size={10} /></button>
           <button onClick={() => { setZoom(1); setPan({x:0, y:0}); }} className="hover:text-violet-300 ml-1 uppercase">R</button>
        </div>

        {/* Content Preview - supports images, remote links, PDFs, and general files */}
        {(() => {
          // Check if item is an image file
          const isImageFile = item.fileType && ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(item.fileType.toLowerCase());
          
          // Check if item is a link with image URL
          const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];
          const isLinkWithImageUrl = item.type === 'link' && item.url && 
            imageExtensions.some(ext => item.url.toLowerCase().includes(ext));
          
          // Get image source - local vault:// or remote URL
          const imageSrc = isImageFile 
            ? resolveVaultUrl(`vault://research/${item.id}`) 
            : isLinkWithImageUrl 
              ? item.url 
              : null;
          
          if (imageSrc) {
            return (
              <div 
                style={{ 
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transition: isPanning ? 'none' : 'transform 0.1s ease-out'
                }}
                className="w-full h-full flex items-center justify-center"
              >
                <img 
                  src={imageSrc}
                  alt={item.name}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="max-w-none object-contain shadow-2xl"
                  style={{ maxHeight: '95%', maxWidth: '95%' }}
                />
              </div>
            );
          } else if (item.type === 'link') {
            // Link without direct image URL - show link info
            return (
              <div className="text-gray-400 flex flex-col items-center p-8 text-center">
                <ExternalLink size={48} className="mb-4 text-emerald-400 opacity-60" />
                <span className="text-sm font-medium mb-2">{item.title || item.siteName || 'Link'}</span>
                {item.description && (
                  <p className="text-xs text-gray-500 mb-4 max-w-sm">{item.description}</p>
                )}
                <button
                  onClick={() => onOpenLink(item.url)}
                  className="px-4 py-2 bg-emerald-500/80 hover:bg-emerald-400 text-white rounded-lg text-sm flex items-center gap-2"
                >
                  <ExternalLink size={14} /> Open in Browser
                </button>
                <span className="text-[10px] text-gray-600 mt-4 break-all max-w-sm">{item.url}</span>
              </div>
            );
          } else if (item.fileType?.toLowerCase() === 'pdf' || item.path?.toLowerCase().endsWith('.pdf')) {
            return (
              <iframe 
                src={resolveVaultUrl(`vault://research/${item.id}`)} 
                className="w-full h-full bg-white border-0" 
                title={item.name} 
              />
            );
          } else {
            // Other file types
            return (
              <div className="text-gray-600 flex flex-col items-center">
                <File size={48} className="mb-2 opacity-20" />
                <span className="text-xs uppercase font-bold opacity-50">{item.fileType || 'FILE'}</span>
              </div>
            );
          }
        })()}
      </div>

      {/* 3. Footer Tags */}
      <div className="p-2 border-t border-white/10 bg-[#0a0a0a] min-h-[40px] shrink-0 z-10 flex items-center justify-between gap-2">
         <div className="flex flex-wrap gap-1 flex-1">
            {(item.tags || []).map(tagId => {
                const tag = dbTags ? dbTags.find(t => t.id === tagId) : null;
                return tag ? (
                  <span 
                    key={tagId}
                    className="px-1.5 py-0.5 text-[9px] font-bold rounded flex items-center gap-1 cursor-default hover:opacity-80"
                    style={{ backgroundColor: `${tag.color}20`, color: tag.color, border: `1px solid ${tag.color}30` }}
                  >
                    <span className="w-1 h-1 rounded-full" style={{ backgroundColor: tag.color }} />
                    {tag.title}
                  </span>
                ) : null;
            })}
            
            <button 
               onClick={() => onOpenTags(item)}
               className="px-1.5 py-0.5 text-[9px] bg-white/5 hover:bg-white/10 border border-white/10 text-gray-400 hover:text-white rounded transition-colors flex items-center gap-1"
               title="Add Tag"
            >
               <Plus size={8} /> Add
            </button>
         </div>
         <button 
            onClick={() => onOpenTags(item)}
            className="p-1 rounded hover:bg-white/10 text-gray-500 hover:text-violet-300 transition-colors"
            title="Edit Tags"
         >
           <Hash size={12} />
         </button>
      </div>
    </div>
  );
};

export default FilePreviewPane;
