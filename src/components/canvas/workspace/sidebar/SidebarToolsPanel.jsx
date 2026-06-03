import React from 'react';
import {
  MousePointer,
  PenTool,
  StickyNote,
  Link2,
  X,
  Plus
} from 'lucide-react';

const SidebarToolsPanel = ({
  addTextNode,
  addSceneNode,
  onClose,
}) => {
  const onDragStart = (event, nodeType) => {
    event.dataTransfer.setData('application/reactflow/type', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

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
        {/* Interaction Modes */}
        <div>
          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Modes (โหมดทำงาน)</h4>
          <div className="space-y-1.5">
            <button className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 text-left text-xs font-semibold cursor-pointer">
              <MousePointer size={14} />
              <div className="flex-1">
                <div>Select Tool</div>
                <div className="text-[8px] text-indigo-400/70 font-medium">โหมดเคลื่อนย้ายและเลือกสิ่งของ</div>
              </div>
            </button>

            <button className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.02] border border-white/5 text-gray-400 hover:text-gray-200 hover:bg-white/5 hover:border-white/10 text-left text-xs transition-all opacity-60 cursor-not-allowed">
              <PenTool size={14} />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span>Draw Tool</span>
                  <span className="text-[7px] bg-white/10 text-white/70 px-1 rounded font-normal">Soon</span>
                </div>
                <div className="text-[8px] text-gray-600 font-medium">วาดเส้นฟรีสไตล์บนผืนผ้าใบ</div>
              </div>
            </button>
          </div>
        </div>

        {/* Add Nodes */}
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
          </div>
        </div>

        {/* Tip section */}
        <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-[9px] text-gray-500 leading-relaxed">
          💡 <span className="font-bold text-gray-400">วิธีใช้งาน:</span> สามารถคลิกเครื่องหมาย <span className="text-white">+</span> เพื่อวางในตำแหน่งเริ่มต้น หรือ <span className="font-bold text-white">ลากและปล่อย (Drag & Drop)</span> ไปยังจุดที่ต้องการบนกระดานได้ทันที
        </div>
      </div>
    </div>
  );
};

export default React.memo(SidebarToolsPanel);
