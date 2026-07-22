import React from 'react';
import {
  StickyNote,
  Link2,
  X,
  Plus,
  Image as ImageIcon,
  FolderSearch,
  Square,
  Circle,
  Triangle,
  Hexagon as PolygonIcon,
  MessageSquare as SpeechBubbleIcon,
  ArrowRight
} from 'lucide-react';

const SidebarToolsPanel = ({
  addTextNode,
  addSceneNode,
  addImageNode,
  onOpenResearchBrowser,
  onClose,
}) => {
  const onDragStart = (event, nodeType) => {
    event.dataTransfer.setData('application/reactflow/type', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  const onDragStartShape = (event, shapeType, color, shapeKey) => {
    event.dataTransfer.setData('application/reactflow/type', 'textNode');
    event.dataTransfer.setData(
      'application/reactflow/payload',
      JSON.stringify({ text: shapeType, color: color, shape: shapeKey })
    );
    event.dataTransfer.effectAllowed = 'move';
  };

  const shapes = [
    { label: 'Square', icon: Square, color: '#ef4444', text: 'สี่เหลี่ยม', shapeKey: 'square', bg: 'bg-red-500/10 hover:bg-red-500/20 text-red-400' },
    { label: 'Circle', icon: Circle, color: '#3b82f6', text: 'วงกลม', shapeKey: 'circle', bg: 'bg-blue-500/10 hover:bg-blue-500/20 text-blue-400' },
    { label: 'Triangle', icon: Triangle, color: '#fbbf24', text: 'สามเหลี่ยม', shapeKey: 'triangle', bg: 'bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400' },
    { label: 'Polygon', icon: PolygonIcon, color: '#a855f7', text: 'หกเหลี่ยม', shapeKey: 'hexagon', bg: 'bg-purple-500/10 hover:bg-purple-500/20 text-purple-400' },
  ];

  const callouts = [
    { label: 'Speech Bubble', icon: SpeechBubbleIcon, color: '#ec4899', text: 'Callout', shapeKey: 'callout', bg: 'bg-pink-500/10 hover:bg-pink-500/20 text-pink-400' },
  ];

  return (
    <div className="w-full h-full flex flex-col bg-[#0c0c0e] text-gray-200">
      {/* Panel Header */}
      <div className="p-4 border-b border-white/5 flex items-center justify-between">
        <div>
          <h3 className="text-xs font-black text-white uppercase tracking-widest">🧰 Tools</h3>
          <p className="text-[9px] text-gray-500 mt-1">เครื่องมือและองค์ประกอบเบื้องต้น</p>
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
      <div className="flex-1 p-4 space-y-4 overflow-y-auto minimal-scrollbar">
        {/* Create Node */}
        <div>
          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Create Node (สร้างการ์ด)</h4>
          <div className="space-y-2">
            {/* Note Node Card */}
            <div
              draggable
              onDragStart={(e) => onDragStart(e, 'textNode')}
              className="group relative flex items-center justify-between p-3 bg-yellow-950/20 hover:bg-yellow-950/40 border border-yellow-900/20 hover:border-yellow-500/40 rounded-xl cursor-grab transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-yellow-500/10 flex items-center justify-center text-yellow-500">
                  <StickyNote size={16} />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-yellow-500">Note Card</h5>
                  <p className="text-[8px] text-gray-500">ดับเบิ้ลคลิกเพื่อพิมพ์ข้อความ</p>
                </div>
              </div>
              <button
                onClick={() => addTextNode()}
                className="p-1 rounded-lg bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500 hover:text-black transition-colors"
                title="คลิกเพื่อเพิ่มลงกระดาน"
              >
                <Plus size={14} />
              </button>
            </div>

            {/* Scene Node Card */}
            <div
              draggable
              onDragStart={(e) => onDragStart(e, 'sceneNode')}
              className="group relative flex items-center justify-between p-3 bg-amber-950/20 hover:bg-amber-950/40 border border-amber-900/20 hover:border-amber-500/40 rounded-xl cursor-grab transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-500">
                  <Link2 size={16} />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-amber-500">Scene Card</h5>
                  <p className="text-[8px] text-gray-500">สร้างฉากที่เชื่อมกับบทนิยาย</p>
                </div>
              </div>
              <button
                onClick={() => addSceneNode()}
                className="p-1 rounded-lg bg-amber-500/10 text-amber-500 hover:bg-amber-500 hover:text-black transition-colors"
                title="คลิกเพื่อเพิ่มลงกระดาน"
              >
                <Plus size={14} />
              </button>
            </div>

            {/* Image Node Card */}
            <div
              draggable
              onDragStart={(e) => onDragStart(e, 'imageNode')}
              className="group relative flex items-center justify-between p-3 bg-pink-950/20 hover:bg-pink-950/40 border border-pink-900/20 hover:border-pink-500/40 rounded-xl cursor-grab transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-pink-500/10 flex items-center justify-center text-pink-500">
                  <ImageIcon size={16} />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-pink-500">Image Card</h5>
                  <p className="text-[8px] text-gray-500">สร้างบอร์ดภาพอ้างอิง/ภาพอารมณ์</p>
                </div>
              </div>
              <button
                onClick={() => addImageNode()}
                className="p-1 rounded-lg bg-pink-500/10 text-pink-500 hover:bg-pink-500 hover:text-black transition-colors"
                title="สร้างการ์ดรูปภาพ"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Vault Reference */}
        <div>
          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Vault Reference (คลังข้อมูลโครงการ)</h4>
          <button
            onClick={onOpenResearchBrowser}
            className="w-full flex items-center gap-3.5 p-3.5 rounded-xl bg-cyan-950/20 hover:bg-cyan-950/40 border border-cyan-900/25 hover:border-cyan-500/40 text-cyan-400 text-left transition-all cursor-pointer animate-pulse"
            title="คลิกเพื่อเปิดคลังข้อมูลโครงการ"
          >
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center text-cyan-400">
              <FolderSearch size={18} />
            </div>
            <div className="flex-1">
              <div className="text-xs font-bold text-cyan-400">Research Browser</div>
              <div className="text-[8px] text-gray-500 mt-0.5">เปิดเบราว์เซอร์รูปภาพและบทความใน Vault</div>
            </div>
          </button>
        </div>

        {/* Basic Shapes */}
        <div className="pt-2 border-t border-white/5">
          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-3">Basic Shapes (รูปทรงพื้นฐาน)</h4>
          <div className="grid grid-cols-2 gap-2">
            {shapes.map((shape) => {
              const Icon = shape.icon;
              return (
                <div
                  key={shape.label}
                  draggable
                  onDragStart={(e) => onDragStartShape(e, shape.text, shape.color, shape.shapeKey)}
                  className={`
                    group relative p-3 rounded-xl border border-white/5 flex flex-col items-center justify-center gap-2 cursor-grab transition-all duration-300
                    ${shape.bg}
                  `}
                >
                  <Icon size={22} className="stroke-[1.5]" />
                  <span className="text-[9px] font-medium text-white/95">{shape.label}</span>
                  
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

        {/* Callouts */}
        <div>
          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Callouts (คำบรรยาย)</h4>
          <div className="grid grid-cols-2 gap-2">
            {callouts.map((shape) => {
              const Icon = shape.icon;
              return (
                <div
                  key={shape.label}
                  draggable
                  onDragStart={(e) => onDragStartShape(e, shape.text, shape.color, shape.shapeKey)}
                  className={`
                    group relative p-3 rounded-xl border border-white/5 flex flex-col items-center justify-center gap-2 cursor-grab transition-all duration-300
                    ${shape.bg}
                  `}
                >
                  <Icon size={22} className="stroke-[1.5]" />
                  <span className="text-[9px] font-medium text-white/95">{shape.label}</span>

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
        <div className="pt-2 border-t border-white/5">
          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Lines & Arrows (ลูกศรและเส้นเชื่อม)</h4>
          <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl space-y-2 text-[9px] text-gray-500 leading-relaxed">
            <div className="flex items-center gap-2 text-indigo-400 font-bold">
              <ArrowRight size={14} />
              <span>โหมดวาดลูกศรเชื่อมโยง</span>
            </div>
            <p className="text-[8px] text-gray-500">
              ลากเส้นจาก <span className="text-white font-medium">ดอท (Handle)</span> ด้านข้างของ Node หนึ่ง ไปยังอีก Node เพื่อต่อสายสัมพันธ์ได้โดยตรง
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};

export default React.memo(SidebarToolsPanel);
