import React from 'react';
import {
  Image as ImageIcon,
  FolderSearch,
  Upload,
  X,
  Plus
} from 'lucide-react';

const SidebarResearchPanel = ({
  addImageNode,
  onOpenResearchBrowser,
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
          <h3 className="text-xs font-black text-white uppercase tracking-widest">🔬 Research</h3>
          <p className="text-[9px] text-gray-500 mt-1">คลังรูปภาพและเอกสารอ้างอิง</p>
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
        
        {/* Upload Action */}
        <div>
          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Upload Image (นำเข้าภาพภายนอก)</h4>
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

        {/* Research Browser Link */}
        <div>
          <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Vault Reference (คลังข้อมูลโครงการ)</h4>
          <button
            onClick={onOpenResearchBrowser}
            className="w-full flex items-center gap-3.5 p-3.5 rounded-xl bg-cyan-950/20 hover:bg-cyan-950/40 border border-cyan-900/25 hover:border-cyan-500/40 text-cyan-400 text-left transition-all cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center text-cyan-400">
              <FolderSearch size={18} />
            </div>
            <div className="flex-1">
              <div className="text-xs font-bold text-cyan-400">Open Research Browser</div>
              <div className="text-[8px] text-gray-500 mt-0.5">เปิดเบราว์เซอร์รูปภาพและบทความใน Vault</div>
            </div>
          </button>
        </div>

        {/* Tip */}
        <div className="p-3 rounded-xl bg-white/[0.02] border border-white/5 text-[9px] text-gray-500 leading-relaxed">
          💡 <span className="font-bold text-gray-400">การสร้าง Mood Board:</span> ลากการ์ด Image Card ไปปล่อยบนกระดาน แล้วคลิกที่บอร์ดเพื่ออัปโหลดไฟล์รูปภาพหรือเปลี่ยนคำอธิบายได้โดยตรง
        </div>

      </div>
    </div>
  );
};

export default React.memo(SidebarResearchPanel);
