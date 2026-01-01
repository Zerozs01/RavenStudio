import React, { memo, useState, useRef, useEffect } from 'react';
import { Handle, Position } from 'reactflow';
import { Film, CheckCircle2, Circle, Clock, AlertCircle, Edit3 } from 'lucide-react';

/**
 * SceneNode - Node for representing scenes/chapters in the plot timeline
 * Supports inline editing of title, summary, and status
 */
const SceneNode = memo(({ data, selected, id }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [localTitle, setLocalTitle] = useState(data.title || 'New Scene');
  const [localSummary, setLocalSummary] = useState(data.summary || '');
  const [localStatus, setLocalStatus] = useState(data.status || 'draft');
  const titleRef = useRef(null);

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

  const handleDoubleClick = (e) => {
    e.stopPropagation();
    setIsEditing(true);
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

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setIsEditing(false);
      // Revert changes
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
          w-[200px] transition-all duration-300 cursor-pointer
          ${selected 
            ? 'border-amber-500 shadow-[0_0_30px_rgba(245,158,11,0.3)]' 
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
          
          {data.summary && (
            <p className="text-[10px] text-gray-500 line-clamp-3 italic">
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

        {/* Hint */}
        <div className="px-3 pb-2 text-[8px] text-amber-500/30">
          Double-click เพื่อแก้ไข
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
      className="relative bg-[#0d0d0d] border-2 border-amber-500 rounded-xl overflow-hidden shadow-2xl w-[280px] shadow-[0_0_30px_rgba(245,158,11,0.3)]"
      onKeyDown={handleKeyDown}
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
            className="w-full bg-black/50 border border-amber-900/30 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-amber-500 transition-colors"
            placeholder="Scene title..."
          />
        </div>

        {/* Summary */}
        <div>
          <label className="block text-[8px] text-amber-500/70 uppercase tracking-widest mb-1">Summary</label>
          <textarea
            value={localSummary}
            onChange={(e) => setLocalSummary(e.target.value)}
            className="w-full bg-black/50 border border-amber-900/30 rounded-lg px-3 py-2 text-[10px] text-white outline-none focus:border-amber-500 transition-colors resize-none h-16"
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
