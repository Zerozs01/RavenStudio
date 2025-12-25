/** @format */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Type, Palette, Copy, Trash2, Heading1, Heading2, Heading3,
  List, ListOrdered, Quote, Code, ChevronRight
} from 'lucide-react';

const BlockContextMenu = ({ editor, position, onClose }) => {
  const [showTurnInto, setShowTurnInto] = useState(false);
  const [showTextColor, setShowTextColor] = useState(false);
  const [showBgColor, setShowBgColor] = useState(false);
  const menuRef = useRef(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  // Close on Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const textColors = [
    { name: 'Default', color: '#ffffff' },
    { name: 'Gray', color: '#9ca3af' },
    { name: 'Red', color: '#ef4444' },
    { name: 'Orange', color: '#f97316' },
    { name: 'Yellow', color: '#eab308' },
    { name: 'Green', color: '#22c55e' },
    { name: 'Blue', color: '#3b82f6' },
    { name: 'Purple', color: '#8b5cf6' },
    { name: 'Pink', color: '#ec4899' },
  ];

  const bgColors = [
    { name: 'None', color: 'transparent' },
    { name: 'Gray', color: 'rgba(156, 163, 175, 0.2)' },
    { name: 'Red', color: 'rgba(239, 68, 68, 0.2)' },
    { name: 'Orange', color: 'rgba(249, 115, 22, 0.2)' },
    { name: 'Yellow', color: 'rgba(234, 179, 8, 0.2)' },
    { name: 'Green', color: 'rgba(34, 197, 94, 0.2)' },
    { name: 'Blue', color: 'rgba(59, 130, 246, 0.2)' },
    { name: 'Purple', color: 'rgba(139, 92, 246, 0.2)' },
    { name: 'Pink', color: 'rgba(236, 72, 153, 0.2)' },
  ];

  const turnIntoOptions = [
    { name: 'Text', icon: <Type size={14} />, action: () => editor.chain().focus().setParagraph().run() },
    { name: 'Heading 1', icon: <Heading1 size={14} />, action: () => editor.chain().focus().setNode('heading', { level: 1 }).run() },
    { name: 'Heading 2', icon: <Heading2 size={14} />, action: () => editor.chain().focus().setNode('heading', { level: 2 }).run() },
    { name: 'Heading 3', icon: <Heading3 size={14} />, action: () => editor.chain().focus().setNode('heading', { level: 3 }).run() },
    { name: 'Bullet List', icon: <List size={14} />, action: () => editor.chain().focus().toggleBulletList().run() },
    { name: 'Numbered List', icon: <ListOrdered size={14} />, action: () => editor.chain().focus().toggleOrderedList().run() },
    { name: 'Quote', icon: <Quote size={14} />, action: () => editor.chain().focus().toggleBlockquote().run() },
    { name: 'Code Block', icon: <Code size={14} />, action: () => editor.chain().focus().toggleCodeBlock().run() },
  ];

  const handleDuplicate = () => {
    const { state } = editor;
    const { selection } = state;
    const { $from, $to } = selection;
    
    // Get the current block
    const blockStart = $from.start($from.depth);
    const blockEnd = $from.end($from.depth);
    const slice = state.doc.slice(blockStart, blockEnd);
    
    // Insert after current block
    editor.chain().focus().insertContentAt(blockEnd + 1, slice.content.toJSON()).run();
    onClose();
  };

  const handleDelete = () => {
    const { state } = editor;
    const { selection } = state;
    const { $from } = selection;
    
    // Delete the current block
    const blockStart = $from.before($from.depth);
    const blockEnd = $from.after($from.depth);
    
    editor.chain().focus().deleteRange({ from: blockStart, to: blockEnd }).run();
    onClose();
  };

  const handleSetTextColor = (color) => {
    editor.chain().focus().setColor(color).run();
    onClose();
  };

  const handleSetBgColor = (color) => {
    if (color === 'transparent') {
      editor.chain().focus().unsetHighlight().run();
    } else {
      editor.chain().focus().setHighlight({ color }).run();
    }
    onClose();
  };

  const MenuItem = ({ icon, label, onClick, hasSubmenu, children }) => (
    <div
      className="relative group"
      onMouseEnter={() => {
        if (hasSubmenu === 'turnInto') { setShowTurnInto(true); setShowTextColor(false); setShowBgColor(false); }
        if (hasSubmenu === 'textColor') { setShowTextColor(true); setShowTurnInto(false); setShowBgColor(false); }
        if (hasSubmenu === 'bgColor') { setShowBgColor(true); setShowTurnInto(false); setShowTextColor(false); }
      }}
    >
      <button
        onClick={onClick}
        className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-gray-300 hover:bg-white/10 hover:text-white rounded transition-colors"
      >
        <span className="w-5 flex items-center justify-center text-gray-500">{icon}</span>
        <span className="flex-1 text-left">{label}</span>
        {hasSubmenu && <ChevronRight size={12} className="text-gray-600" />}
      </button>
      {children}
    </div>
  );

  const SubMenu = ({ show, children, align = 'right' }) => (
    show && (
      <div 
        className={`absolute top-0 ${align === 'right' ? 'left-full ml-1' : 'right-full mr-1'} bg-[#1a1a1a] border border-white/10 rounded-lg shadow-xl py-1.5 min-w-[160px] z-[1000]`}
      >
        {children}
      </div>
    )
  );

  const ColorOption = ({ name, color, onClick, type }) => (
    <button
      onClick={() => onClick(color)}
      className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-gray-300 hover:bg-white/10 hover:text-white rounded transition-colors"
    >
      {type === 'text' ? (
        <span className="w-5 h-5 flex items-center justify-center font-bold text-sm" style={{ color }}>A</span>
      ) : (
        <span className="w-5 h-5 rounded" style={{ backgroundColor: color, border: color === 'transparent' ? '1px dashed #444' : 'none' }} />
      )}
      <span>{name}</span>
    </button>
  );

  return (
    <div
      ref={menuRef}
      className="fixed bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl py-2 min-w-[200px] z-[999]"
      style={{ top: position.y, left: position.x }}
    >
      {/* Turn Into */}
      <MenuItem icon={<Type size={14} />} label="Turn into" hasSubmenu="turnInto">
        <SubMenu show={showTurnInto}>
          {turnIntoOptions.map((opt) => (
            <button
              key={opt.name}
              onClick={() => { opt.action(); onClose(); }}
              className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-gray-300 hover:bg-white/10 hover:text-white rounded transition-colors"
            >
              <span className="w-5 flex items-center justify-center text-gray-500">{opt.icon}</span>
              <span>{opt.name}</span>
            </button>
          ))}
        </SubMenu>
      </MenuItem>

      {/* Text Color */}
      <MenuItem icon={<Palette size={14} />} label="Text color" hasSubmenu="textColor">
        <SubMenu show={showTextColor}>
          {textColors.map((c) => (
            <ColorOption key={c.name} name={c.name} color={c.color} onClick={handleSetTextColor} type="text" />
          ))}
        </SubMenu>
      </MenuItem>

      {/* Background Color */}
      <MenuItem icon={<Palette size={14} />} label="Background" hasSubmenu="bgColor">
        <SubMenu show={showBgColor}>
          {bgColors.map((c) => (
            <ColorOption key={c.name} name={c.name} color={c.color} onClick={handleSetBgColor} type="bg" />
          ))}
        </SubMenu>
      </MenuItem>

      <div className="border-t border-white/10 my-1.5" />

      {/* Duplicate */}
      <MenuItem icon={<Copy size={14} />} label="Duplicate" onClick={handleDuplicate} />

      {/* Delete */}
      <MenuItem 
        icon={<Trash2 size={14} className="text-red-500" />} 
        label={<span className="text-red-400">Delete</span>} 
        onClick={handleDelete} 
      />
    </div>
  );
};

export default BlockContextMenu;
