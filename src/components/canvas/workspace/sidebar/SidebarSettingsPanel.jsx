import React from 'react';
import {
  Palette,
  Link2,
  X
} from 'lucide-react';
import { useUIStore } from '../../../../stores';

const SidebarSettingsPanel = ({
  selectedEdgeStyle,
  onSelectEdgeStyle,
  edgeStyles = {},
  onClose,
}) => {
  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const isLight = canvasTheme === 'light';

  return (
    <div className={`w-full h-full flex flex-col transition-colors ${
      isLight ? 'bg-white border-r border-slate-200 text-slate-800' : 'bg-[#252526] border-r border-[#333333] text-gray-200'
    }`}>
      {/* Panel Header */}
      <div className={`p-4 border-b flex items-center justify-between ${isLight ? 'border-slate-200 bg-white' : 'border-[#333333] bg-[#1e1e1e]'}`}>
        <div>
          <h3 className={`text-xs font-black uppercase tracking-widest ${isLight ? 'text-slate-800' : 'text-white'}`}>⚙️ Canvas Settings</h3>
          <p className={`text-[9px] mt-1 ${isLight ? 'text-slate-500' : 'text-gray-400'}`}>ตั้งค่าความสัมพันธ์และรูปแบบเส้นเชื่อม</p>
        </div>
        <button
          onClick={onClose}
          className={`p-1 rounded transition-colors ${isLight ? 'hover:bg-slate-100 text-slate-500 hover:text-slate-800' : 'hover:bg-white/5 text-gray-400 hover:text-white'}`}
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
          
          <div className={`border rounded-xl p-3.5 space-y-3 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-black/30 border-white/5'}`}>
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
                          : isLight ? 'border-slate-300 hover:border-slate-500' : 'border-white/10 hover:border-white/30'
                        }
                      `}
                      style={{ backgroundColor: style.stroke }}
                      title={style.label}
                    />
                  );
                })}
            </div>
            
            <div className={`text-[10px] font-semibold ${isLight ? 'text-slate-600' : 'text-gray-400'}`}>
              สีที่เลือกปัจจุบัน: <span className={`capitalize font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{edgeStyles[selectedEdgeStyle]?.label || selectedEdgeStyle}</span>
            </div>
          </div>
        </div>

        {/* Info Card */}
        <div className={`p-3.5 rounded-xl border space-y-2 text-[10px] leading-relaxed ${
          isLight ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-white/[0.02] border-white/5 text-gray-400'
        }`}>
          <div className="flex items-center gap-1.5 text-indigo-500 font-bold">
            <Palette size={12} />
            <span>การปรับแต่งเส้นรายบุคคล</span>
          </div>
          <p className={`text-[9px] ${isLight ? 'text-slate-500' : 'text-gray-400'}`}>
            หลังจากวาดเส้นเชื่อมระหว่างการ์ดแล้ว คุณสามารถ <span className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>คลิกที่ตัวเส้นเชื่อม</span> เพื่อพิมพ์คำอธิบายความสัมพันธ์ (เช่น เป็นเพื่อนกัน, รักกัน) หรือแก้ไขสีของเส้นแต่ละเส้นเป็นกรณีพิเศษได้
          </p>
        </div>
      </div>
    </div>
  );
};

export default React.memo(SidebarSettingsPanel);
