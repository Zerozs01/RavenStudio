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
    { name: 'Default', color: '#f8fafc' },
    { name: 'Slate', color: '#94a3b8' },
    { name: 'Amber', color: '#fbbf24' },
    { name: 'Orange', color: '#fb923c' },
    { name: 'Cyan', color: '#22d3ee' },
    { name: 'Blue', color: '#3b82f6' },
    { name: 'Violet', color: '#8b5cf6' },
    { name: 'Magenta', color: '#d946ef' },
  ];

  const bgColors = [
    { name: 'None', color: 'transparent' },
    { name: 'Slate', color: 'rgba(148, 163, 184, 0.28)' },
    { name: 'Amber', color: 'rgba(251, 191, 36, 0.28)' },
    { name: 'Orange', color: 'rgba(251, 146, 60, 0.28)' },
    { name: 'Cyan', color: 'rgba(34, 211, 238, 0.24)' },
    { name: 'Blue', color: 'rgba(59, 130, 246, 0.24)' },
    { name: 'Violet', color: 'rgba(139, 92, 246, 0.24)' },
    { name: 'Magenta', color: 'rgba(217, 70, 239, 0.22)' },
  ];

  useEffect(() => {
    if (!editor) return;
    
    // === GUARD: Wait for editor view to be available ===
    // editor.view may throw error if accessed too early
    try {
      if (!editor.view || !editor.view.dom) {
        return;
      }
    } catch (e) {
      // editor.view throws when not ready
      return;
    }

    let isDragging = false;

    const handleMouseDown = () => {
      isDragging = true;
      setIsVisible(false);
    };

    const handleMouseUp = () => {
      // Small delay to ensure selection is complete
      setTimeout(() => {
        isDragging = false;
        updateMenuPosition();
      }, 10);
    };

    const updateMenuPosition = () => {
      if (isDragging) return;
      
      // Guard against unmounted editor
      try {
        if (!editor.view || !editor.state) return;
      } catch (e) {
        return;
      }
      
      const { from, to, empty } = editor.state.selection;
      
      // Only show if there's actual text selected
      if (empty || from === to) {
        setIsVisible(false);
        return;
      }

      // Check if selection has content (not just cursor)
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

    // Listen to mouse events on editor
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

  if (!editor || !isVisible) return null;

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
          <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 bg-[#1f1f1f] border border-white/10 rounded-lg shadow-xl p-2 grid grid-cols-3 gap-1.5 z-[1001] min-w-[100px]">
            {textColors.map((c) => (
              <button
                key={c.name}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => { editor.chain().focus().setColor(c.color).run(); setShowColors(false); }}
                title={c.name}
                className="w-7 h-7 rounded-md hover:scale-110 transition-transform flex items-center justify-center border border-white/10"
                style={{ color: c.color }}
              >
                <span className="font-bold text-sm">A</span>
              </button>
            ))}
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
          <div className="absolute top-full right-0 mt-2 bg-[#1f1f1f] border border-white/10 rounded-lg shadow-xl p-2 grid grid-cols-3 gap-1.5 z-[1001] min-w-[100px]">
            {bgColors.map((c) => (
              <button
                key={c.name}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => { 
                  if (c.color === 'transparent') {
                    editor.chain().focus().unsetHighlight().run();
                  } else {
                    editor.chain().focus().setHighlight({ color: c.color }).run();
                  }
                  setShowBgColors(false); 
                }}
                title={c.name}
                className="w-7 h-7 rounded-md hover:scale-110 transition-transform border border-white/10"
                style={{ backgroundColor: c.color === 'transparent' ? '#333' : c.color }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default FloatingMenu;
