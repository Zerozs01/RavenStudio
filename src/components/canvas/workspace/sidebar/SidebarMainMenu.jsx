import React from 'react';
import {
  Layers,
  Wrench,
  Film,
  LayoutTemplate,
  Settings,
  ChevronLeft,
} from 'lucide-react';

import { useUIStore } from '../../../../stores';

const SidebarMainMenu = ({
  activeMenu,
  setActiveMenu,
  onToggleCollapse,
}) => {
  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const isLight = canvasTheme === 'light';

  const menuItems = [
    { id: 'layers', label: 'Layers', icon: Layers, description: 'Pages & Figma Layer Tree' },
    { id: 'scene', label: 'Entities', icon: Film, description: 'ตัวละคร, สถานที่, ฉาก' },
    { id: 'tools', label: 'Cards', icon: Wrench, description: 'การ์ดโน้ต, ข้อความ, รูปภาพ' },
    { id: 'templates', label: 'Templates', icon: LayoutTemplate, description: 'คลังเทมเพลต Worldbuilding' },
  ];


  const handleItemClick = (id, disabled) => {
    if (disabled) return;
    if (activeMenu === id) {
      setActiveMenu(null); // Click active item to close panel
    } else {
      setActiveMenu(id);
    }
  };

  return (
    <div className={`w-18 border-r flex flex-col items-center py-4 justify-between select-none h-full transition-all duration-300 ${
      isLight ? 'bg-gradient-to-b from-[#f8fafc] via-[#f1f5f9] to-[#e2e8f0] border-slate-300 text-slate-700 shadow-md' : 'bg-[#09090a] border-white/5 text-gray-400'
    }`}>
      {/* Top Section with collapse button */}
      <div className="flex flex-col items-center gap-6 w-full">
        <button
          onClick={onToggleCollapse}
          className={`p-2 rounded-xl transition-all duration-200 ${
            isLight ? 'hover:bg-slate-200/80 text-slate-600 hover:text-slate-900 border border-slate-200' : 'hover:bg-white/5 text-gray-500 hover:text-white'
          }`}
          title="ซ่อนแถบข้าง"
          aria-label="Collapse Sidebar"
        >
          <ChevronLeft size={18} />
        </button>

        {/* Navigation Items */}
        <div className="flex flex-col gap-2 w-full px-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeMenu === item.id;

            const lightActiveStyle = item.id === 'tools'
              ? 'bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 text-white shadow-md shadow-orange-500/25 border border-amber-400/60 font-bold'
              : item.id === 'scene'
              ? 'bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-500/25 border border-blue-400/60 font-bold'
              : 'bg-gradient-to-br from-pink-500 via-fuchsia-600 to-purple-600 text-white shadow-md font-bold';

            return (
              <button
                key={item.id}
                onClick={() => handleItemClick(item.id, item.disabled)}
                disabled={item.disabled}
                className={`
                  relative group w-full py-3 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all duration-300
                  ${item.disabled ? 'opacity-40 cursor-not-allowed text-gray-600' : 'cursor-pointer'}
                  ${isActive 
                    ? (isLight ? lightActiveStyle : 'bg-[#578088]/15 text-[#578088] border border-[#578088]/30') 
                    : (isLight ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 border border-transparent' : 'text-gray-500 hover:text-gray-200 hover:bg-white/[0.02] border border-transparent')
                  }
                `}
                title={item.label}
              >
                {/* Active Indicator Line */}
                {isActive && (
                  <div className={`absolute left-0 top-1/4 bottom-1/4 w-[3px] rounded-r-md ${isLight ? 'bg-amber-400' : 'bg-[#578088]'}`} />
                )}

                <Icon size={20} className={`transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-105'}`} />
                <span className="text-[9px] font-medium tracking-wide">{item.label}</span>
                
                {/* Tooltip */}
                <div className={`absolute left-20 border text-[10px] px-2.5 py-1.5 rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap z-50 shadow-xl ${
                  isLight ? 'bg-slate-900 border-slate-700 text-white' : 'bg-[#121214] border-white/10 text-white'
                }`}>
                  <p className="font-bold">{item.label}</p>
                  <p className="text-[9px] text-gray-300 mt-0.5">{item.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Section with Settings button */}
      <div className="w-full px-2">
        <button
          onClick={() => handleItemClick('settings')}
          className={`
            relative group w-full py-3 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all duration-300
            ${activeMenu === 'settings'
              ? (isLight ? 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-md' : 'bg-[#578088]/15 text-[#578088] border border-[#578088]/30')
              : (isLight ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 border border-transparent' : 'text-gray-500 hover:text-gray-200 hover:bg-white/[0.02] border border-transparent')
            }
          `}
          title="ตั้งค่าเส้นขอบ"
        >
          {activeMenu === 'settings' && (
            <div className={`absolute left-0 top-1/4 bottom-1/4 w-[3px] rounded-r-md ${isLight ? 'bg-indigo-400' : 'bg-[#578088]'}`} />
          )}
          <Settings size={20} className={`transition-transform duration-300 ${activeMenu === 'settings' ? 'scale-110' : 'group-hover:scale-105'}`} />
          <span className="text-[9px] font-medium tracking-wide">Settings</span>

          <div className="absolute left-20 bg-[#121214] border border-white/10 text-white text-[10px] px-2.5 py-1.5 rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap z-50 shadow-xl">
            <p className="font-bold">Settings</p>
            <p className="text-[9px] text-gray-400 mt-0.5">ปรับแต่งสายสัมพันธ์และเส้นเชื่อม</p>
          </div>
        </button>
      </div>
    </div>
  );
};

export default React.memo(SidebarMainMenu);
