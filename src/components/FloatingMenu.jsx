/** @format */

import React, { useState, useEffect, useRef } from 'react';
import { Bold, Italic, Underline, Strikethrough, Code, Highlighter } from 'lucide-react';

const FloatingMenu = ({ editor }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [showColors, setShowColors] = useState(false);
  const [showBgColors, setShowBgColors] = useState(false);
  const menuRef = useRef(null);

  const textColors = [
    // แถว 1: น้ำตาล, แดง, ส้ม, เหลือง
    { name: 'Brown', color: '#c08457' },
    { name: 'Red', color: '#ff7369' },
    { name: 'Orange', color: '#ff9b57' },
    { name: 'Yellow', color: '#ffd043' },
    // แถว 2: เขียว, เขียวออกฟ้า, ฟ้า, น้ำเงิน
    { name: 'Green', color: '#52c48e' },
    { name: 'Teal', color: '#38d9a9' },
    { name: 'Sky', color: '#63b3ed' },
    { name: 'Blue', color: '#4299e1' },
    // แถว 3: ม่วง, ชมพู, เทา, ขาว
    { name: 'Purple', color: '#b794f4' },
    { name: 'Pink', color: '#f687b3' },
    { name: 'Gray', color: '#94a3b8' },
    { name: 'White', color: '#f8fafc' },
  ];

  const bgColors = [
    // แถว 1: น้ำตาล, แดง, ส้ม, เหลือง
    { name: 'Brown', color: 'rgba(180, 83, 9, 0.4)' },
    { name: 'Red', color: 'rgba(239, 68, 68, 0.35)' },
    { name: 'Orange', color: 'rgba(251, 146, 60, 0.35)' },
    { name: 'Yellow', color: 'rgba(234, 179, 8, 0.35)' },
    // แถว 2: เขียว, เขียวออกฟ้า, ฟ้า, น้ำเงิน
    { name: 'Green', color: 'rgba(34, 197, 94, 0.35)' },
    { name: 'Teal', color: 'rgba(20, 184, 166, 0.35)' },
    { name: 'Sky', color: 'rgba(56, 189, 248, 0.35)' },
    { name: 'Blue', color: 'rgba(59, 130, 246, 0.35)' },
    // แถว 3: ม่วง, ชมพู, เทา Antigravity (#3c3c3c), เทาเข้ม Antigravity (#2d2d2d)
    { name: 'Purple', color: 'rgba(139, 92, 246, 0.35)' },
    { name: 'Pink', color: 'rgba(217, 70, 239, 0.32)' },
    { name: 'Gray', color: '#3c3c3c' },
    { name: 'Dark Gray', color: '#2d2d2d' },
  ];

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    
    // === GUARD: Wait for editor view to be available ===
    try {
      if (!editor.view || !editor.view.dom) {
        return;
      }
    } catch (e) {
      return;
    }

    let isDragging = false;

    const handleMouseDown = () => {
      isDragging = true;
      setIsVisible(false);
    };

    const handleMouseUp = () => {
      setTimeout(() => {
        isDragging = false;
        updateMenuPosition();
      }, 10);
    };

    const updateMenuPosition = () => {
      if (isDragging) return;
      
      try {
        if (!editor.view || !editor.state) return;
      } catch (e) {
        return;
      }
      
      const { from, to, empty } = editor.state.selection;
      
      if (empty || from === to) {
        setIsVisible(false);
        return;
      }

      const selectedText = editor.state.doc.textBetween(from, to, '');
      if (!selectedText || selectedText.length === 0) {
        setIsVisible(false);
        return;
      }

      const { view } = editor;
      const start = view.coordsAtPos(from);
      const end = view.coordsAtPos(to);
      
      const left = Math.max(20, (start.left + end.left) / 2 - 140);
      const top = start.top - 55;

      setPosition({ top: Math.max(10, top), left });
      setIsVisible(true);
    };

    let editorElement;
    try {
      editorElement = editor.view.dom;
    } catch (e) {
      return;
    }
    
    editorElement.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mouseup', handleMouseUp);
    editor.on('blur', () => { setIsVisible(false); setShowColors(false); setShowBgColors(false); });

    return () => {
      if (editorElement) {
        editorElement.removeEventListener('mousedown', handleMouseDown);
      }
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [editor, editor?.view]);

  if (!editor || editor.isDestroyed || !isVisible) return null;

  const ToolBtn = ({ onClick, isActive, children, title }) => (
    <button
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); onClick(); }}
      onMouseDown={(e) => e.preventDefault()}
      title={title}
      className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${
        isActive 
          ? 'bg-indigo-600 text-white' 
          : 'text-gray-300 hover:bg-white/15 hover:text-white'
      }`}
    >
      {children}
    </button>
  );

  return (
    <div
      ref={menuRef}
      className="fixed bg-[#252525] border border-white/15 rounded-xl shadow-2xl p-1.5 flex items-center gap-1 z-[1000]"
      style={{ top: position.top, left: position.left }}
      onMouseDown={(e) => e.preventDefault()}
    >
      <ToolBtn 
        onClick={() => editor.chain().focus().toggleBold().run()}
        isActive={editor.isActive('bold')}
        title="Bold (Ctrl+B)"
      >
        <Bold size={16} />
      </ToolBtn>

      <ToolBtn 
        onClick={() => editor.chain().focus().toggleItalic().run()}
        isActive={editor.isActive('italic')}
        title="Italic (Ctrl+I)"
      >
        <Italic size={16} />
      </ToolBtn>

      <ToolBtn 
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        isActive={editor.isActive('underline')}
        title="Underline (Ctrl+U)"
      >
        <Underline size={16} />
      </ToolBtn>

      <ToolBtn 
        onClick={() => editor.chain().focus().toggleStrike().run()}
        isActive={editor.isActive('strike')}
        title="Strikethrough"
      >
        <Strikethrough size={16} />
      </ToolBtn>

      <ToolBtn 
        onClick={() => editor.chain().focus().toggleCode().run()}
        isActive={editor.isActive('code')}
        title="Code"
      >
        <Code size={16} />
      </ToolBtn>

      <div className="w-px h-6 bg-white/15 mx-0.5" />

      {/* Text Color */}
      <div className="relative">
        <ToolBtn 
          onClick={() => { setShowColors(!showColors); setShowBgColors(false); }}
          isActive={showColors}
          title="Text Color"
        >
          <span className="font-bold text-sm" style={{ color: editor.getAttributes('textStyle').color || '#fff' }}>A</span>
        </ToolBtn>
        {showColors && (
          <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 bg-[#2d2d2d] border border-white/10 rounded-xl shadow-2xl p-2 z-[1001] min-w-[136px] animate-in zoom-in-95">
            <div className="grid grid-cols-4 gap-1.5">
              {textColors.map((c) => (
                <button
                  key={c.name}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => { editor.chain().focus().setColor(c.color).run(); setShowColors(false); }}
                  title={c.name}
                  className="w-7 h-7 rounded-md hover:scale-110 hover:bg-[#3c3c3c] transition-all flex items-center justify-center border border-white/10"
                  style={{ color: c.color }}
                >
                  <span className="font-bold text-sm">A</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Highlight Color */}
      <div className="relative">
        <ToolBtn 
          onClick={() => { setShowBgColors(!showBgColors); setShowColors(false); }}
          isActive={showBgColors}
          title="Highlight"
        >
          <Highlighter size={16} />
        </ToolBtn>
        {showBgColors && (
          <div className="absolute top-full right-0 mt-2 bg-[#2d2d2d] border border-white/10 rounded-xl shadow-2xl p-2 z-[1001] min-w-[136px] flex flex-col gap-1.5 animate-in zoom-in-95">
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                editor.chain().focus().unsetHighlight().run();
                setShowBgColors(false);
              }}
              className="w-full py-1 px-2 rounded-md hover:bg-[#3c3c3c] transition-colors flex items-center justify-center gap-1.5 text-xs text-zinc-300 hover:text-white border border-white/10"
              title="Remove Highlight"
            >
              <span className="text-[10px] text-zinc-400 font-bold">✕</span>
              <span className="text-[11px] font-medium">ล้างไฮไลท์</span>
            </button>
            <div className="grid grid-cols-4 gap-1.5">
              {bgColors.map((c) => (
                <button
                  key={c.name}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => { 
                    editor.chain().focus().setHighlight({ color: c.color }).run();
                    setShowBgColors(false); 
                  }}
                  title={c.name}
                  className="w-7 h-7 rounded-md hover:scale-110 hover:border-white/40 transition-all border border-white/10"
                  style={{ backgroundColor: c.color }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FloatingMenu;
