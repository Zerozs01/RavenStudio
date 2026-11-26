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

  const getMenuItemClass = (isActive, disabled = false) => {
    if (disabled) {
      return 'opacity-40 cursor-not-allowed text-gray-600';
    }
    if (isActive) {
      return isLight ? 'cursor-pointer text-slate-900 font-semibold' : 'cursor-pointer text-white';
    }
    return isLight
      ? 'cursor-pointer text-slate-500 hover:text-slate-900'
      : 'cursor-pointer text-gray-500 hover:text-gray-200';
  };

  return (
    <div className={`w-14 border-r flex flex-col items-center py-3 justify-between select-none h-full transition-all duration-300 ${
      isLight ? 'bg-white border-slate-200 text-slate-700 shadow-sm' : 'bg-[#1e1e1e] border-[#333333] text-gray-400'
    }`}>
      {/* Top Section with collapse button (shown when detail panel is closed) */}
      <div className="flex flex-col items-center gap-4 w-full">
        {!activeMenu && (
          <button
            onClick={onToggleCollapse}
            className={`p-1.5 rounded-lg transition-all duration-200 ${
              isLight ? 'hover:bg-slate-100 text-slate-600 hover:text-slate-900' : 'hover:bg-white/10 text-gray-400 hover:text-white'
            }`}
            title="ซ่อนแถบข้าง"
            aria-label="Collapse Sidebar"
          >
            <ChevronLeft size={16} />
          </button>
        )}

        {/* Navigation Items */}
        <div className="flex flex-col gap-1.5 w-full px-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeMenu === item.id;

            return (
              <button
                key={item.id}
                onClick={() => handleItemClick(item.id, item.disabled)}
                disabled={item.disabled}
                className={`relative group w-full py-2 rounded-lg flex flex-col items-center justify-center gap-1 transition-colors duration-200 ${getMenuItemClass(isActive, item.disabled)}`}
                title={item.label}
              >
                <Icon size={18} className={`transition-transform duration-200 ${isActive ? 'scale-105' : 'group-hover:scale-105'}`} />
                <span className="text-[8.5px] leading-tight font-medium tracking-tight">{item.label}</span>
                
                {/* Tooltip */}
                <div className={`absolute left-16 border text-[10px] px-2.5 py-1.5 rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap z-50 shadow-xl ${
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
      <div className="w-full px-1">
        <button
          onClick={() => handleItemClick('settings')}
          className={`relative group w-full py-2 rounded-lg flex flex-col items-center justify-center gap-1 transition-colors duration-200 ${getMenuItemClass(activeMenu === 'settings')}`}
          title="ตั้งค่าเส้นขอบ"
        >
          <Settings size={18} className={`transition-transform duration-200 ${activeMenu === 'settings' ? 'scale-105' : 'group-hover:scale-105'}`} />
          <span className="text-[8.5px] leading-tight font-medium tracking-tight">Settings</span>

          <div className="absolute left-16 bg-[#121214] border border-white/10 text-white text-[10px] px-2.5 py-1.5 rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap z-50 shadow-xl">
            <p className="font-bold">Settings</p>
            <p className="text-[9px] text-gray-400 mt-0.5">ปรับแต่งสายสัมพันธ์และเส้นเชื่อม</p>
          </div>
        </button>
      </div>
    </div>
  );
};

export default React.memo(SidebarMainMenu);
