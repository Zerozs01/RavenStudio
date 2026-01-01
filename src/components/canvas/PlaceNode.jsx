import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';
import { MapPin, Lock, Unlock, Eye } from 'lucide-react';

/**
 * PlaceNode - Custom node for displaying place/location cards on canvas
 */
const PlaceNode = memo(({ data, selected }) => {
  const typeColors = {
    'Public': 'text-emerald-400 bg-emerald-950/50',
    'Private': 'text-blue-400 bg-blue-950/50',
    'Secluded': 'text-purple-400 bg-purple-950/50',
    'Forbidden': 'text-red-400 bg-red-950/50'
  };

  const typeIcons = {
    'Public': <Unlock size={10} />,
    'Private': <Lock size={10} />,
    'Secluded': <Eye size={10} />,
    'Forbidden': <Lock size={10} />
  };

  const type = data.type || 'Public';

  return (
    <div 
      className={`
        relative bg-[#0d0d0d] border-2 rounded-2xl overflow-hidden shadow-2xl
        min-w-[160px] transition-all duration-300
        ${selected 
          ? 'border-emerald-500 shadow-[0_0_30px_rgba(16,185,129,0.3)]' 
          : 'border-white/10 hover:border-white/30'
        }
      `}
    >
      {/* Connection Handles */}
      <Handle
        type="target"
        position={Position.Top}
        className="!w-3 !h-3 !bg-emerald-500 !border-2 !border-[#0d0d0d]"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-3 !h-3 !bg-emerald-400 !border-2 !border-[#0d0d0d]"
      />
      <Handle
        type="target"
        position={Position.Left}
        id="left"
        className="!w-3 !h-3 !bg-emerald-500 !border-2 !border-[#0d0d0d]"
      />
      <Handle
        type="source"
        position={Position.Right}
        id="right"
        className="!w-3 !h-3 !bg-emerald-400 !border-2 !border-[#0d0d0d]"
      />

      {/* Cover Image */}
      <div className="w-full h-24 bg-gradient-to-br from-emerald-900/30 to-black overflow-hidden relative">
        {data.cover ? (
          <img 
            src={data.cover} 
            alt={data.label} 
            className="w-full h-full object-cover opacity-70"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <MapPin size={32} className="text-gray-700" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
      </div>

      {/* Info */}
      <div className="p-3">
        <h4 className="text-sm font-black text-white truncate">{data.label || 'Unknown Place'}</h4>
        
        {/* Type Badge */}
        <div className={`mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8px] font-bold uppercase ${typeColors[type]}`}>
          {typeIcons[type]}
          <span>{type}</span>
        </div>
      </div>

      {/* Glow effect when selected */}
      {selected && (
        <div className="absolute inset-0 pointer-events-none border-2 border-emerald-500/50 rounded-2xl animate-pulse" />
      )}
    </div>
  );
});

PlaceNode.displayName = 'PlaceNode';

export default PlaceNode;
