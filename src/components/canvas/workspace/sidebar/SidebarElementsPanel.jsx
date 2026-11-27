import React from 'react';
import {
  Square,
  Circle,
  Triangle,
  Hexagon,
  ArrowRight,
  MessageSquare,
  X,
  Plus
} from 'lucide-react';
import { startCanvasPointerDrag } from '../canvasPointerDrag';

const SidebarElementsPanel = ({
  addTextNode,
  onClose,
}) => {

  const shapes = [
    { label: 'Square', icon: Square, color: '#ef4444', text: 'สี่เหลี่ยม', shapeKey: 'square', bg: 'bg-red-500/10 hover:bg-red-500/20 text-red-400' },
    { label: 'Circle', icon: Circle, color: '#3b82f6', text: 'วงกลม', shapeKey: 'circle', bg: 'bg-blue-500/10 hover:bg-blue-500/20 text-blue-400' },
    { label: 'Triangle', icon: Triangle, color: '#fbbf24', text: 'สามเหลี่ยม', shapeKey: 'triangle', bg: 'bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400' },
    { label: 'Polygon', icon: Hexagon, color: '#a855f7', text: 'หกเหลี่ยม', shapeKey: 'hexagon', bg: 'bg-purple-500/10 hover:bg-purple-500/20 text-purple-400' },
  ];

  const callouts = [
    { label: 'Speech Bubble', icon: MessageSquare, color: '#ec4899', text: 'Callout', shapeKey: 'callout', bg: 'bg-pink-500/10 hover:bg-pink-500/20 text-pink-400' },
  ];

  return (
    <div className="w-full h-full flex flex-col bg-[#0c0c0e] text-gray-200">
      {/* Panel Header */}
      <div className="p-4 border-b border-white/5 flex items-center justify-between">
        <div>
          <h3 className="text-xs font-black text-white uppercase tracking-widest">💠 Elements</h3>
          <p className="text-[9px] text-gray-500 mt-1">รูปทรงพื้นฐานสำหรับการออกแบบผังความคิด</p>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded hover:bg-white/5 text-gray-500 hover:text-white transition-colors"
          title="ปิดหน้าต่างย่อย"
        >
          <X size={14} />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 space-y-5 overflow-y-auto minimal-scrollbar">
        {/* Basic Shapes */}
        <div>
          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-3">Basic Shapes (รูปทรงพื้นฐาน)</h4>
          <div className="grid grid-cols-2 gap-2">
            {shapes.map((shape) => {
              const Icon = shape.icon;
              return (
                <div
                  key={shape.label}
                  onPointerDown={(e) =>
                    startCanvasPointerDrag({
                      event: e,
                      type: 'textNode',
                      payload: { text: shape.text, color: shape.color, shape: shape.shapeKey },
                      label: shape.label,
                    })
                  }
                  className={`
                    group p-3 rounded-xl border border-white/5 flex flex-col items-center justify-center gap-2 cursor-grab transition-all duration-300
                    ${shape.bg}
                  `}
                >
                  <Icon size={24} className="stroke-[1.5]" />
                  <span className="text-[10px] font-medium text-white/90">{shape.label}</span>
                  
                  {/* Plus button to add instantly */}
                  <button
                    onClick={() => addTextNode(undefined, { text: shape.text, color: shape.color, shape: shape.shapeKey })}
                    className="absolute top-1.5 right-1.5 p-0.5 rounded bg-white/10 opacity-0 group-hover:opacity-100 text-white hover:bg-white/20 transition-all duration-200"
                    title={`เพิ่ม ${shape.label}`}
                  >
                    <Plus size={10} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Lines & Arrows */}
        <div>
          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Lines & Arrows (ลูกศรและเส้นเชื่อม)</h4>
          <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl space-y-2 text-[10px] text-gray-400 leading-relaxed">
            <div className="flex items-center gap-2 text-indigo-400 font-bold">
              <ArrowRight size={14} />
              <span>โหมดวาดลูกศรเชื่อมโยง</span>
            </div>
            <p className="text-[9px] text-gray-500">
              ลากเส้นจาก <span className="text-white">ดอท (Handle)</span> ด้านข้างของ Node หนึ่ง ไปยังอีก Node เพื่อต่อสายสัมพันธ์ได้โดยตรง
            </p>
          </div>
        </div>

        {/* Callouts */}
        <div>
          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Callouts (คำบรรยาย)</h4>
          <div className="grid grid-cols-2 gap-2">
            {callouts.map((shape) => {
              const Icon = shape.icon;
              return (
                <div
                  key={shape.label}
                  onPointerDown={(e) =>
                    startCanvasPointerDrag({
                      event: e,
                      type: 'textNode',
                      payload: { text: shape.text, color: shape.color, shape: shape.shapeKey },
                      label: shape.label,
                    })
                  }
                  className={`
                    group p-3 rounded-xl border border-white/5 flex flex-col items-center justify-center gap-2 cursor-grab transition-all duration-300
                    ${shape.bg}
                  `}
                >
                  <Icon size={24} className="stroke-[1.5]" />
                  <span className="text-[10px] font-medium text-white/90">{shape.label}</span>

                  <button
                    onClick={() => addTextNode(undefined, { text: shape.text, color: shape.color, shape: shape.shapeKey })}
                    className="absolute top-1.5 right-1.5 p-0.5 rounded bg-white/10 opacity-0 group-hover:opacity-100 text-white hover:bg-white/20 transition-all duration-200"
                    title={`เพิ่ม ${shape.label}`}
                  >
                    <Plus size={10} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-[9px] text-gray-500 leading-relaxed">
          💡 ลากรูปทรงต่างๆ ไปปล่อยบนกระดานเพื่อแปลงเป็นการ์ด Note ตามโทนสีของทรงนั้นได้ทันที!
        </div>
      </div>
    </div>
  );
};

export default React.memo(SidebarElementsPanel);
