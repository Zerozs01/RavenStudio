import React, { memo, useRef, useState, useEffect } from 'react';
import { Handle, Position } from 'reactflow';
import { Image as ImageIcon, X, Upload, Settings2, Maximize, Minimize, Square } from 'lucide-react';
import { showAlert } from '../../utils/dialogs';

/**
 * ImageNode - Node for mood boarding with images
 * Supports drag-to-resize via corner handle
 * Uses 'nodrag' class to prevent ReactFlow from capturing resize events
 */
const ImageNode = memo(({ data, selected, id }) => {
  const fileInputRef = useRef(null);
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [localLabel, setLocalLabel] = useState(data.label || '');
  
  // Size settings modal state
  const [showSizeModal, setShowSizeModal] = useState(false);
  
  // Resize state
  const [isResizing, setIsResizing] = useState(false);
  const resizeRef = useRef({ startX: 0, startY: 0, startW: 0, startH: 0 });

  // Current size (default 200x200)
  const width = data.width || 200;
  const height = data.height || 200;
  
  // Original image dimensions (stored when image is loaded)
  const originalWidth = data.originalWidth || 200;
  const originalHeight = data.originalHeight || 200;

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      void showAlert({ title: 'ไฟล์ไม่รองรับ', message: 'กรุณาเลือกไฟล์รูปภาพ', type: 'warning' });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      // Create image to get natural dimensions
      const img = new window.Image();
      img.onload = () => {
        if (data.updateNodeData) {
          // Store original dimensions and set initial display size
          const maxInitialSize = 300;
          const scale = Math.min(1, maxInitialSize / Math.max(img.naturalWidth, img.naturalHeight));
          data.updateNodeData(id, { 
            src: reader.result,
            originalWidth: img.naturalWidth,
            originalHeight: img.naturalHeight,
            width: Math.round(img.naturalWidth * scale),
            height: Math.round(img.naturalHeight * scale),
          });
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleClearImage = (e) => {
    e.stopPropagation();
    if (data.updateNodeData) {
      data.updateNodeData(id, { src: '', width: 200, height: 200 });
    }
  };

  const handleLabelSave = () => {
    setIsEditingLabel(false);
    if (data.updateNodeData) {
      data.updateNodeData(id, { label: localLabel });
    }
  };

  // Open size modal
  const openSizeModal = (e) => {
    e.stopPropagation();
    e.preventDefault();
    setShowSizeModal(true);
  };

  // Apply preset size
  const applyPresetSize = (w, h) => {
    if (data.updateNodeData) {
      data.updateNodeData(id, { width: w, height: h });
    }
    setShowSizeModal(false);
  };

  // Calculate aspect-ratio sizes
  const getAspectSize = (targetWidth) => {
    const aspectRatio = originalWidth / originalHeight;
    return {
      w: targetWidth,
      h: Math.round(targetWidth / aspectRatio)
    };
  };

  // Resize via drag handle
  const handleResizeMouseDown = (e) => {
    e.stopPropagation();
    e.preventDefault();
    
    setIsResizing(true);
    resizeRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startW: width,
      startH: height,
    };

    const handleMouseMove = (moveEvent) => {
      const deltaX = moveEvent.clientX - resizeRef.current.startX;
      const deltaY = moveEvent.clientY - resizeRef.current.startY;
      
      // Use the larger delta for uniform scaling, or separate for free resize
      const newWidth = Math.max(50, Math.min(1000, resizeRef.current.startW + deltaX));
      const newHeight = Math.max(50, Math.min(1000, resizeRef.current.startH + deltaY));
      
      if (data.updateNodeData) {
        data.updateNodeData(id, { width: newWidth, height: newHeight });
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  return (
    <>
      <div 
        className={`
          relative bg-[#0d0d0d] border-2 rounded-xl overflow-visible shadow-2xl
          ${selected 
            ? 'border-pink-500 shadow-[0_0_30px_rgba(236,72,153,0.3)]' 
            : 'border-white/10 hover:border-white/30'
          }
        `}
        style={{ width: `${width}px`, height: `${height}px` }}
      >
        {/* Connection Handles */}
        <Handle type="target" position={Position.Top} className="!w-2 !h-2 !bg-pink-500 !border-none" />
        <Handle type="source" position={Position.Bottom} className="!w-2 !h-2 !bg-pink-400 !border-none" />
        <Handle type="target" position={Position.Left} id="left" className="!w-2 !h-2 !bg-pink-500 !border-none" />
        <Handle type="source" position={Position.Right} id="right" className="!w-2 !h-2 !bg-pink-400 !border-none" />

        {data.src ? (
          /* Image Display */
          <div className="relative w-full h-full group overflow-hidden rounded-xl">
            <img 
              src={data.src} 
              alt={data.label || 'Mood Board Image'} 
              className="w-full h-full object-cover"
              draggable={false}
            />
            
            {/* Action Buttons - Top Right */}
            <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={openSizeModal}
                className="p-1 bg-gray-900/80 rounded hover:bg-gray-700 transition-colors nodrag"
                title="ปรับขนาด"
              >
                <Settings2 size={10} className="text-white" />
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="p-1 bg-pink-600/80 rounded hover:bg-pink-500 transition-colors nodrag"
                title="เปลี่ยนรูป"
              >
                <Upload size={10} className="text-white" />
              </button>
              <button
                onClick={handleClearImage}
                className="p-1 bg-red-600/80 rounded hover:bg-red-500 transition-colors nodrag"
                title="ลบรูป"
              >
                <X size={10} className="text-white" />
              </button>
            </div>

            {/* Size indicator - Top Left */}
            <div className="absolute top-1 left-1 opacity-0 group-hover:opacity-100 transition-opacity bg-black/70 px-1.5 py-0.5 rounded text-[8px] text-white/80 font-mono">
              {width}×{height}
            </div>

            {/* Label - Bottom */}
            <div 
              className="absolute bottom-0 left-0 right-0 p-1.5 bg-gradient-to-t from-black/90 to-transparent nodrag"
              onDoubleClick={(e) => { e.stopPropagation(); setIsEditingLabel(true); }}
            >
              {isEditingLabel ? (
                <input
                  type="text"
                  value={localLabel}
                  onChange={(e) => setLocalLabel(e.target.value)}
                  onBlur={handleLabelSave}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === 'Enter') handleLabelSave();
                    if (e.key === 'Escape') { setIsEditingLabel(false); setLocalLabel(data.label || ''); }
                  }}
                  className="w-full bg-transparent text-[10px] text-white outline-none border-b border-pink-500 nodrag"
                  placeholder="คำอธิบาย..."
                  autoFocus
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <p className="text-[10px] text-white/80 truncate">
                  {data.label || <span className="text-white/40 italic text-[9px]">Double-click ใส่คำอธิบาย</span>}
                </p>
              )}
            </div>
          </div>
        ) : (
          /* Upload Placeholder */
          <div 
            className="w-full h-full flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-white/5 transition-colors rounded-xl"
            onClick={() => fileInputRef.current?.click()}
          >
            <ImageIcon size={24} className="text-gray-700" />
            <div className="flex items-center gap-1 text-[9px] text-gray-600">
              <Upload size={10} />
              <span>อัปโหลดรูป</span>
            </div>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageUpload}
        />

        {/* RESIZE HANDLE - Bottom Right Corner */}
        <div
          className={`
            absolute -bottom-2 -right-2 w-4 h-4 
            bg-pink-500 hover:bg-pink-400 
            rounded-full cursor-nwse-resize z-50
            flex items-center justify-center
            opacity-0 hover:opacity-100 transition-opacity
            ${selected ? 'opacity-70' : ''}
            nodrag
          `}
          onMouseDown={handleResizeMouseDown}
          title="ลากเพื่อปรับขนาด"
        >
          <Maximize size={8} className="text-white rotate-90" />
        </div>

        {/* Glow effect when selected */}
        {selected && (
          <div className="absolute inset-0 pointer-events-none border-2 border-pink-500/50 rounded-xl" />
        )}
      </div>

      {/* Size Settings Modal */}
      {showSizeModal && (
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center"
          onClick={() => setShowSizeModal(false)}
        >
          <div className="absolute inset-0 bg-black/70" />
          <div 
            className="relative bg-[#0d0d0d] border border-pink-500/30 rounded-2xl p-5 w-80 shadow-2xl nodrag"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Settings2 size={14} className="text-pink-500" />
                ปรับขนาด Image
              </h3>
              <button 
                onClick={() => setShowSizeModal(false)} 
                className="p-1 hover:bg-white/10 rounded text-gray-500 hover:text-white"
              >
                <X size={14} />
              </button>
            </div>

            {/* Current Info */}
            <div className="mb-3 p-2 bg-white/5 rounded-lg text-[9px] text-gray-500">
              <p>ขนาดปัจจุบัน: <span className="text-white font-mono">{width}×{height}</span></p>
              {originalWidth > 0 && (
                <p>ขนาดต้นฉบับ: <span className="text-pink-400 font-mono">{originalWidth}×{originalHeight}</span></p>
              )}
            </div>

            {/* Preset Sizes */}
            <div className="space-y-2">
              <label className="block text-[9px] text-gray-500 uppercase tracking-widest">เลือกขนาด</label>
              
              {/* Standard Presets */}
              <div className="grid grid-cols-3 gap-1.5">
                <button onClick={() => applyPresetSize(100, 100)} className="p-2 text-[10px] bg-white/5 hover:bg-pink-600 rounded-lg border border-white/10 hover:border-pink-500 transition-all">
                  <Square size={12} className="mx-auto mb-1 text-gray-500" />
                  100×100
                </button>
                <button onClick={() => applyPresetSize(200, 200)} className="p-2 text-[10px] bg-white/5 hover:bg-pink-600 rounded-lg border border-white/10 hover:border-pink-500 transition-all">
                  <Square size={14} className="mx-auto mb-1 text-gray-500" />
                  200×200
                </button>
                <button onClick={() => applyPresetSize(300, 300)} className="p-2 text-[10px] bg-white/5 hover:bg-pink-600 rounded-lg border border-white/10 hover:border-pink-500 transition-all">
                  <Square size={16} className="mx-auto mb-1 text-gray-500" />
                  300×300
                </button>
              </div>

              {/* Aspect Ratio Presets */}
              {originalWidth > 0 && (
                <div className="grid grid-cols-2 gap-1.5 mt-2">
                  <button 
                    onClick={() => applyPresetSize(originalWidth, originalHeight)} 
                    className="p-2 text-[10px] bg-pink-900/30 hover:bg-pink-600 rounded-lg border border-pink-500/30 hover:border-pink-500 transition-all text-pink-300"
                  >
                    <Maximize size={12} className="mx-auto mb-1" />
                    Original ({originalWidth}×{originalHeight})
                  </button>
                  <button 
                    onClick={() => {
                      const s = getAspectSize(400);
                      applyPresetSize(s.w, s.h);
                    }} 
                    className="p-2 text-[10px] bg-white/5 hover:bg-pink-600 rounded-lg border border-white/10 hover:border-pink-500 transition-all"
                  >
                    <Maximize size={12} className="mx-auto mb-1 text-gray-500" />
                    Scale 400w
                  </button>
                </div>
              )}
              
              {/* HD Presets */}
              <div className="grid grid-cols-2 gap-1.5 mt-2">
                <button onClick={() => applyPresetSize(640, 360)} className="p-2 text-[10px] bg-white/5 hover:bg-pink-600 rounded-lg border border-white/10 hover:border-pink-500 transition-all">
                  SD (640×360)
                </button>
                <button onClick={() => applyPresetSize(1280, 720)} className="p-2 text-[10px] bg-white/5 hover:bg-pink-600 rounded-lg border border-white/10 hover:border-pink-500 transition-all">
                  HD (1280×720)
                </button>
              </div>
            </div>

            <p className="mt-3 text-[8px] text-gray-600 text-center">
              💡 หรือลากมุมขวาล่างของรูปเพื่อ resize
            </p>
          </div>
        </div>
      )}
    </>
  );
});

ImageNode.displayName = 'ImageNode';

export default ImageNode;
