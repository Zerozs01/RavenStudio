import React, { memo, useState, useRef, useEffect } from 'react';
import { StickyNote, Palette } from 'lucide-react';
import CanvasNodeResizer from './CanvasNodeResizer';
import CanvasDirectionalHandles from './CanvasDirectionalHandles';
import { useUIStore } from '../../stores';

/**
 * TextNode - Sticky note style text node for canvas
 * Supports inline editing and color customization
 * Uses updateNodeData callback from CanvasWorkspace
 */
const ShapeBackground = ({ shape, color }) => {
  const fill = color; // 100% solid opacity fill by default (Canva style)
  const stroke = 'rgba(0, 0, 0, 0.25)';

  switch (shape) {
    case 'circle':
      return (
        <svg className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-md" viewBox="0 0 100 100" preserveAspectRatio="none">
          <ellipse cx="50" cy="50" rx="46" ry="46" fill={fill} stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case 'triangle':
      return (
        <svg className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-md" viewBox="0 0 100 100" preserveAspectRatio="none">
          <polygon points="50,4 96,94 4,94" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'hexagon':
      return (
        <svg className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-md" viewBox="0 0 100 100" preserveAspectRatio="none">
          <polygon points="50,4 94,28 94,72 50,96 6,72 6,28" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'callout':
      return (
        <svg className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-md" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="M 4,4 H 96 V 74 H 45 L 30,94 L 30,74 H 4 Z" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'square':
    default:
      return (
        <svg className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-md" viewBox="0 0 100 100" preserveAspectRatio="none">
          <rect x="2" y="2" width="96" height="96" rx="10" ry="10" fill={fill} stroke={stroke} strokeWidth="2" />
        </svg>
      );
  }
};

const TEXT_NODE_COLORS = [
  { name: 'French Beige', value: '#CFB580', bg: 'bg-[#CFB580]/15', border: 'border-[#CFB580]/50' },
  { name: 'Steel Teal', value: '#578088', bg: 'bg-[#578088]/15', border: 'border-[#578088]/50' },
  { name: 'Dolphin Gray', value: '#74948C', bg: 'bg-[#74948C]/15', border: 'border-[#74948C]/50' },
  { name: 'Milk Chocolate', value: '#864E3E', bg: 'bg-[#864E3E]/20', border: 'border-[#864E3E]/50' },
  { name: 'Copper Red', value: '#CA7C4C', bg: 'bg-[#CA7C4C]/20', border: 'border-[#CA7C4C]/50' },
  { name: 'Muted Gray', value: '#6b7280', bg: 'bg-gray-500/15', border: 'border-gray-500/40' },
];

const TEXT_NODE_FONT_SIZES = [
  { label: 'XS', value: 'text-xs' },
  { label: 'SM', value: 'text-sm' },
  { label: 'MD', value: 'text-base' },
  { label: 'LG', value: 'text-lg' },
  { label: 'XL', value: 'text-xl' }
];

const TextNode = memo(({ data, selected, id }) => {
  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const isLight = canvasTheme === 'light';

  const [isEditing, setIsEditing] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showSizePicker, setShowSizePicker] = useState(false);
  const [localText, setLocalText] = useState(data.text || '');
  const textRef = useRef(null);

  // Sync local text with data.text when not editing
  useEffect(() => {
    if (!isEditing) {
      setLocalText(data.text || '');
    }
  }, [data.text, isEditing]);

  const currentColor = TEXT_NODE_COLORS.find(c => c.value === data.color) || TEXT_NODE_COLORS[0];
  const currentFontSize = data.fontSize || 'text-sm';
  const shape = data.shape || 'square';
  const isCustomShape = Boolean(data.shape && data.shape !== 'note');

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

  const handleFontSizeChange = (newSize) => {
    if (data.updateNodeData) {
      data.updateNodeData(id, { fontSize: newSize });
    }
    setShowSizePicker(false);
  };

  return (
    <div 
      className={`
        relative h-full w-full min-h-[120px] min-w-[180px] group overflow-visible
        transition-all duration-300
        ${isCustomShape ? '' : `border-2 rounded-xl ${currentColor.bg} ${currentColor.border}`}
        ${selected ? 'shadow-[0_0_25px_rgba(207,181,128,0.35)]' : ''}
      `}
      onDoubleClick={handleDoubleClick}
    >
      <CanvasNodeResizer isVisible={selected} minWidth={180} minHeight={120} />

      {/* Connection Handles */}
      <CanvasDirectionalHandles
        targetClassName="!w-2 !h-2 !bg-white/50 !border-none"
        sourceClassName="!w-2 !h-2 !bg-white/50 !border-none"
      />

      {/* Shape Background layer */}
      {isCustomShape && <ShapeBackground shape={shape} color={currentColor.value} />}

      {/* Header overlay for Note (Original Note only) */}
      {!isCustomShape && (
        <div className="flex items-center justify-between px-3 py-2 border-b border-white/10 relative z-10">
          <div className="flex items-center gap-1.5 text-white/50">
            <StickyNote size={12} />
            <span className="text-[8px] font-bold uppercase tracking-widest">Note</span>
          </div>
          
          <div className="flex items-center gap-1">
            <button 
              onClick={(e) => { e.stopPropagation(); setShowSizePicker(!showSizePicker); setShowColorPicker(false); }}
              className="p-1 rounded hover:bg-white/10 transition-colors flex items-center justify-center min-w-[16px] h-[18px]"
              title="ขนาดตัวอักษร"
            >
              <span className="text-[10px] font-bold text-white/50 hover:text-white">A</span>
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); setShowColorPicker(!showColorPicker); setShowSizePicker(false); }}
              className="p-1 rounded hover:bg-white/10 transition-colors"
              title="เปลี่ยนสี"
            >
              <Palette size={12} className="text-white/50" />
            </button>
          </div>
        </div>
      )}

      {/* Floating Toolbar on Hover for Custom Shapes */}
      {isCustomShape && (
        <div className="absolute -top-7 right-0 z-10 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <button 
            onClick={(e) => { e.stopPropagation(); setShowSizePicker(!showSizePicker); setShowColorPicker(false); }}
            className="p-1 rounded bg-[#161618] border border-white/10 hover:bg-[#252528] text-white/70 transition-colors shadow-lg cursor-pointer flex items-center justify-center min-w-[16px] h-[18px]"
            title="ขนาดตัวอักษร"
          >
            <span className="text-[9px] font-black">A</span>
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); setShowColorPicker(!showColorPicker); setShowSizePicker(false); }}
            className="p-1 rounded bg-[#161618] border border-white/10 hover:bg-[#252528] text-white/70 transition-colors shadow-lg cursor-pointer"
            title="เปลี่ยนสี"
          >
            <Palette size={10} />
          </button>
        </div>
      )}

      {/* Color Picker Dropdown */}
      {showColorPicker && (
        <div className="absolute -top-10 left-0 z-50 bg-[#1a1a1a] border border-white/10 rounded-lg p-2 flex gap-1 shadow-xl nodrag">
          {TEXT_NODE_COLORS.map(color => (
            <button
              key={color.value}
              onClick={(e) => {
                e.stopPropagation();
                handleColorChange(color.value);
              }}
              className="w-5 h-5 rounded-full border-2 border-white/20 hover:scale-110 transition-transform cursor-pointer"
              style={{ backgroundColor: color.value }}
              title={color.name}
            />
          ))}
        </div>
      )}

      {/* Font Size Picker Dropdown */}
      {showSizePicker && (
        <div className="absolute -top-10 left-0 z-50 bg-[#1a1a1a] border border-white/10 rounded-lg p-1 flex gap-1 shadow-xl nodrag">
          {TEXT_NODE_FONT_SIZES.map(size => (
            <button
              key={size.value}
              onClick={(e) => {
                e.stopPropagation();
                handleFontSizeChange(size.value);
              }}
              className={`px-2 py-1 text-[10px] font-bold rounded cursor-pointer transition-colors ${
                currentFontSize === size.value 
                  ? 'bg-indigo-600 text-white' 
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {size.label}
            </button>
          ))}
        </div>
      )}

      {/* Content */}
      <div className={`
        w-full h-full flex flex-col justify-center items-center text-center
        ${isCustomShape ? 'absolute inset-0 pt-6 pb-6 pl-8 pr-8' : 'p-3'}
      `}>
        {isEditing ? (
          <textarea
            ref={textRef}
            value={localText}
            onChange={(e) => setLocalText(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className={`w-full h-full bg-transparent resize-none outline-none text-center flex items-center justify-center min-h-[40px] nodrag ${isCustomShape ? 'text-white font-bold placeholder:text-white/80 drop-shadow' : (isLight ? 'text-slate-900 placeholder:text-slate-500' : 'text-white placeholder:text-gray-400')} ${currentFontSize}`}
            placeholder="พิมพ์โน้ตที่นี่..."
          />
        ) : (
          <p 
            className={`whitespace-pre-wrap cursor-text text-center w-full break-words select-text ${isCustomShape ? 'text-white font-bold drop-shadow' : (isLight ? 'text-slate-900 font-medium' : 'text-white/90')} ${currentFontSize}`}
            onClick={handleDoubleClick}
          >
            {data.text || (isCustomShape ? `Double-click เพื่อพิมพ์ข้อความ...` : 'Double-click เพื่อแก้ไข...')}
          </p>
        )}
      </div>

      {/* Edit hint */}
      {isEditing && !isCustomShape && (
        <div className="px-3 pb-2 text-[8px] text-white/30 relative z-10">
          Ctrl+Enter เพื่อบันทึก | Esc เพื่อยกเลิก
        </div>
      )}
    </div>
  );
});

TextNode.displayName = 'TextNode';

export default TextNode;
