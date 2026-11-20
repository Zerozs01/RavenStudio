import React, { memo, useState, useRef, useEffect } from 'react';
import { 
  Film, CheckCircle2, Circle, Clock, AlertCircle, Edit3, 
  Link2, Unlink, ExternalLink, FolderOpen
} from 'lucide-react';
import CanvasNodeResizer from './CanvasNodeResizer';
import CanvasDirectionalHandles from './CanvasDirectionalHandles';
import { useUIStore } from '../../stores';

/**
 * SceneNode - Node for representing scenes/chapters in the plot timeline
 * Supports inline editing, document linking, and navigation to editor
 * 
 * Features:
 * - Link to actual document (targetDocId)
 * - Double-click: Edit inline
 * - Ctrl+Double-click: Navigate to Editor (if linked)
 * - Visual indicator: Linked/Unlinked status
 */
const SCENE_STATUS_CONFIG = {
  'draft': { icon: <Circle size={10} />, color: 'text-gray-400 bg-gray-900/50', label: 'Draft' },
  'writing': { icon: <Clock size={10} />, color: 'text-[#CFB580] bg-[#CFB580]/15', label: 'Writing' },
  'revision': { icon: <AlertCircle size={10} />, color: 'text-[#CA7C4C] bg-[#CA7C4C]/20', label: 'Revision' },
  'done': { icon: <CheckCircle2 size={10} />, color: 'text-[#74948C] bg-[#74948C]/15', label: 'Done' }
};

