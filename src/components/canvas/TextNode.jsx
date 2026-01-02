import React, { memo, useState, useRef, useEffect } from 'react';
import { Handle, Position } from 'reactflow';
import { StickyNote, Palette } from 'lucide-react';

/**
 * TextNode - Sticky note style text node for canvas
 * Supports inline editing and color customization
 * Uses updateNodeData callback from CanvasWorkspace
 */
const TextNode = memo(({ data, selected, id }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [localText, setLocalText] = useState(data.text || '');
  const textRef = useRef(null);

  // Sync local text with data.text when not editing
  useEffect(() => {
    if (!isEditing) {
      setLocalText(data.text || '');
    }
  }, [data.text, isEditing]);

  const colors = [
    { name: 'Yellow', value: '#fbbf24', bg: 'bg-yellow-500/20', border: 'border-yellow-500/50' },
    { name: 'Red', value: '#ef4444', bg: 'bg-red-500/20', border: 'border-red-500/50' },
    { name: 'Blue', value: '#3b82f6', bg: 'bg-blue-500/20', border: 'border-blue-500/50' },
    { name: 'Green', value: '#22c55e', bg: 'bg-green-500/20', border: 'border-green-500/50' },
    { name: 'Purple', value: '#a855f7', bg: 'bg-purple-500/20', border: 'border-purple-500/50' },
    { name: 'Pink', value: '#ec4899', bg: 'bg-pink-500/20', border: 'border-pink-500/50' },
    { name: 'Gray', value: '#6b7280', bg: 'bg-gray-500/20', border: 'border-gray-500/50' },
  ];

  const currentColor = colors.find(c => c.value === data.color) || colors[0];

  useEffect(() => {
    if (isEditing && textRef.current) {
      textRef.current.focus();
      // Set cursor at end
      const len = textRef.current.value.length;
      textRef.current.setSelectionRange(len, len);
    }
  }, [isEditing]);

  const handleDoubleClick = (e) => {
    e.stopPropagation();
    setIsEditing(true);
  };

  const handleBlur = () => {
    setIsEditing(false);
    // Save text using the injected updateNodeData function
    if (data.updateNodeData) {
      data.updateNodeData(id, { text: localText });
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setIsEditing(false);
      setLocalText(data.text || ''); // Revert on Escape
    }
    // Allow Enter for new lines - only Ctrl+Enter to submit
    if (e.key === 'Enter' && e.ctrlKey) {
      handleBlur();
    }
  };

  const handleColorChange = (newColor) => {
    if (data.updateNodeData) {
      data.updateNodeData(id, { color: newColor });
    }
    setShowColorPicker(false);
  };

  return (
    <div 
      className={`
        relative border-2 rounded-xl overflow-hidden shadow-xl
        min-w-[180px] max-w-[300px] transition-all duration-300
        ${currentColor.bg} ${currentColor.border}
        ${selected ? 'shadow-[0_0_20px_rgba(251,191,36,0.3)]' : ''}
      `}
      onDoubleClick={handleDoubleClick}
    >
      {/* Connection Handles */}
      <Handle
        type="target"
        position={Position.Top}
        className="!w-2 !h-2 !bg-white/50 !border-none"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-2 !h-2 !bg-white/50 !border-none"
      />
      <Handle
        type="target"
        position={Position.Left}
        id="left"
        className="!w-2 !h-2 !bg-white/50 !border-none"
      />
      <Handle
        type="source"
        position={Position.Right}
        id="right"
        className="!w-2 !h-2 !bg-white/50 !border-none"
      />

      {/* Header with color picker */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-white/10">
        <div className="flex items-center gap-1.5 text-white/50">
          <StickyNote size={12} />
          <span className="text-[8px] font-bold uppercase tracking-widest">Note</span>
        </div>
        
        <button 
          onClick={(e) => { e.stopPropagation(); setShowColorPicker(!showColorPicker); }}
          className="p-1 rounded hover:bg-white/10 transition-colors"
        >
          <Palette size={12} className="text-white/50" />
        </button>
      </div>

      {/* Color Picker Dropdown */}
      {showColorPicker && (
        <div className="absolute top-10 right-2 z-50 bg-[#1a1a1a] border border-white/10 rounded-lg p-2 flex gap-1 shadow-xl">
          {colors.map(color => (
            <button
              key={color.value}
              onClick={(e) => {
                e.stopPropagation();
                handleColorChange(color.value);
              }}
              className="w-5 h-5 rounded-full border-2 border-white/20 hover:scale-110 transition-transform"
              style={{ backgroundColor: color.value }}
              title={color.name}
            />
          ))}
        </div>
      )}

      {/* Content */}
      <div className="p-3">
        {isEditing ? (
          <textarea
            ref={textRef}
            value={localText}
            onChange={(e) => setLocalText(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="w-full min-h-[60px] bg-transparent text-sm text-white resize-none outline-none"
            placeholder="พิมพ์โน้ตที่นี่..."
          />
        ) : (
          <p 
            className="text-sm text-white/90 whitespace-pre-wrap min-h-[40px] cursor-text"
            onClick={handleDoubleClick}
          >
            {data.text || 'Double-click เพื่อแก้ไข...'}
          </p>
        )}
      </div>

      {/* Edit hint */}
      {isEditing && (
        <div className="px-3 pb-2 text-[8px] text-white/30">
          Ctrl+Enter เพื่อบันทึก | Esc เพื่อยกเลิก
        </div>
      )}
    </div>
  );
});

TextNode.displayName = 'TextNode';

export default TextNode;
