import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';
import { User, Heart, Skull, Crown, Sparkles, Expand } from 'lucide-react';

/**
 * CharacterNode - Custom node for displaying character cards on canvas
 * Displays avatar, name, role, and status with connection handles
 * Double-click to open full profile modal
 */
const CharacterNode = memo(({ data, selected, id }) => {
  const statusColors = {
    alive: 'text-green-400 bg-green-950/50',
    dead: 'text-red-400 bg-red-950/50',
    broken: 'text-purple-400 bg-purple-950/50',
    corrupted: 'text-orange-400 bg-orange-950/50',
    unknown: 'text-gray-400 bg-gray-950/50'
  };

  const statusIcons = {
    alive: <Sparkles size={10} />,
    dead: <Skull size={10} />,
    broken: <Heart size={10} />,
    corrupted: <Crown size={10} />,
    unknown: null
  };

  const status = data.status || 'alive';

  // Handle double-click to open full profile
  const handleDoubleClick = (e) => {
    e.stopPropagation();
    if (data.onOpenProfile && data.refId) {
      data.onOpenProfile(data.refId, 'character');
    }
  };

  return (
    <div 
      className={`
        relative bg-[#0d0d0d] border-2 rounded-2xl overflow-hidden shadow-2xl
        min-w-[140px] transition-all duration-300 cursor-pointer
        ${selected 
          ? 'border-indigo-500 shadow-[0_0_30px_rgba(99,102,241,0.3)]' 
          : 'border-white/10 hover:border-white/30'
        }
      `}
      onDoubleClick={handleDoubleClick}
    >
      {/* Connection Handles */}
      <Handle
        type="target"
        position={Position.Top}
        className="!w-3 !h-3 !bg-indigo-500 !border-2 !border-[#0d0d0d]"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-3 !h-3 !bg-pink-500 !border-2 !border-[#0d0d0d]"
      />
      <Handle
        type="target"
        position={Position.Left}
        id="left"
        className="!w-3 !h-3 !bg-indigo-500 !border-2 !border-[#0d0d0d]"
      />
      <Handle
        type="source"
        position={Position.Right}
        id="right"
        className="!w-3 !h-3 !bg-pink-500 !border-2 !border-[#0d0d0d]"
      />

      {/* Avatar */}
      <div className="w-full aspect-square bg-gradient-to-br from-indigo-900/30 to-black overflow-hidden relative group">
        {data.avatar ? (
          <img 
            src={data.avatar} 
            alt={data.label} 
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <User size={48} className="text-gray-700" />
          </div>
        )}
        
        {/* Edit Overlay */}
        {data.refId && (
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <div className="text-center">
              <Expand size={20} className="mx-auto text-indigo-400 mb-1" />
              <span className="text-[8px] text-white/70">Double-click to edit</span>
            </div>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3 bg-gradient-to-t from-black to-transparent">
        <h4 className="text-sm font-black text-white truncate">{data.label || 'Unknown'}</h4>
        {data.role && (
          <p className="text-[9px] text-gray-500 uppercase tracking-widest truncate">{data.role}</p>
        )}
        
        {/* Status Badge */}
        <div className={`mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8px] font-bold uppercase ${statusColors[status]}`}>
          {statusIcons[status]}
          <span>{status}</span>
        </div>
      </div>

      {/* Glow effect when selected */}
      {selected && (
        <div className="absolute inset-0 pointer-events-none border-2 border-indigo-500/50 rounded-2xl animate-pulse" />
      )}
    </div>
  );
});

CharacterNode.displayName = 'CharacterNode';

export default CharacterNode;
