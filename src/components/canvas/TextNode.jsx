import React, { memo, useState, useRef, useEffect, useCallback } from 'react';
import { StickyNote } from 'lucide-react';
import CanvasNodeResizer from './CanvasNodeResizer';
import CanvasNodeRotation from './CanvasNodeRotation';
import CanvasDirectionalHandles from './CanvasDirectionalHandles';
import CanvasTextFloatingToolbar from './CanvasTextFloatingToolbar';
import { resolveCanvasFontSizePx } from '../../constants/writerFonts';
import { useUIStore } from '../../stores';

/**
 * TextNode - Unified node for pure Text Boxes (shape='text'), Basic Shapes, and Sticky Notes (shape='note').
 * - Text Boxes render cleanly with NO header bar and a Canva-style floating typography toolbar when selected.
 * - Shapes render cleanly with NO default "Type here..." placeholder unless the user explicitly types into them.
 */
const ShapeBackground = memo(({ shape, color, linePoints, strokeWidth = 3, nodeId, borderRadius = 0 }) => {
  const fill = color;
  const stroke = 'rgba(0, 0, 0, 0.25)';

  switch (shape) {
    case 'line': {
      const lp = linePoints || { x1: 4, y1: 50, x2: 96, y2: 50 };
      return (
        <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
          <line
            x1={lp.x1}
            y1={lp.y1}
            x2={lp.x2}
            y2={lp.y2}
            stroke={fill}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    }
    case 'arrow': {
      const lp = linePoints || { x1: 4, y1: 50, x2: 94, y2: 50 };
      const markerId = `canvas-arrow-${nodeId}`;
      return (
        <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs>
            <marker
              id={markerId}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill={fill} />
            </marker>
          </defs>
          <line
            x1={lp.x1}
            y1={lp.y1}
            x2={lp.x2}
            y2={lp.y2}
            stroke={fill}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            markerEnd={`url(#${markerId})`}
          />
        </svg>
      );
    }
    case 'circle':
      return (
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
          <ellipse cx="50" cy="50" rx="46" ry="46" fill={fill} stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case 'triangle':
      return (
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
          <polygon points="50,4 96,94 4,94" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'hexagon':
      return (
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
          <polygon points="50,4 94,28 94,72 50,96 6,72 6,28" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'callout':
      return (
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="M 4,4 H 96 V 74 H 45 L 30,94 L 30,74 H 4 Z" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'square':
    default:
      return (
        <div
          className="absolute inset-0 pointer-events-none shadow-sm"
          style={{
            backgroundColor: fill,
            border: `1px solid ${stroke}`,
            borderRadius: borderRadius ? `${borderRadius}px` : undefined,
          }}
        />
      );
  }
});

const NOTE_STYLE_BY_COLOR = {
  '#CFB580': { bg: 'bg-[#CFB580]/15', border: 'border-[#CFB580]/50' },
  '#578088': { bg: 'bg-[#578088]/15', border: 'border-[#578088]/50' },
  '#74948C': { bg: 'bg-[#74948C]/15', border: 'border-[#74948C]/50' },
  '#864E3E': { bg: 'bg-[#864E3E]/20', border: 'border-[#864E3E]/50' },
  '#CA7C4C': { bg: 'bg-[#CA7C4C]/20', border: 'border-[#CA7C4C]/50' },
  '#6b7280': { bg: 'bg-gray-500/15', border: 'border-gray-500/40' },
};

const TextNode = memo(({ data, selected, id }) => {
  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const isLight = canvasTheme === 'light';

  const [isEditing, setIsEditing] = useState(false);
  const [localText, setLocalText] = useState(data.text || '');
  const textRef = useRef(null);
  const nodeContainerRef = useRef(null);
  const resizeStartRef = useRef(null);

  useEffect(() => {
    if (!isEditing) {
      setLocalText(data.text || '');
    }
  }, [data.text, isEditing]);

  const shape = data.shape || 'note';
  const isTextBox = shape === 'text';
  const isNoteCard = shape === 'note';
  const isLineShape = shape === 'line' || shape === 'arrow';
  const isCustomShape = !isTextBox && !isNoteCard;
  const rawShapeColor = data.fillColor || data.color;
  const isAutoShapeColor = !rawShapeColor || rawShapeColor === 'auto';
  const shapeColor = isAutoShapeColor ? (isLight ? '#404040' : '#ffffff') : rawShapeColor;
  const noteColorStyle = NOTE_STYLE_BY_COLOR[data.color] || NOTE_STYLE_BY_COLOR['#CFB580'];

  const fontFamily = data.fontFamily ?? (isTextBox ? 'Sarabun' : '');
  const fontSizePx = resolveCanvasFontSizePx(data, isTextBox ? 18 : 14);
  const fontWeight = data.fontWeight || (isCustomShape ? 'bold' : 'normal');
  const customTextColor = data.textColor || undefined;
  const rotation = Number(data?.rotation) || 0;
  const flipX = Boolean(data?.flipX);
  const flipY = Boolean(data?.flipY);
  const borderRadius = Number(data?.borderRadius) || 0;
  const opacity = data?.opacity ?? 1;
  const isLocked = Boolean(data?.locked);

  useEffect(() => {
    if (isEditing && textRef.current) {
      textRef.current.focus();
      const len = textRef.current.value.length;
      textRef.current.setSelectionRange(len, len);
    }
  }, [isEditing]);

  const handleDoubleClick = useCallback((e) => {
    e.stopPropagation();
    setIsEditing(true);
  }, []);

  const handleBlur = useCallback(() => {
    setIsEditing(false);
    if (data.updateNodeData) {
      data.updateNodeData(id, { text: localText });
    }
  }, [data, id, localText]);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Escape') {
        setIsEditing(false);
        setLocalText(data.text || '');
      }
      if (e.key === 'Enter' && e.ctrlKey) {
        handleBlur();
      }
    },
    [data.text, handleBlur]
  );

  const handleFontFamilyChange = useCallback(
    (nextFont) => data.updateNodeData?.(id, { fontFamily: nextFont }),
    [data, id]
  );

  const handleFontSizePxChange = useCallback(
    (nextSize) => data.updateNodeData?.(id, { fontSizePx: nextSize }),
    [data, id]
  );

  const handleTextColorChange = useCallback(
    (nextColor) => data.updateNodeData?.(id, { textColor: nextColor }),
    [data, id]
  );

  const handleToggleBold = useCallback(() => {
    const isCurrentlyBold = fontWeight === 'bold' || Number(fontWeight) >= 700;
    data.updateNodeData?.(id, { fontWeight: isCurrentlyBold ? 'normal' : 'bold' });
  }, [data, id, fontWeight]);

  const handleShapeColorChange = useCallback(
    (nextColor) => data.updateNodeData?.(id, { color: nextColor, fillColor: nextColor }),
    [data, id]
  );

  const handleRotateCommit = useCallback(
    (deg) => data?.updateNodeData?.(id, { rotation: deg }),
    [data, id]
  );

  const handleResizeStart = (_, params) => {
    const startWidth = params?.width || nodeContainerRef.current?.offsetWidth || 180;
    const startHeight = params?.height || nodeContainerRef.current?.offsetHeight || 120;
    resizeStartRef.current = {
      startWidth,
      startHeight,
      startFontSizePx: fontSizePx,
      lastEmittedFontSizePx: fontSizePx,
    };
  };

  const handleResize = (_, params) => {
    const start = resizeStartRef.current;
    if (!start || !data?.updateNodeData || !params) return;

    const dw = Math.abs(params.width - start.startWidth);
    const dh = Math.abs(params.height - start.startHeight);

    // Canva-style: scale text size proportionally ONLY when both width and height change (corner drag)
    if (dw > 1 && dh > 1 && start.startWidth > 0 && start.startHeight > 0) {
      const scale = Math.sqrt((params.width / start.startWidth) * (params.height / start.startHeight));
      const nextFontSizePx = Math.min(160, Math.max(8, Math.round(start.startFontSizePx * scale)));
      if (nextFontSizePx !== start.lastEmittedFontSizePx) {
        start.lastEmittedFontSizePx = nextFontSizePx;
        data.updateNodeData(id, { fontSizePx: nextFontSizePx });
      }
    }
  };

  const handleResizeEnd = () => {
    resizeStartRef.current = null;
  };

  const textStyle = {
    fontFamily: fontFamily || undefined,
    fontSize: `${fontSizePx}px`,
    fontWeight: fontWeight === 'bold' || Number(fontWeight) >= 700 ? 700 : 400,
    color: customTextColor,
    lineHeight: 1.35,
  };

  const hasText = typeof data.text === 'string' && data.text.trim().length > 0;
  const showFloatingToolbar = selected && !isLocked;

  return (
    <div
      ref={nodeContainerRef}
      className={`
        relative h-full w-full group group/node overflow-visible
        transition-colors duration-150
        ${isLineShape ? 'min-h-[24px] min-w-[24px]' : isTextBox ? 'min-h-[40px] min-w-[80px] bg-transparent cursor-grab active:cursor-grabbing' : 'min-h-[100px] min-w-[120px]'}
        ${isNoteCard ? `border-2 rounded-xl ${noteColorStyle.bg} ${noteColorStyle.border}` : ''}
        ${isTextBox
          ? selected
            ? 'border border-sky-400/70 rounded'
            : `border border-dashed border-transparent rounded ${isLight ? 'hover:border-slate-400/50' : 'hover:border-white/25'}`
          : selected
            ? 'ring-2 ring-sky-400/70'
            : 'hover:ring-1 hover:ring-sky-400/75'
        }
      `}
      style={{
        transform: [
          rotation ? `rotate(${rotation}deg)` : '',
          flipX || flipY ? `scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})` : '',
        ]
          .filter(Boolean)
          .join(' ') || undefined,
        borderRadius: isNoteCard && data?.borderRadius !== undefined ? `${borderRadius}px` : undefined,
        opacity,
      }}
      onDoubleClick={isLineShape ? undefined : handleDoubleClick}
    >
      <CanvasNodeResizer
        isVisible={selected && !isLocked}
        minWidth={isLineShape ? 24 : isTextBox ? 60 : 80}
        minHeight={isLineShape ? 24 : isTextBox ? 32 : 60}
        onResizeStart={isLineShape ? undefined : handleResizeStart}
        onResize={isLineShape ? undefined : handleResize}
        onResizeEnd={isLineShape ? undefined : handleResizeEnd}
      />
      <CanvasNodeRotation
        isVisible={selected && !isLocked}
        rotation={rotation}
        onRotate={handleRotateCommit}
      />

      {/* Canva-style Floating Toolbar (mounted only when selected) */}
      {showFloatingToolbar && (
        <CanvasTextFloatingToolbar
          isLight={isLight}
          isCustomShape={isCustomShape}
          showTypography={!isLineShape && (!isCustomShape || isEditing || hasText)}
          fontFamily={fontFamily}
          fontSizePx={fontSizePx}
          fontWeight={fontWeight}
          textColor={customTextColor}
          shapeColor={shapeColor}
          onChangeFontFamily={handleFontFamilyChange}
          onChangeFontSizePx={handleFontSizePxChange}
          onChangeTextColor={handleTextColorChange}
          onToggleBold={handleToggleBold}
          onChangeShapeColor={handleShapeColorChange}
        />
      )}

      {/* Connection Handles */}
      <CanvasDirectionalHandles
        targetClassName="!w-2 !h-2 !bg-white/50 !border-none"
        sourceClassName="!w-2 !h-2 !bg-white/50 !border-none"
      />

      {/* Shape Background layer */}
      {isCustomShape && (
        <ShapeBackground
          shape={shape}
          color={shapeColor}
          linePoints={data.linePoints}
          strokeWidth={data.strokeWidth || 3}
          nodeId={id}
          borderRadius={borderRadius}
        />
      )}

      {/* Header ONLY for Sticky Note Cards (NEVER on Text Box or Shapes) */}
      {isNoteCard && (
        <div className="flex items-center justify-between px-3 py-2 border-b border-white/10 relative z-10">
          <div className="flex items-center gap-1.5 text-white/50">
            <StickyNote size={12} />
            <span className="text-[8px] font-bold uppercase tracking-widest">Note</span>
          </div>
        </div>
      )}

      {/* Content */}
      <div
        className={`
          w-full h-full flex flex-col justify-center items-center text-center
          ${isCustomShape ? 'absolute inset-0 p-4' : isTextBox ? 'px-2 py-1' : 'p-3'}
        `}
      >
        {isEditing ? (
          <textarea
            ref={textRef}
            value={localText}
            onChange={(e) => setLocalText(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            style={textStyle}
            className={`w-full h-full bg-transparent resize-none outline-none text-center flex items-center justify-center min-h-[28px] nodrag ${
              isTextBox
                ? isLight
                  ? 'text-slate-900 placeholder:text-slate-400'
                  : 'text-white placeholder:text-white/40'
                : isCustomShape
                ? isAutoShapeColor && !isLight
                  ? 'text-zinc-900 placeholder:text-zinc-500'
                  : 'text-white placeholder:text-white/60'
                : isLight
                ? 'text-slate-900 placeholder:text-slate-500'
                : 'text-white placeholder:text-gray-400'
            }`}
            placeholder={isCustomShape ? '' : 'พิมพ์ข้อความ...'}
          />
        ) : isCustomShape ? (
          hasText ? (
            <p
              style={textStyle}
              className={`whitespace-pre-wrap text-center w-full break-words pointer-events-none ${
                isAutoShapeColor && !isLight ? 'text-zinc-900' : 'text-white'
              }`}
            >
              {data.text}
            </p>
          ) : null
        ) : (
          <p
            style={textStyle}
            className={`whitespace-pre-wrap cursor-grab active:cursor-grabbing text-center w-full break-words select-none ${
              isTextBox
                ? hasText
                  ? isLight
                    ? 'text-slate-900'
                    : 'text-white'
                  : isLight
                  ? 'text-slate-900/35'
                  : 'text-white/35'
                : isLight
                ? 'text-slate-900'
                : 'text-white/90'
            }`}
          >
            {hasText ? data.text : isTextBox ? 'Text' : 'Type here...'}
          </p>
        )}
      </div>

      {/* Edit hint for Sticky Note */}
      {isEditing && isNoteCard && (
        <div className="px-3 pb-2 text-[8px] text-white/30 relative z-10">
          Ctrl+Enter เพื่อบันทึก | Esc เพื่อยกเลิก
        </div>
      )}
    </div>
  );
});

TextNode.displayName = 'TextNode';

export default TextNode;
