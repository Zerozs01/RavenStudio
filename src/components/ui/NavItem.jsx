/**
 * NavItem Component
 * 
 * Sidebar navigation button - extracted from App.jsx (line 6465-6470)
 * Pure UI component with no business logic
 * 
 * @format
 */

import React from 'react';

const NAV_COLOR_VARIANTS = {
  amber: {
    activeButton: 'bg-amber-950/45 shadow-inner border-r-4 border-amber-500',
    activeIcon: 'text-amber-300 drop-shadow-[0_0_14px_rgba(251,191,36,0.45)]',
    activeLabel: 'text-amber-50',
    hoverIcon:
      'text-slate-500 group-hover:text-amber-300 group-hover:drop-shadow-[0_0_12px_rgba(249,115,22,0.35)]',
    hoverLabel:
      'text-slate-500 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-amber-300 group-hover:to-orange-400',
  },
  orange: {
    activeButton: 'bg-orange-950/45 shadow-inner border-r-4 border-orange-500',
    activeIcon: 'text-orange-300 drop-shadow-[0_0_14px_rgba(249,115,22,0.45)]',
    activeLabel: 'text-orange-50',
    hoverIcon:
      'text-slate-500 group-hover:text-orange-300 group-hover:drop-shadow-[0_0_12px_rgba(249,115,22,0.35)]',
    hoverLabel:
      'text-slate-500 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-orange-300 group-hover:to-rose-400',
  },
  rose: {
    activeButton: 'bg-rose-950/45 shadow-inner border-r-4 border-rose-500',
    activeIcon: 'text-rose-300 drop-shadow-[0_0_14px_rgba(251,113,133,0.45)]',
    activeLabel: 'text-rose-50',
    hoverIcon:
      'text-slate-500 group-hover:text-rose-300 group-hover:drop-shadow-[0_0_12px_rgba(251,113,133,0.35)]',
    hoverLabel:
      'text-slate-500 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-rose-300 group-hover:to-fuchsia-400',
  },
  fuchsia: {
    activeButton: 'bg-fuchsia-950/45 shadow-inner border-r-4 border-fuchsia-700',
    activeIcon: 'text-fuchsia-300 drop-shadow-[0_0_14px_rgba(162,28,175,0.45)]',
    activeLabel: 'text-fuchsia-50',
    hoverIcon:
      'text-slate-500 group-hover:text-fuchsia-300 group-hover:drop-shadow-[0_0_12px_rgba(162,28,175,0.35)]',
    hoverLabel:
      'text-slate-500 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-fuchsia-300 group-hover:to-purple-500',
  },
  violet: {
    activeButton: 'bg-violet-950/45 shadow-inner border-r-4 border-violet-500',
    activeIcon: 'text-violet-300 drop-shadow-[0_0_14px_rgba(139,92,246,0.45)]',
    activeLabel: 'text-violet-50',
    hoverIcon:
      'text-slate-500 group-hover:text-violet-300 group-hover:drop-shadow-[0_0_12px_rgba(139,92,246,0.35)]',
    hoverLabel:
      'text-slate-500 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-violet-300 group-hover:to-violet-500',
  },
  blue: {
    activeButton: 'bg-blue-950/45 shadow-inner border-r-4 border-blue-500',
    activeIcon: 'text-blue-300 drop-shadow-[0_0_14px_rgba(59,130,246,0.45)]',
    activeLabel: 'text-blue-50',
    hoverIcon:
      'text-slate-500 group-hover:text-blue-300 group-hover:drop-shadow-[0_0_12px_rgba(59,130,246,0.35)]',
    hoverLabel:
      'text-slate-500 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-blue-300 group-hover:to-violet-400',
  },
  indigo: {
    activeButton: 'bg-indigo-950/45 shadow-inner border-r-4 border-indigo-500',
    activeIcon: 'text-indigo-300 drop-shadow-[0_0_14px_rgba(99,102,241,0.45)]',
    activeLabel: 'text-indigo-50',
    hoverIcon:
      'text-slate-500 group-hover:text-indigo-300 group-hover:drop-shadow-[0_0_12px_rgba(99,102,241,0.35)]',
    hoverLabel:
      'text-slate-500 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-indigo-300 group-hover:to-blue-400',
  },
  cyan: {
    activeButton: 'bg-cyan-950/45 shadow-inner border-r-4 border-cyan-400',
    activeIcon: 'text-cyan-300 drop-shadow-[0_0_14px_rgba(34,211,238,0.45)]',
    activeLabel: 'text-cyan-50',
    hoverIcon:
      'text-slate-500 group-hover:text-cyan-300 group-hover:drop-shadow-[0_0_12px_rgba(34,211,238,0.35)]',
    hoverLabel:
      'text-slate-500 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-cyan-300 group-hover:to-blue-400',
  },
  default: {
    activeButton: 'bg-indigo-950/45 shadow-inner border-r-4 border-indigo-500',
    activeIcon: 'text-[#ffd24a] drop-shadow-[0_0_14px_rgba(251,191,36,0.45)]',
    activeLabel: 'text-[#f9f8f6]',
    hoverIcon:
      'text-slate-500 group-hover:text-amber-300 group-hover:drop-shadow-[0_0_12px_rgba(249,115,22,0.35)]',
    hoverLabel:
      'text-slate-500 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-orange-300 group-hover:to-yellow-400',
  },
};

export const NavItem = ({
  icon,
  label,
  active,
  onClick,
  isOpen,
  colorVariant = 'default',
}) => {
  const palette = NAV_COLOR_VARIANTS[colorVariant] || NAV_COLOR_VARIANTS.default;

  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center ${isOpen ? 'gap-4 px-6 py-5' : 'justify-center py-3.5 px-0'} transition-all group relative ${
        active ? palette.activeButton : 'hover:bg-[#111]'
      }`}
      title={!isOpen ? label : undefined}
    >
      <div
        className={`transition-all ${
          active ? palette.activeIcon : palette.hoverIcon
        }`}
      >
        {icon}
      </div>
      {isOpen && (
        <span
          className={`text-[12px] font-black uppercase tracking-[0.25em] transition-all ${
            active ? palette.activeLabel : palette.hoverLabel
          }`}
        >
          {label}
        </span>
      )}
    </button>
  );
};

export default NavItem;