const SceneNode = memo(({ data, selected, id }) => {
  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const isLight = canvasTheme === 'light';
  const [isEditing, setIsEditing] = useState(false);
  const [localTitle, setLocalTitle] = useState(data.title || 'New Scene');
  const [localSummary, setLocalSummary] = useState(data.summary || '');
  const [localStatus, setLocalStatus] = useState(data.status || 'draft');
  const titleRef = useRef(null);

  const isLinked = !!data.targetDocId;

  const currentStatus = SCENE_STATUS_CONFIG[localStatus] || SCENE_STATUS_CONFIG.draft;

  // Sync local state with data when not editing
  useEffect(() => {
    if (!isEditing) {
      setLocalTitle(data.title || 'New Scene');
      setLocalSummary(data.summary || '');
      setLocalStatus(data.status || 'draft');
    }
  }, [data.title, data.summary, data.status, isEditing]);

  useEffect(() => {
    if (isEditing && titleRef.current) {
      titleRef.current.focus();
      titleRef.current.select();
    }
  }, [isEditing]);

  // Handle double-click: Ctrl+DblClick = Navigate, DblClick = Edit
  const handleDoubleClick = (e) => {
    e.stopPropagation();
    
    // Ctrl+Double-click = Navigate to Editor
    if (e.ctrlKey && isLinked && data.onNavigateToScene) {
      data.onNavigateToScene(data.targetDocId, data.targetChapterIdx, data.targetSceneIdx);
      return;
    }
    
    // Normal double-click = Edit mode
    setIsEditing(true);
  };

  // Navigate button click
  const handleNavigate = (e) => {
    e.stopPropagation();
    if (isLinked && data.onNavigateToScene) {
      data.onNavigateToScene(data.targetDocId, data.targetChapterIdx, data.targetSceneIdx);
    }
  };

  const handleSave = () => {
    setIsEditing(false);
    if (data.updateNodeData) {
      data.updateNodeData(id, { 
        title: localTitle, 
        summary: localSummary,
        status: localStatus 
      });
    }
  };

  // Link a document to this scene node
  const handleLinkScene = (docId, chapterIdx, sceneIdx, scenePath) => {
    if (data.updateNodeData) {
      data.updateNodeData(id, {
        targetDocId: docId,
        targetChapterIdx: chapterIdx,
        targetSceneIdx: sceneIdx,
        linkedScenePath: scenePath, // For display: "Chapter 1 > Scene 2"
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

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setIsEditing(false);
      setLocalTitle(data.title || 'New Scene');
      setLocalSummary(data.summary || '');
      setLocalStatus(data.status || 'draft');
    }
    if (e.key === 'Enter' && e.ctrlKey) {
      handleSave();
    }
  };

  // View mode (not editing)
  if (!isEditing) {
    return (
      <div 
        className={`
          relative h-full w-full min-h-[190px] min-w-[220px] border-2 rounded-xl overflow-hidden shadow-2xl
          transition-all duration-300 cursor-pointer
          ${isLight ? 'bg-white text-slate-800' : 'bg-[#252526] text-white'}
          ${selected 
            ? 'border-[#CA7C4C] shadow-[0_0_30px_rgba(202,124,76,0.4)]' 
            : isLinked 
              ? 'border-[#CA7C4C]/50 hover:border-[#CA7C4C]/70'
              : isLight ? 'border-slate-200 hover:border-slate-400' : 'border-[#3c3c3c] hover:border-white/30'
          }
        `}
        onDoubleClick={handleDoubleClick}
      >
        <CanvasNodeResizer isVisible={selected} minWidth={220} minHeight={190} />

        {/* Connection Handles */}
        <CanvasDirectionalHandles
          targetClassName={`!w-3 !h-3 !bg-[#CA7C4C] !border-2 ${isLight ? '!border-white' : '!border-[#252526]'}`}
          sourceClassName={`!w-3 !h-3 !bg-[#CFB580] !border-2 ${isLight ? '!border-white' : '!border-[#252526]'}`}
        />

        {/* Header */}
        <div className={`flex items-center gap-2 px-3 py-2 border-b ${isLight ? 'bg-[#CA7C4C]/10 border-slate-200' : 'bg-[#CA7C4C]/15 border-white/5'}`}>
          <Film size={14} className="text-[#CA7C4C]" />
          <span className="text-[9px] font-black text-[#CA7C4C] uppercase tracking-widest">Scene</span>
          
          {/* Scene Number */}
          {data.number && (
            <span className="ml-auto text-[10px] font-mono text-[#CA7C4C]/70">#{data.number}</span>
          )}
          
          {/* Link Status Icon */}
          {isLinked ? (
            <Link2 size={10} className="text-[#CA7C4C]" title="Linked to document" />
          ) : (
            <Unlink size={10} className={isLight ? "text-slate-400" : "text-gray-500"} title="Not linked" />
          )}
          
          {/* Edit button */}
          <button 
            onClick={(e) => { e.stopPropagation(); setIsEditing(true); }}
            className={`p-1 rounded transition-colors ${isLight ? 'hover:bg-slate-200 text-[#CA7C4C]' : 'hover:bg-white/10 text-[#CA7C4C]/70 hover:text-[#CA7C4C]'}`}
          >
            <Edit3 size={10} />
          </button>
        </div>

        {/* Content */}
        <div className="p-3 space-y-2">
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
            <p className="text-[10px] text-gray-500 line-clamp-2 italic">
              {data.summary}
            </p>
          )}

          {/* Status Badge */}
          <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8px] font-bold uppercase ${currentStatus.color}`}>
            {currentStatus.icon}
            <span>{currentStatus.label}</span>
          </div>

          {/* Word Count */}
          {data.wordCount !== undefined && (
            <div className="text-[9px] text-gray-600 font-mono">
              {data.wordCount.toLocaleString()} words
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-3 pb-2 flex items-center justify-between">
          <span className="text-[8px] text-[#CA7C4C]/50">
            {isLinked ? 'Ctrl+DblClick to open' : 'Double-click to edit'}
          </span>
          
          {isLinked && (
            <button
              onClick={handleNavigate}
              className="flex items-center gap-1 text-[8px] text-[#CA7C4C] hover:text-white transition-colors"
              title="Open in Editor"
            >
              <ExternalLink size={10} />
              <span>Open</span>
            </button>
          )}
        </div>

        {/* Glow effect when selected */}
        {selected && (
          <div className="absolute inset-0 pointer-events-none border-2 border-[#CA7C4C]/50 rounded-xl animate-pulse" />
        )}
      </div>
    );
  }

  // Edit mode
  return (
    <div 
      className="relative h-full w-full min-h-[260px] min-w-[300px] bg-[#0d0d0d] border-2 border-[#CA7C4C] rounded-xl overflow-hidden shadow-2xl shadow-[0_0_30px_rgba(202,124,76,0.3)] nodrag nopan nowheel"
      onKeyDown={handleKeyDown}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <CanvasNodeResizer isVisible={selected} minWidth={300} minHeight={260} />

      {/* Connection Handles */}
      <CanvasDirectionalHandles
        targetClassName="!w-3 !h-3 !bg-[#CA7C4C] !border-2 !border-[#0d0d0d]"
        sourceClassName="!w-3 !h-3 !bg-[#CFB580] !border-2 !border-[#0d0d0d]"
      />

      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 bg-[#CA7C4C]/20 border-b border-[#CA7C4C]/30">
        <Film size={14} className="text-[#CA7C4C]" />
        <span className="text-[9px] font-black text-[#CA7C4C] uppercase tracking-widest">Edit Scene</span>
      </div>

      {/* Edit Form */}
      <div className="p-3 space-y-3">
        {/* Title */}
        <div>
          <label className="block text-[8px] text-[#CA7C4C]/80 uppercase tracking-widest mb-1">Title</label>
          <input
            ref={titleRef}
            type="text"
            value={localTitle}
            onChange={(e) => setLocalTitle(e.target.value)}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            onFocus={(e) => e.stopPropagation()}
            className="w-full bg-black/50 border border-[#CA7C4C]/30 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-[#CA7C4C] transition-colors nodrag"
            placeholder="Scene title..."
          />
        </div>

        {/* Summary */}
        <div>
          <label className="block text-[8px] text-[#CA7C4C]/80 uppercase tracking-widest mb-1">Summary</label>
          <textarea
            value={localSummary}
            onChange={(e) => setLocalSummary(e.target.value)}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            onFocus={(e) => e.stopPropagation()}
            className="w-full bg-black/50 border border-[#CA7C4C]/30 rounded-lg px-3 py-2 text-[10px] text-white outline-none focus:border-[#CA7C4C] transition-colors resize-none h-14 nodrag"
            placeholder="สรุปเนื้อหาของ Scene..."
          />
        </div>

        {/* Status */}
        <div>
          <label className="block text-[8px] text-[#CA7C4C]/80 uppercase tracking-widest mb-1">Status</label>
          <div className="flex gap-1">
            {Object.entries(SCENE_STATUS_CONFIG).map(([key, config]) => (
              <button
                key={key}
                onClick={() => setLocalStatus(key)}
                className={`flex items-center gap-1 px-2 py-1 rounded text-[8px] font-bold transition-colors ${
                  localStatus === key 
                    ? config.color + ' ring-1 ring-white/30'
                    : 'bg-white/5 text-gray-500 hover:text-white'
                }`}
              >
                {config.icon}
                <span>{config.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Link to Document Section */}
        <div className="border-t border-[#CA7C4C]/30 pt-3">
          <label className="block text-[8px] text-[#CA7C4C]/80 uppercase tracking-widest mb-2">
            Link to Document
          </label>
          
          {isLinked ? (
            <div className="flex items-center gap-2">
              <div className="flex-1 flex items-center gap-1 text-[10px] text-[#CA7C4C] bg-[#CA7C4C]/15 px-2 py-1.5 rounded-lg truncate">
                <Link2 size={12} />
                <span className="truncate">{data.linkedScenePath || 'Linked'}</span>
              </div>
              <button
                onClick={handleUnlink}
                className="p-1.5 bg-red-900/30 hover:bg-red-600 text-red-500 hover:text-white rounded-lg transition-colors"
                title="Unlink"
              >
                <Unlink size={12} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                if (data.onOpenScenePicker) {
                  data.onOpenScenePicker(id, handleLinkScene);
                }
              }}
              className="w-full flex items-center justify-center gap-2 py-2 bg-[#CA7C4C]/15 hover:bg-[#CA7C4C]/30 text-[#CA7C4C] hover:text-white text-[10px] font-bold rounded-lg transition-colors"
            >
              <FolderOpen size={12} />
              <span>เลือก Scene จาก Project</span>
            </button>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          <button
            onClick={() => {
              setIsEditing(false);
              setLocalTitle(data.title || 'New Scene');
              setLocalSummary(data.summary || '');
              setLocalStatus(data.status || 'draft');
            }}
            className="flex-1 py-2 text-[10px] font-bold text-gray-500 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 py-2 text-[10px] font-bold bg-[#CA7C4C] hover:bg-[#CA7C4C]/80 text-white rounded-lg transition-colors"
          >
            Save
          </button>
        </div>

        <div className="text-[8px] text-[#CA7C4C]/50 text-center">
          Ctrl+Enter เพื่อบันทึก | Esc เพื่อยกเลิก
        </div>
      </div>
    </div>
  );
});

SceneNode.displayName = 'SceneNode';

export default SceneNode;
