import React from 'react';
import {
  Wrench,
  Shapes,
  Film,
  Search,
  LayoutTemplate,
  Settings,
  ChevronLeft,
} from 'lucide-react';

const SidebarMainMenu = ({
  activeMenu,
  setActiveMenu,
  onToggleCollapse,
}) => {
  const menuItems = [
    { id: 'tools', label: 'Tools', icon: Wrench, description: 'เครื่องมือผืนผ้าใบ' },
    { id: 'elements', label: 'Elements', icon: Shapes, description: 'รูปร่างพื้นฐาน' },
    { id: 'scene', label: 'Scene', icon: Film, description: 'เอนทิตีเรื่องราว' },
    { id: 'research', label: 'Research', icon: Search, description: 'อ้างอิงวิจัย' },
    { id: 'templates', label: 'Templates', icon: LayoutTemplate, description: 'เทมเพลต (Coming Soon)', disabled: true },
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
    <div className="w-18 bg-[#09090a] border-r border-white/5 flex flex-col items-center py-4 justify-between select-none h-full transition-all duration-300">
      {/* Top Section with collapse button */}
      <div className="flex flex-col items-center gap-6 w-full">
        <button
          onClick={onToggleCollapse}
          className="p-2 rounded-xl hover:bg-white/5 text-gray-500 hover:text-white transition-all duration-200"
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
            return (
              <button
                key={item.id}
                onClick={() => handleItemClick(item.id, item.disabled)}
                disabled={item.disabled}
                className={`
                  relative group w-full py-3 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all duration-300
                  ${item.disabled ? 'opacity-40 cursor-not-allowed text-gray-600' : 'cursor-pointer'}
                  ${isActive 
                    ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20' 
                    : 'text-gray-500 hover:text-gray-200 hover:bg-white/[0.02] border border-transparent'
                  }
                `}
                title={item.label}
              >
                {/* Active Indicator Line */}
                {isActive && (
                  <div className="absolute left-0 top-1/4 bottom-1/4 w-[3px] bg-indigo-500 rounded-r-md" />
                )}

                <Icon size={20} className={`transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-105'}`} />
                <span className="text-[9px] font-medium tracking-wide">{item.label}</span>
                
                {/* Tooltip */}
                <div className="absolute left-20 bg-[#121214] border border-white/10 text-white text-[10px] px-2.5 py-1.5 rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap z-50 shadow-xl">
                  <p className="font-bold">{item.label}</p>
                  <p className="text-[9px] text-gray-400 mt-0.5">{item.description}</p>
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
              ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20'
              : 'text-gray-500 hover:text-gray-200 hover:bg-white/[0.02] border border-transparent'
            }
          `}
          title="ตั้งค่าเส้นขอบ"
        >
          {activeMenu === 'settings' && (
            <div className="absolute left-0 top-1/4 bottom-1/4 w-[3px] bg-indigo-500 rounded-r-md" />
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
