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
import { useUIStore } from '../../../../stores';

const SidebarToolsPanel = ({
  addTextNode,
  addSceneNode,
  addImageNode,
  onOpenResearchBrowser,
  onClose,
}) => {
  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const isLight = canvasTheme === 'light';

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
    { label: 'Square', icon: Square, color: '#CA7C4C', text: 'สี่เหลี่ยม', shapeKey: 'square', bg: 'bg-[#CA7C4C]/10 hover:bg-[#CA7C4C]/20 text-[#CA7C4C]' },
    { label: 'Circle', icon: Circle, color: '#578088', text: 'วงกลม', shapeKey: 'circle', bg: 'bg-[#578088]/10 hover:bg-[#578088]/20 text-[#578088]' },
    { label: 'Triangle', icon: Triangle, color: '#CFB580', text: 'สามเหลี่ยม', shapeKey: 'triangle', bg: 'bg-[#CFB580]/10 hover:bg-[#CFB580]/20 text-[#CFB580]' },
    { label: 'Polygon', icon: PolygonIcon, color: '#864E3E', text: 'หกเหลี่ยม', shapeKey: 'hexagon', bg: 'bg-[#864E3E]/10 hover:bg-[#864E3E]/20 text-[#864E3E]' },
  ];

  const callouts = [
    { label: 'Speech Bubble', icon: SpeechBubbleIcon, color: '#CA7C4C', text: 'Callout', shapeKey: 'callout', bg: 'bg-[#CA7C4C]/10 hover:bg-[#CA7C4C]/20 text-[#CA7C4C]' },
  ];

  return (
    <div className={`w-full h-full flex flex-col transition-colors ${isLight ? 'bg-gradient-to-b from-[#f8fafc] via-[#f1f5f9] to-[#e2e8f0] text-slate-800 border-r border-slate-300 shadow-2xl' : 'bg-[#0c0c0e] text-gray-200'}`}>
      {/* Panel Header */}
      <div className={`p-4 border-b flex items-center justify-between ${isLight ? 'border-slate-200/80 bg-white/40' : 'border-white/5'}`}>
        <div>
          <h3 className={`text-xs font-black uppercase tracking-widest ${isLight ? 'text-slate-900' : 'text-white'}`}> Tools</h3>
          
        </div>
        <button
          onClick={onClose}
          className={`p-1 rounded transition-colors ${isLight ? 'hover:bg-slate-200 text-slate-500 hover:text-slate-900' : 'hover:bg-white/5 text-gray-500 hover:text-white'}`}
          title="ปิดหน้าต่างย่อย"
        >
          <X size={14} />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 space-y-5 overflow-y-auto custom-scrollbar">
        {/* Create Node */}
        <div>
          <h4 className={`text-[10px] font-bold uppercase tracking-widest mb-3 ${isLight ? 'text-slate-500' : 'text-gray-400'}`}>Create Node</h4>
          <div className="space-y-2.5">
            {/* Note Node Card */}
            <div
              draggable
              onDragStart={(e) => onDragStart(e, 'textNode')}
              className={`group relative flex items-center justify-between p-3 rounded-xl cursor-grab transition-all ${
                isLight 
                  ? 'bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-amber-500/10 border border-amber-400/80 hover:border-amber-500 text-amber-950 shadow-sm hover:shadow-md' 
                  : 'bg-[#CFB580]/10 hover:bg-[#CFB580]/20 border border-[#CFB580]/20 hover:border-[#CFB580]/50 text-[#CFB580]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                  isLight ? 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm font-bold' : 'bg-[#CFB580]/15 text-[#CFB580]'
                }`}>
                  <StickyNote size={16} />
                </div>
                <div>
                  <h5 className={`text-xs font-bold ${isLight ? 'text-amber-950 font-extrabold' : 'text-[#CFB580]'}`}>Note Card</h5>
                  <p className={`text-[8px] ${isLight ? 'text-amber-800/80 font-medium' : 'text-gray-500'}`}>ดับเบิ้ลคลิกเพื่อพิมพ์ข้อความ</p>
                </div>
              </div>
              <button
                onClick={() => addTextNode()}
                className={`p-1 rounded-lg transition-colors ${
                  isLight ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:from-amber-600 hover:to-orange-600 shadow-sm' : 'bg-[#CFB580]/20 text-[#CFB580] hover:bg-[#CFB580] hover:text-black'
                }`}
                title="คลิกเพื่อเพิ่มลงกระดาน"
              >
                <Plus size={14} />
              </button>
            </div>

            {/* Scene Node Card */}
            <div
              draggable
              onDragStart={(e) => onDragStart(e, 'sceneNode')}
              className={`group relative flex items-center justify-between p-3 rounded-xl cursor-grab transition-all ${
                isLight 
                  ? 'bg-gradient-to-r from-cyan-500/20 via-blue-500/15 to-teal-500/10 border border-cyan-400/80 hover:border-cyan-500 text-cyan-950 shadow-sm hover:shadow-md' 
                  : 'bg-[#74948C]/10 hover:bg-[#74948C]/20 border border-[#74948C]/20 hover:border-[#74948C]/50 text-[#74948C]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                  isLight ? 'bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-sm font-bold' : 'bg-[#74948C]/15 text-[#74948C]'
                }`}>
                  <Link2 size={16} />
                </div>
                <div>
                  <h5 className={`text-xs font-bold ${isLight ? 'text-cyan-950 font-extrabold' : 'text-[#74948C]'}`}>Scene Card</h5>
                  <p className={`text-[8px] ${isLight ? 'text-cyan-800/80 font-medium' : 'text-gray-500'}`}>สร้างฉากที่เชื่อมกับบทนิยาย</p>
                </div>
              </div>
              <button
                onClick={() => addSceneNode()}
                className={`p-1 rounded-lg transition-colors ${
                  isLight ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:from-cyan-600 hover:to-blue-700 shadow-sm' : 'bg-[#74948C]/20 text-[#74948C] hover:bg-[#74948C] hover:text-black'
                }`}
                title="คลิกเพื่อเพิ่มลงกระดาน"
              >
                <Plus size={14} />
              </button>
            </div>

            {/* Image Node Card */}
            <div
              draggable
              onDragStart={(e) => onDragStart(e, 'imageNode')}
              className={`group relative flex items-center justify-between p-3 rounded-xl cursor-grab transition-all ${
                isLight 
                  ? 'bg-gradient-to-r from-rose-500/20 via-pink-500/15 to-orange-500/10 border border-rose-400/80 hover:border-rose-500 text-rose-950 shadow-sm hover:shadow-md' 
                  : 'bg-[#CA7C4C]/10 hover:bg-[#CA7C4C]/20 border border-[#CA7C4C]/20 hover:border-[#CA7C4C]/50 text-[#CA7C4C]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                  isLight ? 'bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-sm font-bold' : 'bg-[#CA7C4C]/15 text-[#CA7C4C]'
                }`}>
                  <ImageIcon size={16} />
                </div>
                <div>
                  <h5 className={`text-xs font-bold ${isLight ? 'text-rose-950 font-extrabold' : 'text-[#CA7C4C]'}`}>Image Card</h5>
                  <p className={`text-[8px] ${isLight ? 'text-rose-800/80 font-medium' : 'text-gray-500'}`}>สร้างบอร์ดภาพอ้างอิง/ภาพอารมณ์</p>
                </div>
              </div>
              <button
                onClick={() => addImageNode()}
                className={`p-1 rounded-lg transition-colors ${
                  isLight ? 'bg-gradient-to-r from-rose-500 to-pink-600 text-white hover:from-rose-600 hover:to-pink-700 shadow-sm' : 'bg-[#CA7C4C]/20 text-[#CA7C4C] hover:bg-[#CA7C4C] hover:text-black'
                }`}
                title="สร้างการ์ดรูปภาพ"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Vault Reference */}
        <div>
          <h4 className={`text-[10px] font-bold uppercase tracking-widest mb-2.5 ${isLight ? 'text-slate-500' : 'text-gray-400'}`}>Vault Reference</h4>
          <button
            onClick={onOpenResearchBrowser}
            className={`w-full flex items-center gap-3.5 p-3.5 rounded-xl text-left transition-all cursor-pointer ${
              isLight 
                ? 'bg-gradient-to-r from-violet-500/20 via-fuchsia-500/15 to-indigo-500/10 border border-violet-400/80 hover:border-violet-500 text-violet-950 shadow-sm hover:shadow-md' 
                : 'bg-[#578088]/10 hover:bg-[#578088]/20 border border-[#578088]/30 hover:border-[#578088]/60 text-[#578088]'
            }`}
            title="คลิกเพื่อเปิดคลังข้อมูลโครงการ"
          >
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
              isLight ? 'bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-sm font-bold' : 'bg-[#578088]/20 text-[#578088]'
            }`}>
              <FolderSearch size={18} />
            </div>
            <div className="flex-1">
              <div className={`text-xs font-bold ${isLight ? 'text-violet-950 font-extrabold' : 'text-[#578088]'}`}>Research Browser</div>
              <div className={`text-[8px] ${isLight ? 'text-violet-800/80 font-medium' : 'text-gray-500'}`}>เปิดเบราว์เซอร์รูปภาพและบทความใน Vault</div>
            </div>
          </button>
        </div>

        {/* Basic Shapes */}
        <div className={`pt-3 border-t ${isLight ? 'border-slate-200' : 'border-[#1f2434]'}`}>
          <h4 className={`text-[10px] font-bold uppercase tracking-widest mb-3 ${isLight ? 'text-slate-500' : 'text-gray-400'}`}>Basic Shapes</h4>
          <div className="grid grid-cols-2 gap-2">
            {shapes.map((shape) => {
              const Icon = shape.icon;
              return (
                <div
                  key={shape.label}
                  draggable
                  onDragStart={(e) => onDragStartShape(e, shape.text, shape.color, shape.shapeKey)}
                  className={`group relative p-3 rounded-xl flex flex-col items-center justify-center gap-2 cursor-grab transition-all shadow-sm ${
                    isLight 
                      ? 'bg-slate-100/90 hover:bg-slate-200/90 border border-slate-200/90 text-slate-800' 
                      : 'bg-[#131622] hover:bg-[#181d2c] border border-[#21273a] hover:border-indigo-500/40 text-gray-300 hover:text-white'
                  }`}
                >
                  <Icon size={20} className={`stroke-[1.75] ${isLight ? 'text-indigo-600' : 'text-indigo-400'}`} />
                  <span className="text-[10px] font-medium">{shape.label}</span>
                  
                  <button
                    onClick={() => addTextNode(undefined, { text: shape.text, color: shape.color, shape: shape.shapeKey })}
                    className={`absolute top-1.5 right-1.5 p-1 rounded-md transition-all shadow-sm ${
                      isLight 
                        ? 'bg-white border border-slate-300 text-slate-600 hover:bg-indigo-600 hover:text-white' 
                        : 'bg-[#1c2132] border border-[#2b334c] opacity-0 group-hover:opacity-100 text-gray-300 hover:bg-indigo-600 hover:text-white'
                    }`}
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
          <h4 className={`text-[10px] font-bold uppercase tracking-widest mb-2.5 ${isLight ? 'text-slate-500' : 'text-gray-400'}`}>Callouts</h4>
          <div className="grid grid-cols-2 gap-2">
            {callouts.map((shape) => {
              const Icon = shape.icon;
              return (
                <div
                  key={shape.label}
                  draggable
                  onDragStart={(e) => onDragStartShape(e, shape.text, shape.color, shape.shapeKey)}
                  className={`group relative p-3 rounded-xl flex flex-col items-center justify-center gap-2 cursor-grab transition-all shadow-sm ${
                    isLight 
                      ? 'bg-slate-100/90 hover:bg-slate-200/90 border border-slate-200/90 text-slate-800' 
                      : 'bg-[#131622] hover:bg-[#181d2c] border border-[#21273a] hover:border-indigo-500/40 text-gray-300 hover:text-white'
                  }`}
                >
                  <Icon size={20} className={`stroke-[1.75] ${isLight ? 'text-indigo-600' : 'text-indigo-400'}`} />
                  <span className="text-[10px] font-medium">{shape.label}</span>

                  <button
                    onClick={() => addTextNode(undefined, { text: shape.text, color: shape.color, shape: shape.shapeKey })}
                    className={`absolute top-1.5 right-1.5 p-1 rounded-md transition-all shadow-sm ${
                      isLight 
                        ? 'bg-white border border-slate-300 text-slate-600 hover:bg-indigo-600 hover:text-white' 
                        : 'bg-[#1c2132] border border-[#2b334c] opacity-0 group-hover:opacity-100 text-gray-300 hover:bg-indigo-600 hover:text-white'
                    }`}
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
        <div className={`pt-2 border-t ${isLight ? 'border-slate-200' : 'border-white/5'}`}>
          <h4 className={`text-[10px] font-bold uppercase tracking-wider mb-2 ${isLight ? 'text-slate-500' : 'text-gray-400'}`}>Lines & Arrows</h4>
          <div className={`p-3 rounded-xl space-y-2 text-[9px] leading-relaxed ${isLight ? 'bg-slate-100/80 border border-slate-200 text-slate-600' : 'bg-white/[0.02] border border-white/5 text-gray-500'}`}>
            <div className="flex items-center gap-2 text-[#578088] font-bold">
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

