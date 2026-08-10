import React, { useState, useEffect, useRef } from 'react';
import { ExternalLink, X, ArrowLeftRight, ArrowUpDown, ZoomIn, ZoomOut, FileText, FolderOpen } from 'lucide-react';
import { requireIpcRenderer } from '../utils/electronBridge';

const ipcRenderer = requireIpcRenderer();

const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];
const VIDEO_TYPES = ['mp4', 'webm', 'ogg'];

const getExt = (value) => {
  if (!value) return '';
  const match = String(value).toLowerCase().match(/\.[^.]+$/);
  return match ? match[0] : '';
};

const getFileType = (item) => {
  if (!item) return '';
  const raw = item.fileType ? String(item.fileType).toLowerCase() : '';
  if (raw) {
    if (raw.startsWith('.')) return raw.slice(1);
    if (raw.includes('/')) return raw.split('/').pop();
    return raw;
  }
  const ext =
    getExt(item.path) || getExt(item.url) || getExt(item.name) || getExt(item.title) || getExt(item.originalName);
  return ext ? ext.slice(1) : '';
};

const getDisplayName = (item) =>
  item?.name || item?.title || item?.originalName || item?.url?.split('/').pop() || 'Item';

const getImageSrc = (item) => {
  if (item?.type === 'link' && item?.url) return item.url;
  return item?.path || item?.url;
};

const isImageItem = (item) => {
  if (!item) return false;
  const rawFileType = item.fileType ? String(item.fileType).toLowerCase() : '';
  if (rawFileType.startsWith('image/')) return true;
  const normalizedType = getFileType(item);
  const isImageFileType = normalizedType && ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'svg'].includes(normalizedType);
  const ext =
    getExt(item.path) || getExt(item.url) || getExt(item.name) || getExt(item.title) || getExt(item.originalName);
  const hasImageExt = ext && IMAGE_EXTENSIONS.includes(ext);
  const isLinkWithImageUrl =
    item.type === 'link' && item.url && IMAGE_EXTENSIONS.some((e) => item.url.toLowerCase().includes(e));
  return isImageFileType || hasImageExt || isLinkWithImageUrl;
};

