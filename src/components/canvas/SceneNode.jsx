import React, { memo, useState, useRef, useEffect, useCallback } from 'react';
import { useStoreApi } from 'reactflow';
import { 
  Film, CheckCircle2, Circle, Clock, AlertCircle, Settings, 
  Link2, Unlink, ExternalLink, FolderOpen, X, GripHorizontal
} from 'lucide-react';
import CanvasNodeResizer from './CanvasNodeResizer';
import CanvasNodeRotation from './CanvasNodeRotation';
import CanvasDirectionalHandles from './CanvasDirectionalHandles';
import CanvasColorPalettePopover from './CanvasColorPalettePopover';
import { useUIStore } from '../../stores';
import { SCENE_METRIC_DEFINITIONS, normalizeSceneMetrics } from '../../utils/sceneMetadata';

/**
 * SceneNode - Node for representing scenes/chapters in the plot timeline
 * Supports inline Google-Doc-style writing, floating draggable settings, document linking, and navigation
 */
const SCENE_STATUS_CONFIG = {
  'draft': { icon: <Circle size={10} />, color: 'text-gray-400 bg-gray-900/50', label: 'Draft' },
  'todo': { icon: <Circle size={10} />, color: 'text-gray-400 bg-gray-900/50', label: 'Todo' },
  'writing': { icon: <Clock size={10} />, color: 'text-[#CFB580] bg-[#CFB580]/15', label: 'Writing' },
  'in_progress': { icon: <Clock size={10} />, color: 'text-[#CFB580] bg-[#CFB580]/15', label: 'In Progress' },
  'first_draft': { icon: <Clock size={10} />, color: 'text-sky-400 bg-sky-500/15', label: 'First Draft' },
  'revision': { icon: <AlertCircle size={10} />, color: 'text-[#CA7C4C] bg-[#CA7C4C]/20', label: 'Revision' },
  'revised_draft': { icon: <AlertCircle size={10} />, color: 'text-[#CA7C4C] bg-[#CA7C4C]/20', label: 'Revised Draft' },
  'final_draft': { icon: <CheckCircle2 size={10} />, color: 'text-indigo-400 bg-indigo-500/15', label: 'Final Draft' },
  'done': { icon: <CheckCircle2 size={10} />, color: 'text-[#74948C] bg-[#74948C]/15', label: 'Done' }
};

