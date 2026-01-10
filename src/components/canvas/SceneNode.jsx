import React, { memo, useState, useRef, useEffect } from 'react';
import { Handle, Position } from 'reactflow';
import { 
  Film, CheckCircle2, Circle, Clock, AlertCircle, Edit3, 
  Link2, Unlink, ExternalLink, FolderOpen, ChevronRight
} from 'lucide-react';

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
const SceneNode = memo(({ data, selected, id }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [showScenePicker, setShowScenePicker] = useState(false);
  const [localTitle, setLocalTitle] = useState(data.title || 'New Scene');
  const [localSummary, setLocalSummary] = useState(data.summary || '');
  const [localStatus, setLocalStatus] = useState(data.status || 'draft');
  const titleRef = useRef(null);

  const isLinked = !!data.targetDocId;

  const statusConfig = {
    'draft': { icon: <Circle size={10} />, color: 'text-gray-400 bg-gray-900/50', label: 'Draft' },
    'writing': { icon: <Clock size={10} />, color: 'text-yellow-400 bg-yellow-900/50', label: 'Writing' },
    'revision': { icon: <AlertCircle size={10} />, color: 'text-orange-400 bg-orange-900/50', label: 'Revision' },
    'done': { icon: <CheckCircle2 size={10} />, color: 'text-green-400 bg-green-900/50', label: 'Done' }
  };

  const currentStatus = statusConfig[localStatus] || statusConfig.draft;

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
    setShowScenePicker(false);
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
          relative bg-[#0d0d0d] border-2 rounded-xl overflow-hidden shadow-2xl
          w-[220px] transition-all duration-300 cursor-pointer
          ${selected 
            ? 'border-amber-500 shadow-[0_0_30px_rgba(245,158,11,0.3)]' 
            : isLinked 
              ? 'border-amber-700/50 hover:border-amber-500/70'
              : 'border-white/10 hover:border-white/30'
          }
        `}
        onDoubleClick={handleDoubleClick}
      >
        {/* Connection Handles */}
        <Handle
          type="target"
          position={Position.Left}
          className="!w-3 !h-3 !bg-amber-500 !border-2 !border-[#0d0d0d]"
        />
        <Handle
          type="source"
          position={Position.Right}
          className="!w-3 !h-3 !bg-amber-400 !border-2 !border-[#0d0d0d]"
        />

        {/* Header */}
        <div className="flex items-center gap-2 px-3 py-2 bg-amber-950/30 border-b border-white/5">
          <Film size={14} className="text-amber-500" />
          <span className="text-[9px] font-black text-amber-400 uppercase tracking-widest">Scene</span>
          
          {/* Scene Number */}
          {data.number && (
            <span className="ml-auto text-[10px] font-mono text-amber-500/50">#{data.number}</span>
          )}
          
          {/* Link Status Icon */}
          {isLinked ? (
            <Link2 size={10} className="text-amber-400" title="Linked to document" />
          ) : (
            <Unlink size={10} className="text-gray-600" title="Not linked" />
          )}
          
          {/* Edit button */}
          <button 
            onClick={(e) => { e.stopPropagation(); setIsEditing(true); }}
            className="p-1 rounded hover:bg-white/10 text-amber-500/50 hover:text-amber-400 transition-colors"
          >
            <Edit3 size={10} />
          </button>
        </div>

        {/* Content */}
        <div className="p-3 space-y-2">
          <h4 className="text-sm font-bold text-white line-clamp-2">
            {data.title || 'Untitled Scene'}
          </h4>
          
          {/* Linked Path */}
          {data.linkedScenePath && (
            <div className="flex items-center gap-1 text-[9px] text-amber-400/70 bg-amber-950/30 px-2 py-1 rounded">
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
          <span className="text-[8px] text-amber-500/30">
            {isLinked ? 'Ctrl+DblClick to open' : 'Double-click to edit'}
          </span>
          
          {isLinked && (
            <button
              onClick={handleNavigate}
              className="flex items-center gap-1 text-[8px] text-amber-400 hover:text-amber-300 transition-colors"
              title="Open in Editor"
            >
              <ExternalLink size={10} />
              <span>Open</span>
            </button>
          )}
        </div>

        {/* Glow effect when selected */}
        {selected && (
          <div className="absolute inset-0 pointer-events-none border-2 border-amber-500/50 rounded-xl animate-pulse" />
        )}
      </div>
    );
  }

  // Edit mode
  return (
    <div 
      className="relative bg-[#0d0d0d] border-2 border-amber-500 rounded-xl overflow-hidden shadow-2xl w-[300px] shadow-[0_0_30px_rgba(245,158,11,0.3)] nodrag nopan nowheel"
      onKeyDown={handleKeyDown}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {/* Connection Handles */}
      <Handle
        type="target"
        position={Position.Left}
        className="!w-3 !h-3 !bg-amber-500 !border-2 !border-[#0d0d0d]"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!w-3 !h-3 !bg-amber-400 !border-2 !border-[#0d0d0d]"
      />

      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 bg-amber-950/50 border-b border-amber-900/30">
        <Film size={14} className="text-amber-500" />
        <span className="text-[9px] font-black text-amber-400 uppercase tracking-widest">Edit Scene</span>
      </div>

      {/* Edit Form */}
      <div className="p-3 space-y-3">
        {/* Title */}
        <div>
          <label className="block text-[8px] text-amber-500/70 uppercase tracking-widest mb-1">Title</label>
          <input
            ref={titleRef}
            type="text"
            value={localTitle}
            onChange={(e) => setLocalTitle(e.target.value)}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            onFocus={(e) => e.stopPropagation()}
            className="w-full bg-black/50 border border-amber-900/30 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-amber-500 transition-colors nodrag"
            placeholder="Scene title..."
          />
        </div>

        {/* Summary */}
        <div>
          <label className="block text-[8px] text-amber-500/70 uppercase tracking-widest mb-1">Summary</label>
          <textarea
            value={localSummary}
            onChange={(e) => setLocalSummary(e.target.value)}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            onFocus={(e) => e.stopPropagation()}
            className="w-full bg-black/50 border border-amber-900/30 rounded-lg px-3 py-2 text-[10px] text-white outline-none focus:border-amber-500 transition-colors resize-none h-14 nodrag"
            placeholder="สรุปเนื้อหาของ Scene..."
          />
        </div>

        {/* Status */}
        <div>
          <label className="block text-[8px] text-amber-500/70 uppercase tracking-widest mb-1">Status</label>
          <div className="flex gap-1">
            {Object.entries(statusConfig).map(([key, config]) => (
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
        <div className="border-t border-amber-900/30 pt-3">
          <label className="block text-[8px] text-amber-500/70 uppercase tracking-widest mb-2">
            Link to Document
          </label>
          
          {isLinked ? (
            <div className="flex items-center gap-2">
              <div className="flex-1 flex items-center gap-1 text-[10px] text-amber-400 bg-amber-950/30 px-2 py-1.5 rounded-lg truncate">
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
              className="w-full flex items-center justify-center gap-2 py-2 bg-amber-900/30 hover:bg-amber-800/50 text-amber-500 hover:text-amber-400 text-[10px] font-bold rounded-lg transition-colors"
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
            className="flex-1 py-2 text-[10px] font-bold bg-amber-600 hover:bg-amber-500 text-white rounded-lg transition-colors"
          >
            Save
          </button>
        </div>

        <div className="text-[8px] text-amber-500/30 text-center">
          Ctrl+Enter เพื่อบันทึก | Esc เพื่อยกเลิก
        </div>
      </div>
    </div>
  );
});

SceneNode.displayName = 'SceneNode';

export default SceneNode;
