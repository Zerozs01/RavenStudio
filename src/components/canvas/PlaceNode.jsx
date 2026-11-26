import React, { memo } from 'react';
import { MapPin, Lock, Unlock, Eye, Expand } from 'lucide-react';
import CanvasNodeResizer from './CanvasNodeResizer';
import CanvasNodeRotation from './CanvasNodeRotation';
import CanvasDirectionalHandles from './CanvasDirectionalHandles';
import { useUIStore } from '../../stores';

/**
 * PlaceNode - Custom node for displaying place/location cards on canvas
 * Double-click to open full profile modal
 */
const PLACE_TYPE_COLORS = {
  'Public': 'text-[#74948C] bg-[#74948C]/15',
  'Private': 'text-[#578088] bg-[#578088]/15',
  'Secluded': 'text-[#CFB580] bg-[#CFB580]/15',
  'Forbidden': 'text-[#CA7C4C] bg-[#CA7C4C]/20'
};

const PLACE_TYPE_ICONS = {
  'Public': <Unlock size={10} />,
  'Private': <Lock size={10} />,
  'Secluded': <Eye size={10} />,
  'Forbidden': <Lock size={10} />
};

const PlaceNode = memo(({ data, selected, id }) => {
  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const isLight = canvasTheme === 'light';
  const type = data.type || 'Public';
  const rotation = Number(data?.rotation) || 0;
  const isLocked = Boolean(data?.locked);

  // Handle double-click to open full profile
  const handleDoubleClick = (e) => {
    e.stopPropagation();
    if (data.onOpenProfile && data.refId) {
      data.onOpenProfile(data.refId, 'place');
    }
  };

  return (
    <div 
      className={`
        relative group/node flex h-full w-full min-h-[170px] min-w-[160px] flex-col
        border-2 rounded-2xl overflow-visible shadow-md
        transition-colors duration-150 cursor-pointer
        ${isLight ? 'bg-white text-slate-800' : 'bg-[#252526] text-white'}
        ${selected 
          ? 'border-[#864E3E] ring-2 ring-[#864E3E]/40' 
          : isLight ? 'border-slate-200 hover:border-sky-400/75' : 'border-[#3c3c3c] hover:border-sky-400/75'
        }
      `}
      style={{ transform: rotation ? `rotate(${rotation}deg)` : undefined }}
      onDoubleClick={handleDoubleClick}
    >
      <CanvasNodeResizer isVisible={selected && !isLocked} minWidth={160} minHeight={170} />
      <CanvasNodeRotation
        isVisible={selected && !isLocked}
        rotation={rotation}
        onRotate={(deg) => data?.updateNodeData?.(id, { rotation: deg })}
      />

      {/* Connection Handles */}
      <CanvasDirectionalHandles
        targetClassName={`!w-3 !h-3 !bg-[#864E3E] !border-2 ${isLight ? '!border-white' : '!border-[#252526]'}`}
        sourceClassName={`!w-3 !h-3 !bg-[#CA7C4C] !border-2 ${isLight ? '!border-white' : '!border-[#252526]'}`}
      />

      <div className="w-full h-full flex flex-col rounded-2xl overflow-hidden">

      {/* Cover Image */}
      <div className="w-full min-h-[84px] flex-1 bg-gradient-to-br from-[#864E3E]/25 to-black overflow-hidden relative group">
        {data.cover ? (
          <img 
            src={data.cover} 
            alt={data.label} 
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover opacity-70"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <MapPin size={32} className="text-gray-700" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
        
        {/* Edit Overlay */}
        {data.refId && (
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <div className="text-center">
              <Expand size={16} className="mx-auto text-[#864E3E] mb-1" />
              <span className="text-[8px] text-white/70">Double-click to edit</span>
            </div>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3">
        <h4 className="text-sm font-black text-white truncate">{data.label || 'Unknown Place'}</h4>
        
        {/* Type Badge */}
        <div className={`mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8px] font-bold uppercase ${PLACE_TYPE_COLORS[type] || PLACE_TYPE_COLORS['Public']}`}>
          {PLACE_TYPE_ICONS[type]}
          <span>{type}</span>
        </div>
      </div>
      </div>

      {/* Selection border (static to avoid continuous GPU repaint) */}
      {selected && (
        <div className="absolute inset-0 pointer-events-none border-2 border-[#864E3E]/60 rounded-2xl" />
      )}
    </div>
  );
});

PlaceNode.displayName = 'PlaceNode';

export default PlaceNode;
