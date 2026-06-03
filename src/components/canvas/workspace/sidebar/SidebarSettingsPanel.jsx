import React from 'react';
import {
  Palette,
  Link2,
  X
} from 'lucide-react';

const SidebarSettingsPanel = ({
  selectedEdgeStyle,
  onSelectEdgeStyle,
  edgeStyles = {},
  onClose,
}) => {
  return (
    <div className="w-full h-full flex flex-col bg-[#0c0c0e] text-gray-200">
      {/* Panel Header */}
      <div className="p-4 border-b border-white/5 flex items-center justify-between">
        <div>
          <h3 className="text-xs font-black text-white uppercase tracking-widest">⚙️ Canvas Settings</h3>
          <p className="text-[9px] text-gray-500 mt-1">ตั้งค่าความสัมพันธ์และรูปแบบเส้นเชื่อม</p>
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
        {/* Edge Styles Selector */}
        <div>
          <h4 className="flex items-center gap-1.5 text-[10px] font-bold text-red-400 uppercase tracking-widest mb-3">
            <Link2 size={12} /> Default Relationship Color (สีสายสัมพันธ์หลัก)
          </h4>
          
          <div className="bg-black/30 border border-white/5 rounded-xl p-3.5 space-y-3">
            <div className="flex flex-wrap gap-2">
              {Object.entries(edgeStyles)
                .slice(0, 10)
                .map(([key, style]) => {
                  const isSelected = selectedEdgeStyle === key;
                  return (
                    <button
                      key={key}
                      onClick={() => onSelectEdgeStyle(key)}
                      className={`
                        w-6 h-6 rounded-full border-2 transition-all duration-200 hover:scale-110 cursor-pointer
                        ${isSelected 
                          ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-black border-white scale-110' 
                          : 'border-white/10 hover:border-white/30'
                        }
                      `}
                      style={{ backgroundColor: style.stroke }}
                      title={style.label}
                    />
                  );
                })}
            </div>
            
            <div className="text-[10px] text-gray-400 font-semibold">
              สีที่เลือกปัจจุบัน: <span className="text-white capitalize">{edgeStyles[selectedEdgeStyle]?.label || selectedEdgeStyle}</span>
            </div>
          </div>
        </div>

        {/* Info Card */}
        <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 space-y-2 text-[10px] text-gray-400 leading-relaxed">
          <div className="flex items-center gap-1.5 text-indigo-400 font-bold">
            <Palette size={12} />
            <span>การปรับแต่งเส้นรายบุคคล</span>
          </div>
          <p className="text-[9px] text-gray-500">
            หลังจากวาดเส้นเชื่อมระหว่างการ์ดแล้ว คุณสามารถ <span className="text-white font-bold">คลิกที่ตัวเส้นเชื่อม</span> เพื่อพิมพ์คำอธิบายความสัมพันธ์ (เช่น เป็นเพื่อนกัน, รักกัน) หรือแก้ไขสีของเส้นแต่ละเส้นเป็นกรณีพิเศษได้
          </p>
        </div>
      </div>
    </div>
  );
};

export default React.memo(SidebarSettingsPanel);
