import React, { memo, useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { Image as ImageIcon, X, Upload, Settings2, Maximize, Minimize, Square, FolderSync, FolderUp, Database } from 'lucide-react';
import { showAlert } from '../../utils/dialogs';
import { requireIpcRenderer, resolveVaultUrl } from '../../utils/electronBridge';
import { useVaultStore } from '../../stores/useVaultStore';
import CanvasNodeResizer from './CanvasNodeResizer';
import CanvasNodeRotation from './CanvasNodeRotation';
import CanvasDirectionalHandles from './CanvasDirectionalHandles';

/**
 * Mounted lazily only when the Promote modal is open, so dozens of ImageNodes on a board
 * never subscribe to dbResearch or run folder-tree traversals during idle/pan/drag.
 */
const ImagePromoteModal = memo(({ src, nodeId, updateNodeData, onClose }) => {
  const dbResearch = useVaultStore((state) => state.dbResearch);
  const loadVault = useVaultStore((state) => state.loadVault);
  const [targetFolder, setTargetFolder] = useState('');

  const folderOptions = useMemo(() => {
    const folders = [{ path: '', label: 'Research Root (/)' }];
    const traverse = (nodes, prefix = '') => {
      (nodes || []).forEach((node) => {
        if (node.type === 'folder') {
          const currentPath = prefix ? `${prefix}/${node.name}` : node.name;
          folders.push({ path: currentPath, label: `/${currentPath}` });
          if (node.children) {
            traverse(node.children, currentPath);
          }
        }
      });
    };
    traverse(dbResearch);
    return folders;
  }, [dbResearch]);

  const handlePromote = async () => {
    if (!src || !src.startsWith('raven-asset://canvas/')) return;

    const cleanSrc = src.replace('raven-asset://canvas/', '');
    const parts = cleanSrc.split('/');
    if (parts.length < 2) {
      void showAlert({ title: 'เกิดข้อผิดพลาด', message: 'รูปแบบไฟล์ไม่ถูกต้อง', type: 'error' });
      return;
    }
    const canvasId = parts[0];
    const filename = parts.slice(1).join('/');

    try {
      const ipcRenderer = requireIpcRenderer();
      const res = await ipcRenderer.invoke('vault:promoteCanvasAsset', {
        canvasId,
        filename,
        targetFolder,
      });

      if (res && res.success) {
        if (updateNodeData) {
          updateNodeData(nodeId, { src: res.path });
        }
        onClose();
        await loadVault();
        void showAlert({
          title: 'สำเร็จ',
          message: 'โปรโมตรูปภาพเข้าคลังวิจัยเรียบร้อยแล้ว',
          type: 'info',
        });
      } else {
        void showAlert({
          title: 'โปรโมตไม่สำเร็จ',
          message: res.error || 'ไม่สามารถโปรโมตรูปภาพได้',
          type: 'error',
        });
      }
    } catch (err) {
      console.error('❌ Failed to promote canvas asset:', err);
      void showAlert({
        title: 'เกิดข้อผิดพลาด',
        message: err.message,
        type: 'error',
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/70" />
      <div
        className="relative bg-[#0d0d0d] border border-pink-500/30 rounded-2xl p-5 w-80 shadow-xl nodrag"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <FolderUp size={14} className="text-pink-500" />
            โปรโมตเข้าคลังวิจัย (Promote)
          </h3>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/10 rounded text-gray-500 hover:text-white"
          >
            <X size={14} />
          </button>
        </div>

        <div className="space-y-4">
          <p className="text-[10px] text-gray-400">
            ย้ายไฟล์จากแคช Canvas ไปยังโฟลเดอร์ข้อมูลวิจัยหลัก เพื่อเก็บถาวรและบันทึกในระบบ SQLite
          </p>

          <div>
            <label className="block text-[9px] text-gray-500 uppercase tracking-widest mb-1.5">
              เลือกโฟลเดอร์ปลายทาง
            </label>
            <select
              value={targetFolder}
              onChange={(e) => setTargetFolder(e.target.value)}
              className="w-full bg-[#151515] border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-pink-500/50"
            >
              {folderOptions.map((opt) => (
                <option key={opt.path} value={opt.path}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2 justify-end mt-4">
            <button
              onClick={onClose}
              className="px-3 py-1.5 text-xs text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
            >
              ยกเลิก
            </button>
            <button
              onClick={handlePromote}
              className="px-3 py-1.5 text-xs text-white bg-pink-600 hover:bg-pink-500 rounded-lg transition-colors flex items-center gap-1.5"
            >
              <Database size={12} />
              ยืนยันการโปรโมต
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

/**
 * ImageNode - Node for mood boarding with images
 * Supports drag-to-resize via corner handle
 * Uses 'nodrag' class to prevent ReactFlow from capturing resize events
 */
const ImageNode = memo(({ data, selected, id }) => {
  const fileInputRef = useRef(null);
  const containerRef = useRef(null);
  const sizeBadgeRef = useRef(null);
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [localLabel, setLocalLabel] = useState(data.label || '');
  
  // Size settings modal state
  const [showSizeModal, setShowSizeModal] = useState(false);
  const [showPromoteModal, setShowPromoteModal] = useState(false);
  const [imageLoadError, setImageLoadError] = useState(false);
  const resolvedSrc = useMemo(() => resolveVaultUrl(data.src), [data.src]);

  useEffect(() => {
    setImageLoadError(false);
  }, [resolvedSrc]);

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

  // Direct DOM preview during drag resize; commit once to ReactFlow state on resize end
  const handleNodeResizeLive = useCallback((_event, params) => {
    const w = Math.round(params.width);
    const h = Math.round(params.height);
    if (containerRef.current) {
      containerRef.current.style.width = `${w}px`;
      containerRef.current.style.height = `${h}px`;
    }
    if (sizeBadgeRef.current) {
      sizeBadgeRef.current.textContent = `${w}×${h}`;
    }
  }, []);

  const handleNodeResizeEnd = useCallback(
    (_event, params) => {
      if (!data.updateNodeData) return;
      data.updateNodeData(id, {
        width: Math.round(params.width),
        height: Math.round(params.height),
      });
    },
    [data, id]
  );

  const handleRotateCommit = useCallback(
    (deg) => data?.updateNodeData?.(id, { rotation: deg }),
    [data, id]
  );

  return (
    <>
      <div 
        ref={containerRef}
        className={`
          relative group/node bg-[#0d0d0d] border-2 rounded-xl overflow-visible shadow-md
          transition-colors duration-150
          ${selected 
            ? 'border-[#74948C] ring-2 ring-[#74948C]/40' 
            : 'border-white/10 hover:border-sky-400/75'
          }
        `}
        style={{
          width: `${width}px`,
          height: `${height}px`,
          transform: data?.rotation ? `rotate(${Number(data.rotation)}deg)` : undefined,
        }}
      >
        <CanvasNodeResizer
          isVisible={selected && !data?.locked}
          minWidth={80}
          minHeight={80}
          maxWidth={1200}
          maxHeight={1200}
          onResize={handleNodeResizeLive}
          onResizeEnd={handleNodeResizeEnd}
        />
        <CanvasNodeRotation
          isVisible={selected && !data?.locked}
          rotation={Number(data?.rotation) || 0}
          onRotate={handleRotateCommit}
        />

        {/* Connection Handles */}
        <CanvasDirectionalHandles
          targetClassName="!w-2.5 !h-2.5 !bg-[#74948C] !border-none"
          sourceClassName="!w-2.5 !h-2.5 !bg-[#578088] !border-none"
        />

        {data.src ? (
          /* Image Display */
          <div className="relative w-full h-full group overflow-hidden rounded-xl">
            {imageLoadError ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 p-3 text-center bg-black/40 text-gray-500">
                <ImageIcon size={22} className="text-rose-400/70" />
                <p className="text-[10px] font-semibold text-gray-300 truncate max-w-full">
                  {data.label || 'ไม่พบไฟล์รูปภาพ'}
                </p>
                <p className="text-[8px] text-gray-500">
                  กดเปลี่ยนรูปหรือลบการ์ดนี้แล้วลากมาวางใหม่
                </p>
              </div>
            ) : (
              <img 
                src={resolvedSrc} 
                alt={data.label || 'Mood Board Image'} 
                decoding="async"
                className="w-full h-full object-cover select-none cursor-grab active:cursor-grabbing"
                draggable={false}
                onError={() => setImageLoadError(true)}
              />
            )}
            
            {/* Action Buttons - Top Right */}
            <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              {data.src && data.src.startsWith('raven-asset://canvas/') && (
                <button
                  onClick={() => setShowPromoteModal(true)}
                  className="p-1 bg-blue-600/80 rounded hover:bg-blue-500 transition-colors nodrag"
                  title="โปรโมตเข้าคลังวิจัย (Promote to Research)"
                >
                  <FolderUp size={10} className="text-white" />
                </button>
              )}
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
            <div ref={sizeBadgeRef} className="absolute top-1 left-1 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity bg-black/70 px-1.5 py-0.5 rounded text-[8px] text-white/80 font-mono">
              {width}×{height}
            </div>

            {/* Label - Bottom */}
            <div 
              className={`absolute bottom-0 left-0 right-0 p-1.5 bg-gradient-to-t from-black/90 to-transparent ${isEditingLabel ? 'nodrag' : ''}`}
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

      {/* Promote to Research Modal (mounted lazily only when open) */}
      {showPromoteModal && (
        <ImagePromoteModal
          src={data.src}
          nodeId={id}
          updateNodeData={data.updateNodeData}
          onClose={() => setShowPromoteModal(false)}
        />
      )}
    </>
  );
});

ImageNode.displayName = 'ImageNode';

export default ImageNode;
