import React, { memo, useMemo } from 'react';
import { Network } from 'lucide-react';

const CanvasThumbnailPreview = memo(({ nodes, edges }) => {
  const { viewBox, computedNodes, computedEdges, strokeWidth } = useMemo(() => {
    const parsedNodes = (typeof nodes === 'string' ? JSON.parse(nodes) : nodes) || [];
    const parsedEdges = (typeof edges === 'string' ? JSON.parse(edges) : edges) || [];

    if (!parsedNodes || parsedNodes.length === 0) {
      return { viewBox: null, computedNodes: [], computedEdges: [], strokeWidth: 2 };
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    parsedNodes.forEach(node => {
      const x = node.position?.x || 0;
      const y = node.position?.y || 0;
      const w = node.width || 150;
      const h = node.height || 50;

      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x + w > maxX) maxX = x + w;
      if (y + h > maxY) maxY = y + h;
    });

    // Add padding
    const paddingX = Math.max((maxX - minX) * 0.1, 50);
    const paddingY = Math.max((maxY - minY) * 0.1, 50);

    minX -= paddingX;
    minY -= paddingY;
    maxX += paddingX;
    maxY += paddingY;

    const width = Math.max(maxX - minX, 200);
    const height = Math.max(maxY - minY, 200);

    return {
      viewBox: `${minX} ${minY} ${width} ${height}`,
      computedNodes: parsedNodes,
      computedEdges: parsedEdges,
      strokeWidth: Math.max(2, width * 0.005)
    };
  }, [nodes, edges]);

  const nodeById = useMemo(() => {
    const map = new Map();
    (computedNodes || []).forEach((n) => {
      if (n?.id) map.set(n.id, n);
    });
    return map;
  }, [computedNodes]);

  if (!computedNodes || computedNodes.length === 0 || !viewBox) {
    return (
      <div className="absolute inset-0 bg-[#0a0a0a]">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-[#FF8705]/40 via-transparent to-transparent"></div>
        <div className="absolute inset-0 opacity-40">
          <div className="absolute top-4 left-4 w-12 h-3 bg-white/10 rounded-full"></div>
          <div className="absolute top-10 left-4 w-24 h-16 bg-white/5 rounded-lg border border-white/10"></div>
          <div className="absolute bottom-4 right-4 w-10 h-10 bg-[#FF8705]/20 rounded-full border border-[#FF8705]/30"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-24 bg-[#111] shadow-2xl rounded-xl border border-white/5 flex flex-col items-center justify-center gap-2 overflow-hidden">
             <div className="absolute inset-0 bg-gradient-to-br from-[#FF8705]/10 to-transparent"></div>
             <Network size={20} className="text-[#FF8705]/50" />
             <div className="w-12 h-1.5 bg-white/20 rounded-full"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 bg-[#0a0a0a]">
       <div className="absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-[#FF8705] via-transparent to-transparent"></div>
       <svg className="w-full h-full opacity-80 mix-blend-screen" viewBox={viewBox} preserveAspectRatio="xMidYMid meet">
           {computedEdges.map(edge => {
              const sourceNode = nodeById.get(edge.source);
              const targetNode = nodeById.get(edge.target);

              if (!sourceNode || !targetNode) return null;

              const sx = (sourceNode.position?.x || 0) + (sourceNode.width || 150) / 2;
              const sy = (sourceNode.position?.y || 0) + (sourceNode.height || 50) / 2;
              
              const tx = (targetNode.position?.x || 0) + (targetNode.width || 150) / 2;
              const ty = (targetNode.position?.y || 0) + (targetNode.height || 50) / 2;

              return (
                  <line 
                    key={edge.id || `${edge.source}-${edge.target}`} 
                    x1={sx} y1={sy} x2={tx} y2={ty} 
                    stroke={edge.type === 'dashed' ? "rgba(255,255,255,0.4)" : "#FF8705"} 
                    strokeWidth={strokeWidth} 
                    strokeOpacity="0.6"
                    strokeDasharray={edge.type === 'dashed' || edge.animated ? "5,5" : "none"}
                  />
              );
           })}
           {computedNodes.map(node => (
               <rect
                 key={node.id}
                 x={node.position?.x || 0}
                 y={node.position?.y || 0}
                 width={node.width || 150}
                 height={node.height || 50}
                 rx={Math.max(4, (node.width || 150)*0.05)}
                 fill={node.type === 'image' || node.type === 'imageNode' ? "transparent" : (node.data?.color || "#151515")}
                 stroke={node.type === 'image' || node.type === 'imageNode' ? "transparent" : "rgba(255,255,255,0.2)"}
                 strokeWidth={strokeWidth}
               />
           ))}
       </svg>
    </div>
  );
});

export default CanvasThumbnailPreview;
