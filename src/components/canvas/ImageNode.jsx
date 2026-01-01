import React, { memo, useRef, useState } from 'react';
import { Handle, Position } from 'reactflow';
import { Image as ImageIcon, X, Upload, Edit3 } from 'lucide-react';

/**
 * ImageNode - Node for mood boarding with images
 * Uses updateNodeData callback from CanvasWorkspace
 */
const ImageNode = memo(({ data, selected, id }) => {
  const fileInputRef = useRef(null);
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [localLabel, setLocalLabel] = useState(data.label || '');

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('กรุณาเลือกไฟล์รูปภาพ');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      if (data.updateNodeData) {
        data.updateNodeData(id, { src: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleClearImage = (e) => {
    e.stopPropagation();
    if (data.updateNodeData) {
      data.updateNodeData(id, { src: '' });
    }
  };

  const handleLabelSave = () => {
    setIsEditingLabel(false);
    if (data.updateNodeData) {
      data.updateNodeData(id, { label: localLabel });
    }
  };

  return (
    <div 
      className={`
        relative bg-[#0d0d0d] border-2 rounded-2xl overflow-hidden shadow-2xl
        transition-all duration-300
        ${selected 
          ? 'border-pink-500 shadow-[0_0_30px_rgba(236,72,153,0.3)]' 
          : 'border-white/10 hover:border-white/30'
        }
      `}
    >
      {/* Connection Handles */}
      <Handle
        type="target"
        position={Position.Top}
        className="!w-2 !h-2 !bg-pink-500 !border-none"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-2 !h-2 !bg-pink-400 !border-none"
      />
      <Handle
        type="target"
        position={Position.Left}
        id="left"
        className="!w-2 !h-2 !bg-pink-500 !border-none"
      />
      <Handle
        type="source"
        position={Position.Right}
        id="right"
        className="!w-2 !h-2 !bg-pink-400 !border-none"
      />

      {data.src ? (
        /* Image Display */
        <div className="relative group">
          <img 
            src={data.src} 
            alt={data.label || 'Mood Board Image'} 
            className="max-w-[300px] max-h-[300px] object-contain"
            style={{ minWidth: '100px', minHeight: '100px' }}
          />
          
          {/* Action Buttons */}
          <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-1.5 bg-pink-600 rounded-full hover:bg-pink-500 transition-colors"
              title="เปลี่ยนรูป"
            >
              <Upload size={12} className="text-white" />
            </button>
            <button
              onClick={handleClearImage}
              className="p-1.5 bg-red-600 rounded-full hover:bg-red-500 transition-colors"
              title="ลบรูป"
            >
              <X size={12} className="text-white" />
            </button>
          </div>

          {/* Label */}
          <div 
            className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent cursor-pointer"
            onDoubleClick={() => setIsEditingLabel(true)}
          >
            {isEditingLabel ? (
              <input
                type="text"
                value={localLabel}
                onChange={(e) => setLocalLabel(e.target.value)}
                onBlur={handleLabelSave}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleLabelSave();
                  if (e.key === 'Escape') { setIsEditingLabel(false); setLocalLabel(data.label || ''); }
                }}
                className="w-full bg-transparent text-xs text-white outline-none border-b border-pink-500"
                placeholder="ใส่คำอธิบาย..."
                autoFocus
              />
            ) : (
              <p className="text-xs text-white/80 truncate">
                {data.label || <span className="text-white/30 italic">Double-click เพื่อใส่คำอธิบาย</span>}
              </p>
            )}
          </div>
        </div>
      ) : (
        /* Upload Placeholder */
        <div 
          className="w-[150px] h-[150px] flex flex-col items-center justify-center gap-3 cursor-pointer hover:bg-white/5 transition-colors"
          onClick={() => fileInputRef.current?.click()}
        >
          <ImageIcon size={32} className="text-gray-700" />
          <div className="flex items-center gap-1 text-[10px] text-gray-600">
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
        <div className="absolute inset-0 pointer-events-none border-2 border-pink-500/50 rounded-2xl animate-pulse" />
      )}
    </div>
  );
});

ImageNode.displayName = 'ImageNode';

export default ImageNode;
