import React from 'react';
import { FolderSearch, ArrowRight } from 'lucide-react';
import { useUIStore } from '../../../../stores';

const SidebarToolsPanel = ({ onOpenResearchBrowser }) => {
  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const isLight = canvasTheme === 'light';

  return (
    <div className={`w-full h-full flex flex-col transition-colors ${isLight ? 'bg-white text-slate-800 border-r border-slate-200' : 'bg-[#252526] text-gray-200 border-r border-[#333333]'}`}>
      {/* Content */}
      <div className="flex-1 p-4 space-y-5 overflow-y-auto custom-scrollbar">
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