const MediaPreviewModal = ({ item, onClose, onGoToSource }) => {
  const fileType = getFileType(item);
  const isImage = isImageItem(item);
  const imageSrc = getImageSrc(item);
  const previewSrc = item?.path || item?.url;
  const isPdf = fileType === 'pdf';
  const isVideo = VIDEO_TYPES.includes(fileType);

  const imgRef = useRef(null);
  const containerRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [flip, setFlip] = useState({ h: false, v: false });
  const [imageLoaded, setImageLoaded] = useState(false);

  const position = useRef({ x: 0, y: 0 });
  const dragStart = useRef({ x: 0, y: 0 });
  const isDragging = useRef(false);

  useEffect(() => {
    setScale(1);
    setFlip({ h: false, v: false });
    position.current = { x: 0, y: 0 };
    setImageLoaded(false);
    if (imgRef.current) {
      imgRef.current.style.transform = '';
    }
  }, [item]);

  const updateTransform = () => {
    if (!imgRef.current) return;
    const { x, y } = position.current;
    const scaleX = flip.h ? -1 : 1;
    const scaleY = flip.v ? -1 : 1;
    imgRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale}) scaleX(${scaleX}) scaleY(${scaleY})`;
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !isImage) return;

    const handleWheel = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const delta = e.deltaY * -0.001;
      setScale((currentScale) => Math.min(Math.max(0.1, currentScale + delta), 10));
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      container.removeEventListener('wheel', handleWheel);
    };
  }, [isImage]);

  useEffect(() => {
    if (isImage) updateTransform();
  }, [scale, flip, isImage]);

  if (!item) return null;

  const handlePointerDown = (e) => {
    if (!isImage) return;
    e.preventDefault();
    e.stopPropagation();

    e.target.setPointerCapture(e.pointerId);
    isDragging.current = true;
    dragStart.current = { x: e.clientX - position.current.x, y: e.clientY - position.current.y };

    if (imgRef.current) imgRef.current.style.transition = 'none';
    document.body.style.userSelect = 'none';
  };

  const handlePointerMove = (e) => {
    if (!isDragging.current || !isImage) return;
    position.current = { x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y };
    if (imgRef.current) {
      const { x, y } = position.current;
      const scaleX = flip.h ? -1 : 1;
      const scaleY = flip.v ? -1 : 1;
      imgRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale}) scaleX(${scaleX}) scaleY(${scaleY})`;
    }
  };

  const handlePointerUp = (e) => {
    if (!isDragging.current) return;
    if (e.target.hasPointerCapture?.(e.pointerId)) {
      e.target.releasePointerCapture(e.pointerId);
    }
    isDragging.current = false;
    if (imgRef.current) imgRef.current.style.transition = 'transform 0.1s ease-out';
    document.body.style.userSelect = '';
  };

  const handleContextMenu = (e) => {
    if (isDragging.current) e.preventDefault();
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const handleReset = () => {
    setScale(1);
    setFlip({ h: false, v: false });
    position.current = { x: 0, y: 0 };
    updateTransform();
  };

  const handleOpenExternal = async () => {
    const target = item?.url || item?.path;
    if (target) {
      await ipcRenderer.invoke('shell:open', target);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/95 backdrop-blur-md flex flex-col animate-in fade-in duration-200">
      {/* Top Navigation & Controls Header */}
      <div className="h-14 flex items-center justify-between px-4 border-b border-white/15 bg-neutral-900/95 backdrop-blur-lg z-[10000] shrink-0 shadow-lg">
        <div className="flex items-center gap-3 overflow-hidden">
          <button
            onClick={onClose}
            className="px-3 py-1.5 bg-red-600/90 hover:bg-red-500 text-white rounded-lg flex items-center gap-1.5 text-xs font-bold transition-all shadow-md hover:shadow-red-500/20 active:scale-95"
            title="Close Preview (ESC)"
          >
            <X size={16} />
            <span>ปิด / Close (ESC)</span>
          </button>
          <span className="text-sm font-semibold text-gray-200 truncate max-w-[350px] pl-2 border-l border-white/10">
            {getDisplayName(item)}
          </span>
          {isImage && <span className="text-xs text-gray-400 font-mono">{(scale * 100).toFixed(0)}%</span>}
        </div>

        <div className="flex items-center gap-1">
          {isImage && (
            <>
              <div className="flex items-center bg-white/5 rounded-lg mr-2 border border-white/5">
                <button
                  onClick={() => setScale((s) => Math.max(0.1, s - 0.1))}
                  className="p-1.5 hover:text-indigo-400 hover:bg-white/5 rounded-l-lg transition-colors"
                >
                  <ZoomOut size={16} />
                </button>
                <button
                  onClick={handleReset}
                  className="px-2 text-xs font-bold hover:text-white text-gray-400 hover:bg-white/5 h-full transition-colors border-x border-white/5"
                >
                  RESET
                </button>
                <button
                  onClick={() => setScale((s) => Math.min(10, s + 0.1))}
                  className="p-1.5 hover:text-indigo-400 hover:bg-white/5 rounded-r-lg transition-colors"
                >
                  <ZoomIn size={16} />
                </button>
              </div>

              <div className="flex items-center bg-white/5 rounded-lg mr-2 border border-white/5">
                <button
                  onClick={() => setFlip((f) => ({ ...f, h: !f.h }))}
                  className={`p-1.5 rounded-l-lg transition-colors border-r border-white/5 ${
                    flip.h ? 'text-indigo-500 bg-indigo-500/10' : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                  title="Flip Horizontal"
                >
                  <ArrowLeftRight size={16} />
                </button>
                <button
                  onClick={() => setFlip((f) => ({ ...f, v: !f.v }))}
                  className={`p-1.5 rounded-r-lg transition-colors ${
                    flip.v ? 'text-indigo-500 bg-indigo-500/10' : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                  title="Flip Vertical"
                >
                  <ArrowUpDown size={16} />
                </button>
              </div>
            </>
          )}

          <div className="h-6 w-px bg-white/10 mx-2" />

          {onGoToSource && (
            <button
               onClick={onGoToSource}
               className="p-1.5 hover:bg-white/10 rounded flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 transition-colors mr-1"
               title="Locate in App"
            >
              <FolderOpen size={18} />
              <span className="text-[10px] uppercase font-bold tracking-wider hidden sm:block">Locate</span>
            </button>
          )}

          <button
            onClick={handleOpenExternal}
            className="p-1.5 hover:bg-white/10 rounded text-gray-400 hover:text-white transition-colors"
            title="Open Externally (Edit)"
          >
            <ExternalLink size={18} />
          </button>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-red-500/20 hover:text-red-400 rounded text-gray-400 transition-colors ml-1"
            title="Close Preview (ESC)"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Media Viewport Container */}
      <div
        ref={containerRef}
        className="flex-1 flex items-center justify-center overflow-hidden bg-black/40 select-none relative cursor-grab active:cursor-grabbing"
        style={{ touchAction: 'none' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onContextMenu={handleContextMenu}
        onDragStart={(e) => e.preventDefault()}
      >


        {isImage ? (
          <>
            {!imageLoaded && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              </div>
            )}
            <img
              ref={imgRef}
              src={imageSrc}
              referrerPolicy="no-referrer"
              className={`max-w-full max-h-full object-contain cursor-move shadow-2xl transition-opacity duration-200 ${
                imageLoaded ? 'opacity-100' : 'opacity-0'
              }`}
              style={{ willChange: 'transform' }}
              onLoad={() => {
                setImageLoaded(true);
                updateTransform();
              }}
              draggable={false}
              alt={getDisplayName(item)}
            />
          </>
        ) : isPdf && previewSrc ? (
          <iframe src={previewSrc} className="w-full h-full bg-white border-0" title={getDisplayName(item)} />
        ) : isVideo && previewSrc ? (
          <video src={previewSrc} controls autoPlay className="max-w-full max-h-full shadow-2xl" />
        ) : (
          <div className="flex flex-col items-center gap-3 text-gray-500">
            <FileText size={48} />
            <span className="text-sm">Preview not available</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default MediaPreviewModal;
