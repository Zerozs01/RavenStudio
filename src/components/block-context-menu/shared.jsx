/** @format */

import React, { useState, useEffect, useRef } from "react";
import { ChevronRight } from "lucide-react";

export const MenuItem = ({
  icon,
  label,
  onClick,
  submenu,
  activeSubmenu,
  setActiveSubmenu,
  children,
}) => {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className="relative"
      onMouseEnter={() => {
        setHovered(true);
        if (submenu && setActiveSubmenu) setActiveSubmenu(submenu);
      }}
      onMouseLeave={() => {
        // Delay closing submenu
        setTimeout(() => {
          if (!hovered && submenu && setActiveSubmenu) {
            setActiveSubmenu(null);
          }
        }, 100);
        setHovered(false);
      }}
    >
      <button
        onClick={onClick}
        className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-200 hover:bg-white/10 rounded-lg transition-colors"
      >
        <span className="w-5 flex items-center justify-center text-gray-400">
          {icon}
        </span>
        <span className="flex-1 text-left">{label}</span>
        {submenu && <ChevronRight size={14} className="text-gray-500" />}
      </button>
      {activeSubmenu === submenu && children}
    </div>
  );
};

export const SubMenu = ({ children }) => {
  const submenuRef = useRef(null);
  const [style, setStyle] = useState({ top: 0, bottom: "auto" });

  useEffect(() => {
    if (submenuRef.current) {
      const rect = submenuRef.current.getBoundingClientRect();
      // If submenu overflows bottom, stick to bottom
      if (rect.bottom > window.innerHeight) {
        setStyle({ top: "auto", bottom: 0 });
      }
    }
  }, []);

  return (
    <div
      ref={submenuRef}
      className="absolute left-full ml-1 bg-[#1f1f1f] border border-white/10 rounded-xl shadow-2xl py-2 min-w-[180px] z-[1000] max-h-[300px] overflow-y-auto custom-scrollbar"
      style={style}
    >
      {children}
    </div>
  );
};