const SceneNode = memo(({ data, selected, id }) => {
  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const isLight = canvasTheme === 'light';
  const reactFlowStore = useStoreApi();
  const [isInlineWriting, setIsInlineWriting] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isColorMenuOpen, setIsColorMenuOpen] = useState(false);
  const [popupOffset, setPopupOffset] = useState({ x: 0, y: 0 });
  const rotation = Number(data?.rotation) || 0;
  const isLocked = Boolean(data?.locked);
  const accentColor = /^#[0-9a-fA-F]{6}$/.test(data?.color || '') ? data.color : '#CA7C4C';
  const [localTitle, setLocalTitle] = useState(data.title || 'New Scene');
  const [localSummary, setLocalSummary] = useState(data.summary || '');
  const [localStatus, setLocalStatus] = useState(data.status || 'draft');
  const [localTargetWords, setLocalTargetWords] = useState(Number(data.targetWords) || 1000);
  const [localMetrics, setLocalMetrics] = useState(() => normalizeSceneMetrics(data.metrics));
  const inlineBodyRef = useRef(null);
  const inlineContainerRef = useRef(null);
  const titleRef = useRef(null);
  const colorMenuRef = useRef(null);
  const popupDragRef = useRef({ active: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  useEffect(() => {
    if (!isColorMenuOpen) return undefined;
    const handleOutside = (e) => {
      if (colorMenuRef.current && !colorMenuRef.current.contains(e.target)) {
        setIsColorMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [isColorMenuOpen]);

  const isLinked = !!data.targetDocId;

  const currentStatus = SCENE_STATUS_CONFIG[localStatus] || SCENE_STATUS_CONFIG.draft;

  // Sync local state with data when not editing
  useEffect(() => {
    if (!isInlineWriting && !isSettingsOpen) {
      setLocalTitle(data.title || 'New Scene');
      setLocalSummary(data.summary || '');
      setLocalStatus(data.status || 'draft');
      setLocalTargetWords(Number(data.targetWords) || 1000);
      setLocalMetrics(normalizeSceneMetrics(data.metrics));
    }
  }, [data.title, data.summary, data.status, data.targetWords, data.metrics, isInlineWriting, isSettingsOpen]);

  useEffect(() => {
    if (isInlineWriting && inlineBodyRef.current) {
      inlineBodyRef.current.focus();
      const len = inlineBodyRef.current.value.length;
      inlineBodyRef.current.setSelectionRange(len, len);
    }
  }, [isInlineWriting]);

  useEffect(() => {
    if (isSettingsOpen && titleRef.current) {
      titleRef.current.focus();
    }
  }, [isSettingsOpen]);

  // Handle double-click: Ctrl+DblClick = Navigate, DblClick = Inline Google-Doc-style writing
  const handleDoubleClick = (e) => {
    e.stopPropagation();

    // Ctrl+Double-click = Navigate to Editor
    if (e.ctrlKey && isLinked && data.onNavigateToScene) {
      data.onNavigateToScene(data.targetDocId, data.targetChapterIdx, data.targetSceneIdx);
      return;
    }

    // Normal double-click = Inline writing directly inside card
    if (!isSettingsOpen) {
      setIsInlineWriting(true);
    }
  };

  // Navigate button click
  const handleNavigate = (e) => {
    e.stopPropagation();
    if (isLinked && data.onNavigateToScene) {
      data.onNavigateToScene(data.targetDocId, data.targetChapterIdx, data.targetSceneIdx);
    }
  };

  const commitInlineWriting = useCallback(() => {
    setIsInlineWriting(false);
    if (data.updateNodeData) {
      data.updateNodeData(id, {
        title: localTitle,
        summary: localSummary,
      });
    }
  }, [data, id, localTitle, localSummary]);

  const handleSaveSettings = () => {
    setIsSettingsOpen(false);
    if (data.updateNodeData) {
      data.updateNodeData(id, {
        title: localTitle,
        summary: localSummary,
        status: localStatus,
        targetWords: Math.max(1, Number(localTargetWords) || 1000),
        metrics: localMetrics,
      });
    }
  };

  const handleCancelSettings = () => {
    setIsSettingsOpen(false);
    setLocalTitle(data.title || 'New Scene');
    setLocalSummary(data.summary || '');
    setLocalStatus(data.status || 'draft');
    setLocalTargetWords(Number(data.targetWords) || 1000);
    setLocalMetrics(normalizeSceneMetrics(data.metrics));
  };

  const handlePopupHeaderPointerDown = (e) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    popupDragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: popupOffset.x,
      originY: popupOffset.y,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePopupHeaderPointerMove = (e) => {
    if (!popupDragRef.current.active) return;
    e.stopPropagation();
    const scale = reactFlowStore.getState().transform?.[2] || 1;
    const dx = (e.clientX - popupDragRef.current.startX) / scale;
    const dy = (e.clientY - popupDragRef.current.startY) / scale;
    setPopupOffset({
      x: Math.round(popupDragRef.current.originX + dx),
      y: Math.round(popupDragRef.current.originY + dy),
    });
  };

  const handlePopupHeaderPointerUp = (e) => {
    if (!popupDragRef.current.active) return;
    e.stopPropagation();
    popupDragRef.current.active = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  // Link a document to this scene node
  const handleLinkScene = (docId, chapterIdx, sceneIdx, scenePath) => {
    if (data.updateNodeData) {
      data.updateNodeData(id, {
        targetDocId: docId,
        targetChapterIdx: chapterIdx,
        targetSceneIdx: sceneIdx,
        linkedScenePath: scenePath,
      });
    }
  };

  // Unlink document
  const handleUnlink = (e) => {
    e.stopPropagation();
    if (data.updateNodeData) {
      data.updateNodeData(id, {
        targetDocId: null,
        targetChapterIdx: null,
        targetSceneIdx: null,
        linkedScenePath: null,
      });
    }
  };

  const handleSettingsKeyDown = (e) => {
    if (e.key === 'Escape') {
      handleCancelSettings();
    }
    if (e.key === 'Enter' && e.ctrlKey) {
      handleSaveSettings();
    }
  };

  const currentTextCount =
    data.wordCount !== undefined
      ? Number(data.wordCount) || 0
      : String((isInlineWriting ? localSummary : data.summary) || '').trim().length;
  const targetTextCount = Number(data.targetWords) || 1000;

  return (
    <div
      ref={inlineContainerRef}
      className={`
        relative group/node h-full w-full min-h-[190px] min-w-[220px] border-2 rounded-xl overflow-visible shadow-md
        transition-colors duration-150 cursor-pointer
        ${isLight ? 'bg-white text-slate-800' : 'bg-[#252526] text-white'}
        ${selected
          ? 'ring-2'
          : isLight ? 'border-slate-200 hover:border-sky-400/75' : 'border-[#3c3c3c] hover:border-sky-400/75'
        }
      `}
      style={{
        transform: rotation ? `rotate(${rotation}deg)` : undefined,
        borderColor: selected ? accentColor : isLinked ? `${accentColor}80` : undefined,
        boxShadow: selected ? `0 0 0 2px ${accentColor}55` : undefined,
      }}
      onDoubleClick={handleDoubleClick}
    >
      <CanvasNodeResizer isVisible={selected && !isLocked} minWidth={220} minHeight={190} />
      <CanvasNodeRotation
        isVisible={selected && !isLocked}
        rotation={rotation}
        onRotate={(deg) => data?.updateNodeData?.(id, { rotation: deg })}
      />

      {/* Connection Handles */}
      <CanvasDirectionalHandles
        targetClassName={`!w-3 !h-3 !bg-[#CA7C4C] !border-2 ${isLight ? '!border-white' : '!border-[#252526]'}`}
        sourceClassName={`!w-3 !h-3 !bg-[#CFB580] !border-2 ${isLight ? '!border-white' : '!border-[#252526]'}`}
      />

      <div className="w-full h-full flex flex-col rounded-xl overflow-hidden">
        {/* Header */}
        <div
          className={`flex items-center gap-2 px-3 py-2 border-b shrink-0 ${isLight ? 'border-slate-200' : 'border-white/5'}`}
          style={{ backgroundColor: `${accentColor}${isLight ? '1a' : '26'}` }}
        >
          <div
            ref={colorMenuRef}
            className="relative nodrag nopan shrink-0"
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsColorMenuOpen((prev) => !prev);
              }}
              className="p-0.5 rounded hover:bg-white/10 transition-colors cursor-pointer flex items-center justify-center"
              title="คลิกเพื่อเปลี่ยนสีกล่อง Scene"
              aria-label="Change Scene card color"
            >
              <Film size={14} style={{ color: accentColor }} />
            </button>

            {isColorMenuOpen && (
              <CanvasColorPalettePopover
                activeColor={accentColor}
                isLight={isLight}
                onSelectColor={(hex) => {
                  data?.updateNodeData?.(id, { color: hex });
                }}
                align="left"
              />
            )}
          </div>
          <span className="text-[9px] font-black uppercase tracking-widest" style={{ color: accentColor }}>
            Scene
          </span>
          {data.isTimelineClone && (
            <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 text-[8px] font-bold uppercase tracking-wider">
              Timeline
            </span>
          )}

          {/* Scene Number */}
          {data.number && (
            <span className="ml-auto text-[10px] font-mono opacity-75" style={{ color: accentColor }}>#{data.number}</span>
          )}

          {/* Link Status Icon */}
          {isLinked ? (
            <Link2 size={10} style={{ color: accentColor }} title="Linked to document" />
          ) : (
            <Unlink size={10} className={isLight ? "text-slate-400" : "text-gray-500"} title="Not linked" />
          )}

          {/* Settings button (opens floating Edit Scene popup) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (isInlineWriting) commitInlineWriting();
              setPopupOffset({ x: 0, y: 0 });
              setIsSettingsOpen((prev) => !prev);
            }}
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className={`p-1 rounded transition-colors cursor-pointer nodrag ${isLight ? 'hover:bg-slate-200' : 'hover:bg-white/10'}`}
            style={{ color: accentColor }}
            title="Scene Settings"
            aria-label="Scene Settings"
          >
            <Settings size={11} />
          </button>
        </div>

        {/* Body (Normal view vs Google-Doc-style Inline Writing) */}
        {isInlineWriting ? (
          <div
            className="flex-1 flex flex-col p-3 gap-1.5 min-h-0 nodrag nopan nowheel cursor-text"
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onBlur={(e) => {
              if (!inlineContainerRef.current?.contains(e.relatedTarget)) {
                commitInlineWriting();
              }
            }}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Escape' || (e.key === 'Enter' && e.ctrlKey)) {
                e.preventDefault();
                commitInlineWriting();
              }
            }}
          >
            <input
              type="text"
              value={localTitle}
              onChange={(e) => setLocalTitle(e.target.value)}
              placeholder="Scene title..."
              className={`w-full bg-transparent text-sm font-bold outline-none border-b border-transparent focus:border-[#CA7C4C]/50 pb-0.5 ${
                isLight ? 'text-slate-900 placeholder:text-slate-400' : 'text-white placeholder:text-gray-600'
              }`}
            />
            {data.linkedScenePath && (
              <div className="flex items-center gap-1 text-[9px] text-[#CA7C4C] bg-[#CA7C4C]/10 px-2 py-0.5 rounded shrink-0">
                <FolderOpen size={10} />
                <span className="truncate">{data.linkedScenePath}</span>
              </div>
            )}
            <textarea
              ref={inlineBodyRef}
              value={localSummary}
              onChange={(e) => setLocalSummary(e.target.value)}
              placeholder="พิมพ์เนื้อหาหรือโน้ตย่อของฉากนี้..."
              className={`flex-1 w-full bg-transparent text-[11px] leading-relaxed outline-none resize-none custom-scrollbar ${
                isLight ? 'text-slate-700 placeholder:text-slate-400' : 'text-gray-200 placeholder:text-gray-600'
              }`}
            />
          </div>
        ) : (
          <div className="flex-1 p-3 space-y-2 min-h-0 overflow-hidden">
            <h4 className={`text-sm font-bold line-clamp-2 ${isLight ? 'text-slate-900' : 'text-white'}`}>
              {data.title || 'Untitled Scene'}
            </h4>

            {/* Linked Path */}
            {data.linkedScenePath && (
              <div className="flex items-center gap-1 text-[9px] text-[#CA7C4C] bg-[#CA7C4C]/10 px-2 py-1 rounded">
                <FolderOpen size={10} />
                <span className="truncate">{data.linkedScenePath}</span>
              </div>
            )}

            {data.summary && (
              <p className={`text-[10px] line-clamp-4 whitespace-pre-wrap leading-relaxed ${isLight ? 'text-slate-600' : 'text-gray-400'}`}>
                {data.summary}
              </p>
            )}
          </div>
        )}

        {/* Scene Metrics Badges (shown only on Timeline clones) */}
        {Boolean(data.isTimelineClone) && (
          <div className="px-3 pb-2 flex items-center gap-1 shrink-0">
            {SCENE_METRIC_DEFINITIONS.map((metric) => {
              const val = normalizeSceneMetrics(data.metrics)[metric.key];
              return (
                <div
                  key={metric.key}
                  className="flex-1 flex flex-col items-center justify-center rounded-md py-0.5 border"
                  style={{
                    borderColor: `${metric.color}40`,
                    backgroundColor: `${metric.color}18`,
                  }}
                  title={`${metric.label}: ${val}/5`}
                >
                  <span
                    className="text-[8px] font-black leading-none"
                    style={{ color: metric.color }}
                  >
                    {metric.badge}
                  </span>
                  <span
                    className={`text-[9px] font-bold leading-tight ${
                      isLight ? 'text-slate-800' : 'text-gray-100'
                    }`}
                  >
                    {val}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer with <hr> divider: Left = Current / Target, Right = Status + Open */}
        <div className="mt-auto shrink-0">
          <hr className={isLight ? 'border-slate-200 mx-3' : 'border-white/10 mx-3'} />
          <div className="px-3 py-2 flex items-center justify-between gap-2">
            <span className={`text-[10px] font-mono ${isLight ? 'text-slate-500' : 'text-gray-400'}`}>
              {currentTextCount.toLocaleString()} / {targetTextCount.toLocaleString()}
            </span>

            <div className="flex items-center gap-1.5">
              {isLinked && (
                <button
                  type="button"
                  onClick={handleNavigate}
                  onMouseDown={(e) => e.stopPropagation()}
                  className="flex items-center gap-1 text-[9px] text-[#CA7C4C] hover:text-white transition-colors nodrag"
                  title="Open in Editor"
                >
                  <ExternalLink size={10} />
                  <span>Open</span>
                </button>
              )}

              <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8px] font-bold uppercase ${currentStatus.color}`}>
                {currentStatus.icon}
                <span>{currentStatus.label}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Selection border */}
      {selected && (
        <div className="absolute inset-0 pointer-events-none border-2 border-[#CA7C4C]/60 rounded-xl" />
      )}

      {/* Draggable Floating Edit Scene Settings Popup */}
      {isSettingsOpen && (
        <div
          className="absolute top-0 left-0 z-[90] w-[360px] bg-[#0d0d0d] border-2 border-[#CA7C4C] rounded-xl overflow-hidden shadow-2xl shadow-[0_0_30px_rgba(202,124,76,0.3)] nodrag nopan nowheel cursor-default"
          style={{
            transform: `translate3d(${popupOffset.x}px, ${popupOffset.y}px, 0)`,
          }}
          onKeyDown={handleSettingsKeyDown}
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
        >
          {/* Draggable Header + Inline Single-Row Status Toggle List */}
          <div
            onPointerDown={handlePopupHeaderPointerDown}
            onPointerMove={handlePopupHeaderPointerMove}
            onPointerUp={handlePopupHeaderPointerUp}
            onPointerCancel={handlePopupHeaderPointerUp}
            className="flex items-center justify-between gap-2 px-3 py-2 bg-[#CA7C4C]/20 border-b border-[#CA7C4C]/30 cursor-grab active:cursor-grabbing select-none"
            title="ลากเพื่อย้ายตำแหน่งหน้าต่าง"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <GripHorizontal size={13} className="text-[#CA7C4C]/70 shrink-0" />
              <Film size={13} className="text-[#CA7C4C] shrink-0" />
              <span className="text-[10px] font-black text-[#CA7C4C] uppercase tracking-widest truncate">
                Edit Scene
              </span>
            </div>

            <div
              className="flex items-center gap-1.5 shrink-0"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <select
                value={localStatus}
                onChange={(e) => setLocalStatus(e.target.value)}
                className="bg-[#141416] text-[10px] font-bold text-gray-100 border border-[#CA7C4C]/40 rounded-md px-2 py-1 outline-none cursor-pointer hover:border-[#CA7C4C]"
                aria-label="Scene Status"
              >
                {Object.entries(SCENE_STATUS_CONFIG).map(([key, config]) => (
                  <option key={key} value={key}>
                    {config.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleCancelSettings}
                className="p-1 rounded-md text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                title="Close"
                aria-label="Close Scene Settings"
              >
                <X size={13} />
              </button>
            </div>
          </div>

          {/* Popup Body */}
          <div className="p-3.5 space-y-3">
            {/* Title & Target */}
            <div className="grid grid-cols-[1fr_84px] gap-2">
              <div>
                <label className="block text-[8px] text-[#CA7C4C]/80 uppercase tracking-widest mb-1">
                  Title
                </label>
                <input
                  ref={titleRef}
                  type="text"
                  value={localTitle}
                  onChange={(e) => setLocalTitle(e.target.value)}
                  className="w-full bg-black/50 border border-[#CA7C4C]/30 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#CA7C4C] transition-colors"
                  placeholder="Scene title..."
                />
              </div>
              <div>
                <label className="block text-[8px] text-[#CA7C4C]/80 uppercase tracking-widest mb-1">
                  Target
                </label>
                <input
                  type="number"
                  min={1}
                  value={localTargetWords}
                  onChange={(e) => setLocalTargetWords(e.target.value)}
                  className="w-full bg-black/50 border border-[#CA7C4C]/30 rounded-lg px-2 py-1.5 text-xs text-white text-right font-mono outline-none focus:border-[#CA7C4C] transition-colors"
                />
              </div>
            </div>

            {/* Summary */}
            <div>
              <label className="block text-[8px] text-[#CA7C4C]/80 uppercase tracking-widest mb-1">
                Summary
              </label>
              <textarea
                value={localSummary}
                onChange={(e) => setLocalSummary(e.target.value)}
                className="w-full bg-black/50 border border-[#CA7C4C]/30 rounded-lg px-2.5 py-2 text-[11px] text-white outline-none focus:border-[#CA7C4C] transition-colors resize-none h-20 custom-scrollbar"
                placeholder="สรุปเนื้อหาของ Scene..."
              />
            </div>

            {/* Scene Metrics (0-5) */}
            <div className="border-t border-[#CA7C4C]/30 pt-2.5">
              <label className="block text-[8px] text-[#CA7C4C]/80 uppercase tracking-widest mb-1.5">
                Scene Metrics (0–5)
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {SCENE_METRIC_DEFINITIONS.map((metric) => (
                  <div key={metric.key} className="flex flex-col items-center gap-1">
                    <span
                      className="text-[9px] font-black uppercase"
                      style={{ color: metric.color }}
                      title={metric.label}
                    >
                      {metric.badge}
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={5}
                      value={localMetrics[metric.key] ?? 0}
                      onChange={(e) => {
                        const clamped = Math.max(0, Math.min(5, Number(e.target.value) || 0));
                        setLocalMetrics((prev) => ({ ...prev, [metric.key]: clamped }));
                      }}
                      className="w-full bg-black/50 border border-[#CA7C4C]/30 rounded-md px-1 py-1 text-center text-[11px] font-mono text-white outline-none focus:border-[#CA7C4C]"
                      aria-label={metric.label}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Link to Document Section */}
            <div className="border-t border-[#CA7C4C]/30 pt-2.5">
              <label className="block text-[8px] text-[#CA7C4C]/80 uppercase tracking-widest mb-1.5">
                Link to Document
              </label>

              {isLinked ? (
                <div className="flex items-center gap-2">
                  <div className="flex-1 flex items-center gap-1.5 text-[10px] text-[#CA7C4C] bg-[#CA7C4C]/15 px-2.5 py-1.5 rounded-lg truncate">
                    <Link2 size={12} className="shrink-0" />
                    <span className="truncate">{data.linkedScenePath || 'Linked'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleUnlink}
                    className="p-1.5 bg-red-900/30 hover:bg-red-600 text-red-500 hover:text-white rounded-lg transition-colors cursor-pointer"
                    title="Unlink"
                  >
                    <Unlink size={12} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (data.onOpenScenePicker) {
                      data.onOpenScenePicker(id, handleLinkScene);
                    }
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2 bg-[#CA7C4C]/15 hover:bg-[#CA7C4C]/30 text-[#CA7C4C] hover:text-white text-[10px] font-bold rounded-lg transition-colors cursor-pointer"
                >
                  <FolderOpen size={12} />
                  <span>เลือก Scene จาก Project</span>
                </button>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={handleCancelSettings}
                className="flex-1 py-1.5 text-[10px] font-bold text-gray-500 hover:text-white hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSettings}
                className="flex-1 py-1.5 text-[10px] font-bold bg-[#CA7C4C] hover:bg-[#CA7C4C]/80 text-white rounded-lg transition-colors cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

SceneNode.displayName = 'SceneNode';

export default SceneNode;
