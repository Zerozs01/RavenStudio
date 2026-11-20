import React, { memo } from 'react';
import { User, Heart, Skull, Crown, Sparkles, Expand } from 'lucide-react';
import CanvasNodeResizer from './CanvasNodeResizer';
import CanvasDirectionalHandles from './CanvasDirectionalHandles';
import { useUIStore } from '../../stores';

/**
 * CharacterNode - Custom node for displaying character cards on canvas
 * Displays avatar, name, role, and status with connection handles
 * Double-click to open full profile modal
 */
const STATUS_COLORS = {
  alive: 'text-[#74948C] bg-[#74948C]/15',
  dead: 'text-[#864E3E] bg-[#864E3E]/20',
  broken: 'text-[#CFB580] bg-[#CFB580]/15',
  corrupted: 'text-[#CA7C4C] bg-[#CA7C4C]/20',
  unknown: 'text-gray-400 bg-gray-950/50'
};

const STATUS_ICONS = {
  alive: <Sparkles size={10} />,
  dead: <Skull size={10} />,
  broken: <Heart size={10} />,
  corrupted: <Crown size={10} />,
  unknown: null
};

const CharacterNode = memo(({ data, selected, id }) => {
  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const isLight = canvasTheme === 'light';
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
        relative flex h-full w-full min-h-[180px] min-w-[150px] flex-col
        border-2 rounded-2xl overflow-hidden shadow-2xl
        transition-all duration-300 cursor-pointer
        ${isLight ? 'bg-white text-slate-800' : 'bg-[#252526] text-white'}
        ${selected 
          ? 'border-[#578088] shadow-[0_0_30px_rgba(87,128,136,0.4)]' 
          : isLight ? 'border-slate-200 hover:border-slate-400' : 'border-[#3c3c3c] hover:border-white/30'
        }
      `}
      onDoubleClick={handleDoubleClick}
    >
      <CanvasNodeResizer isVisible={selected} minWidth={150} minHeight={180} />

      {/* Connection Handles */}
      <CanvasDirectionalHandles
        targetClassName={`!w-3 !h-3 !bg-[#578088] !border-2 ${isLight ? '!border-white' : '!border-[#252526]'}`}
        sourceClassName={`!w-3 !h-3 !bg-[#74948C] !border-2 ${isLight ? '!border-white' : '!border-[#252526]'}`}
      />

      {/* Avatar */}
      <div className="w-full min-h-[96px] flex-1 bg-gradient-to-br from-[#578088]/20 to-black overflow-hidden relative group">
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
              <Expand size={20} className="mx-auto text-[#578088] mb-1" />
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
        <div className={`mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8px] font-bold uppercase ${STATUS_COLORS[status] || STATUS_COLORS.alive}`}>
          {STATUS_ICONS[status]}
          <span>{status}</span>
        </div>
      </div>

      {/* Glow effect when selected */}
      {selected && (
        <div className="absolute inset-0 pointer-events-none border-2 border-[#578088]/50 rounded-2xl animate-pulse" />
      )}
    </div>
  );
});

CharacterNode.displayName = 'CharacterNode';

export default CharacterNode;
