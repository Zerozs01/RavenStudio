/** @format */

import React, { useState, useEffect, useRef } from "react";
import TurnIntoSection from "./block-context-menu/TurnIntoSection";
import AppearanceSection from "./block-context-menu/AppearanceSection";
import BlockActions from "./block-context-menu/BlockActions";

const BlockContextMenu = ({ editor, position, onClose }) => {
  const [activeSubmenu, setActiveSubmenu] = useState(null);
  const menuRef = useRef(null);
  const [adjustedPos, setAdjustedPos] = useState(position);

  // คำนวณพิกัดเพื่อแสดงผลเมนูคลิกขวาไม่ให้ตกขอบหน้าจอหลัก
  useEffect(() => {
    if (menuRef.current) {
      const rect = menuRef.current.getBoundingClientRect();
      let newY = position.y;
      let newX = position.x;

      // ป้องกันเมนูตกขอบด้านล่างของหน้าจอ
      if (rect.bottom > window.innerHeight) {
        newY = window.innerHeight - rect.height - 10;
      }
      // ป้องกันเมนูตกขอบด้านขวาของหน้าจอ
      if (rect.right > window.innerWidth) {
        newX = window.innerWidth - rect.width - 10;
      }

      setAdjustedPos({ x: newX, y: newY });
    }
  }, [position]);

  // จัดการการปิดเมนูเมื่อกดปุ่ม ESC หรือคลิกภายนอกพื้นที่เมนู
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose();
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  if (!editor || editor.isDestroyed) return null;

  return (
    <div
      ref={menuRef}
      className="fixed bg-[#1f1f1f] border border-white/10 rounded-xl shadow-2xl py-2 min-w-[200px] z-[999]"
      style={{ top: adjustedPos.y, left: adjustedPos.x }}
    >
      {/* 1. ปุ่มคำสั่งแปลงรูปชนิดบล็อก (Turn Into Options) */}
      <TurnIntoSection
        editor={editor}
        activeSubmenu={activeSubmenu}
        setActiveSubmenu={setActiveSubmenu}
        onClose={onClose}
      />

      {/* 2. ปุ่มคำสั่งปรับแต่งความสวยงามและสีสัน (Text & Block Colors) */}
      <AppearanceSection
        editor={editor}
        activeSubmenu={activeSubmenu}
        setActiveSubmenu={setActiveSubmenu}
        onClose={onClose}
      />

      <div className="border-t border-white/10 my-1.5 mx-2" />

      {/* 3. ปุ่มคำสั่งระดับบล็อก (Duplicate & Delete Actions) */}
      <BlockActions editor={editor} onClose={onClose} />
    </div>
  );
};

export default BlockContextMenu;
