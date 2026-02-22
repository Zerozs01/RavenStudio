/**
 * NavItem Component
 * 
 * Sidebar navigation button - extracted from App.jsx (line 6465-6470)
 * Pure UI component with no business logic
 * 
 * @format
 */

import React from 'react';

export const NavItem = ({ icon, label, active, onClick, isOpen }) => (
  <button 
    onClick={onClick} 
    className={`w-full flex items-center gap-4 px-6 py-5 transition-all group relative ${
      active 
        ? 'bg-indigo-950/45 shadow-inner border-r-4 border-indigo-500' 
        : 'hover:bg-[#111]'
    }`}
  >
    <div
      className={`transition-all ${
        active
          ? 'text-[#ffd24a] drop-shadow-[0_0_14px_rgba(251,191,36,0.45)]'
          : 'text-slate-500 group-hover:text-amber-300 group-hover:drop-shadow-[0_0_12px_rgba(249,115,22,0.35)]'
      }`}
    >
      {icon}
    </div>
    {isOpen && (
      <span
        className={`text-[12px] font-black uppercase tracking-[0.25em] transition-all ${
          active
            ? 'text-[#f9f8f6]'
            : 'text-slate-500 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-orange-300 group-hover:to-yellow-400'
        }`}
      >
        {label}
      </span>
    )}
  </button>
);

export default NavItem;
