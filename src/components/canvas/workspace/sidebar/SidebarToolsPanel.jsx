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

/**
 * SidebarToolsPanel - Notion + Canva Minimalist Palette Redesign
 */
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
    { label: 'Square', icon: Square, color: '#94a3b8', text: 'สี่เหลี่ยม', shapeKey: 'square' },
    { label: 'Circle', icon: Circle, color: '#94a3b8', text: 'วงกลม', shapeKey: 'circle' },
    { label: 'Triangle', icon: Triangle, color: '#94a3b8', text: 'สามเหลี่ยม', shapeKey: 'triangle' },
    { label: 'Polygon', icon: PolygonIcon, color: '#94a3b8', text: 'หกเหลี่ยม', shapeKey: 'hexagon' },
  ];

  const callouts = [
    { label: 'Speech Bubble', icon: SpeechBubbleIcon, color: '#94a3b8', text: 'Callout', shapeKey: 'callout' },
  ];

  return (
    <div className="w-full h-full flex flex-col bg-[#0c0e14] text-gray-200 border-r border-[#1f2434]">
      {/* Panel Header */}
      <div className="p-4 border-b border-[#1f2434] flex items-center justify-between bg-[#0e1017]">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <StickyNote size={14} />
          </div>
          <div>
            <h3 className="text-xs font-black text-white uppercase tracking-wider">Canvas Tools</h3>
            <p className="text-[9px] text-gray-400 mt-0.5">เครื่องมือและองค์ประกอบเบื้องต้น</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition-colors"
          title="ปิดหน้าต่างย่อย"
        >
          <X size={14} />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 space-y-5 overflow-y-auto custom-scrollbar">
        {/* Create Node */}
        <div>
          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Create Node (สร้างการ์ด)</h4>
          <div className="space-y-2.5">
            {/* Note Node Card */}
            <div
              draggable
              onDragStart={(e) => onDragStart(e, 'textNode')}
              className="group relative flex items-center justify-between p-3 bg-[#131622] hover:bg-[#181d2c] border border-[#21273a] hover:border-indigo-500/40 rounded-xl cursor-grab transition-all shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                  <StickyNote size={16} />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-white group-hover:text-indigo-300 transition-colors">Note Card</h5>
                  <p className="text-[9px] text-gray-400">ดับเบิ้ลคลิกเพื่อพิมพ์ข้อความ</p>
                </div>
              </div>
              <button
                onClick={() => addTextNode()}
                className="p-1.5 rounded-lg bg-[#1c2132] border border-[#2b334c] text-gray-300 hover:bg-indigo-600 hover:text-white hover:border-indigo-500 transition-all shadow-sm"
                title="คลิกเพื่อเพิ่มลงกระดาน"
              >
                <Plus size={14} />
              </button>
            </div>

            {/* Scene Node Card */}
            <div
              draggable
              onDragStart={(e) => onDragStart(e, 'sceneNode')}
              className="group relative flex items-center justify-between p-3 bg-[#131622] hover:bg-[#181d2c] border border-[#21273a] hover:border-indigo-500/40 rounded-xl cursor-grab transition-all shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                  <Link2 size={16} />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-white group-hover:text-amber-300 transition-colors">Scene Card</h5>
                  <p className="text-[9px] text-gray-400">สร้างฉากที่เชื่อมกับบทนิยาย</p>
                </div>
              </div>
              <button
                onClick={() => addSceneNode()}
                className="p-1.5 rounded-lg bg-[#1c2132] border border-[#2b334c] text-gray-300 hover:bg-amber-600 hover:text-white hover:border-amber-500 transition-all shadow-sm"
                title="คลิกเพื่อเพิ่มลงกระดาน"
              >
                <Plus size={14} />
              </button>
            </div>

            {/* Image Node Card */}
            <div
              draggable
              onDragStart={(e) => onDragStart(e, 'imageNode')}
              className="group relative flex items-center justify-between p-3 bg-[#131622] hover:bg-[#181d2c] border border-[#21273a] hover:border-indigo-500/40 rounded-xl cursor-grab transition-all shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                  <ImageIcon size={16} />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-white group-hover:text-indigo-300 transition-colors">Image Card</h5>
                  <p className="text-[9px] text-gray-400">สร้างบอร์ดภาพอ้างอิง/ภาพอารมณ์</p>
                </div>
              </div>
              <button
                onClick={() => addImageNode()}
                className="p-1.5 rounded-lg bg-[#1c2132] border border-[#2b334c] text-gray-300 hover:bg-indigo-600 hover:text-white hover:border-indigo-500 transition-all shadow-sm"
                title="สร้างการ์ดรูปภาพ"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Vault Reference */}
        <div>
          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2.5">Vault Reference (คลังข้อมูลโครงการ)</h4>
          <button
            onClick={onOpenResearchBrowser}
            className="w-full flex items-center gap-3.5 p-3 rounded-xl bg-[#131622] hover:bg-[#181d2c] border border-[#21273a] hover:border-indigo-500/40 text-left transition-all cursor-pointer shadow-sm group"
            title="คลิกเพื่อเปิดคลังข้อมูลโครงการ"
          >
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
              <FolderSearch size={16} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold text-white group-hover:text-indigo-300 transition-colors">Research Browser</div>
              <div className="text-[9px] text-gray-400 mt-0.5 truncate">เปิดเบราว์เซอร์รูปภาพและบทความใน Vault</div>
            </div>
          </button>
        </div>

        {/* Basic Shapes */}
        <div className="pt-3 border-t border-[#1f2434]">
          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Basic Shapes (รูปทรงพื้นฐาน)</h4>
          <div className="grid grid-cols-2 gap-2">
            {shapes.map((shape) => {
              const Icon = shape.icon;
              return (
                <div
                  key={shape.label}
                  draggable
                  onDragStart={(e) => onDragStartShape(e, shape.text, shape.color, shape.shapeKey)}
                  className="group relative p-3 rounded-xl bg-[#131622] hover:bg-[#181d2c] border border-[#21273a] hover:border-indigo-500/40 flex flex-col items-center justify-center gap-2 cursor-grab transition-all shadow-sm text-gray-300 hover:text-white"
                >
                  <Icon size={20} className="stroke-[1.75] text-indigo-400" />
                  <span className="text-[10px] font-medium">{shape.label}</span>
                  
                  <button
                    onClick={() => addTextNode(undefined, { text: shape.text, color: shape.color, shape: shape.shapeKey })}
                    className="absolute top-1.5 right-1.5 p-1 rounded-md bg-[#1c2132] border border-[#2b334c] opacity-0 group-hover:opacity-100 text-gray-300 hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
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
          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2.5">Callouts (คำบรรยาย)</h4>
          <div className="grid grid-cols-2 gap-2">
            {callouts.map((shape) => {
              const Icon = shape.icon;
              return (
                <div
                  key={shape.label}
                  draggable
                  onDragStart={(e) => onDragStartShape(e, shape.text, shape.color, shape.shapeKey)}
                  className="group relative p-3 rounded-xl bg-[#131622] hover:bg-[#181d2c] border border-[#21273a] hover:border-indigo-500/40 flex flex-col items-center justify-center gap-2 cursor-grab transition-all shadow-sm text-gray-300 hover:text-white"
                >
                  <Icon size={20} className="stroke-[1.75] text-indigo-400" />
                  <span className="text-[10px] font-medium">{shape.label}</span>

                  <button
                    onClick={() => addTextNode(undefined, { text: shape.text, color: shape.color, shape: shape.shapeKey })}
                    className="absolute top-1.5 right-1.5 p-1 rounded-md bg-[#1c2132] border border-[#2b334c] opacity-0 group-hover:opacity-100 text-gray-300 hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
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
        <div className="pt-3 border-t border-[#1f2434]">
          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Lines & Arrows (ลูกศรและเส้นเชื่อม)</h4>
          <div className="p-3 bg-[#131622] border border-[#21273a] rounded-xl space-y-1.5 text-[9px] text-gray-400 leading-relaxed shadow-sm">
            <div className="flex items-center gap-2 text-indigo-400 font-bold">
              <ArrowRight size={14} />
              <span>โหมดวาดลูกศรเชื่อมโยง</span>
            </div>
            <p className="text-[9px] text-gray-400">
              ลากเส้นจาก <span className="text-white font-medium">ดอท (Handle)</span> ด้านข้างของ Node หนึ่ง ไปยังอีก Node เพื่อต่อสายสัมพันธ์ได้โดยตรง
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};

export default React.memo(SidebarToolsPanel);
