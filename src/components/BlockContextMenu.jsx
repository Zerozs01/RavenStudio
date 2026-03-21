/** @format */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Type, Palette, Copy, Trash2, Heading1, Heading2, Heading3,
  List, ListOrdered, Quote, Code, ChevronRight, PaintBucket
} from 'lucide-react';

// สีสำหรับ Block Background (Notion-style)
const BLOCK_BG_COLORS = [
  { name: 'Default', bg: 'transparent', border: 'rgba(99, 102, 241, 0.2)', text: '#a5b4fc' },
  { name: 'Gray', bg: 'rgba(55, 55, 55, 0.8)', border: 'rgba(100, 100, 100, 0.3)', text: '#d1d5db' },
  { name: 'Brown', bg: 'rgba(68, 42, 30, 0.8)', border: 'rgba(120, 80, 50, 0.4)', text: '#fcd34d' },
  { name: 'Orange', bg: 'rgba(89, 54, 25, 0.8)', border: 'rgba(180, 100, 40, 0.4)', text: '#fdba74' },
  { name: 'Yellow', bg: 'rgba(80, 68, 22, 0.8)', border: 'rgba(200, 170, 50, 0.4)', text: '#fef08a' },
  { name: 'Green', bg: 'rgba(28, 56, 41, 0.8)', border: 'rgba(50, 150, 80, 0.4)', text: '#86efac' },
  { name: 'Blue', bg: 'rgba(24, 49, 73, 0.8)', border: 'rgba(50, 120, 180, 0.4)', text: '#93c5fd' },
  { name: 'Purple', bg: 'rgba(50, 35, 64, 0.8)', border: 'rgba(130, 80, 180, 0.4)', text: '#d8b4fe' },
  { name: 'Pink', bg: 'rgba(66, 32, 47, 0.8)', border: 'rgba(180, 80, 120, 0.4)', text: '#f9a8d4' },
  { name: 'Red', bg: 'rgba(66, 28, 29, 0.8)', border: 'rgba(180, 60, 60, 0.4)', text: '#fca5a5' },
];

const TEXT_COLORS = [
  { name: 'Default', color: '#ffffff' },
  { name: 'Gray', color: '#9ca3af' },
  { name: 'Brown', color: '#92674a' },
  { name: 'Orange', color: '#f97316' },
  { name: 'Yellow', color: '#eab308' },
  { name: 'Green', color: '#22c55e' },
  { name: 'Blue', color: '#3b82f6' },
  { name: 'Purple', color: '#8b5cf6' },
  { name: 'Pink', color: '#ec4899' },
  { name: 'Red', color: '#ef4444' },
];

const BlockContextMenu = ({ editor, position, onClose }) => {
  const [activeSubmenu, setActiveSubmenu] = useState(null);
  const menuRef = useRef(null);
  const [adjustedPos, setAdjustedPos] = useState(position);

  useEffect(() => {
    if (menuRef.current) {
      const rect = menuRef.current.getBoundingClientRect();
      let newY = position.y;
      let newX = position.x;

      // Prevent going off bottom screen
      if (rect.bottom > window.innerHeight) {
        newY = window.innerHeight - rect.height - 10;
      }
      // Prevent going off right screen
      if (rect.right > window.innerWidth) {
        newX = window.innerWidth - rect.width - 10;
      }

      setAdjustedPos({ x: newX, y: newY });
    }
  }, [position]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose();
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const handleTurnInto = (type, attrs = {}) => {
    const blockInfo = findSpecialBlockPos();
    if (blockInfo && blockInfo.node && blockInfo.node.type.name === 'toggleItem') {
      let contentBlocks = [];
      const summaryContent = blockInfo.node.childCount > 0 && blockInfo.node.child(0).type.name === "toggleSummary" 
        ? blockInfo.node.child(0).content.toJSON() || [] : [];
      if (blockInfo.node.childCount > 1 && blockInfo.node.child(1).type.name === "toggleContent") {
        blockInfo.node.child(1).forEach((child) => {
          contentBlocks.push(child.toJSON());
        });
      }
      editor.chain()
        .deleteRange({ from: blockInfo.pos, to: blockInfo.end })
        .insertContentAt(blockInfo.pos, [{ type: "paragraph", content: summaryContent }, ...contentBlocks])
        .setTextSelection(blockInfo.pos + 1)
        .run();
    }
    
    // Perform exact turn action
    const chain = editor.chain().focus();
    if (type === 'bulletList') chain.toggleBulletList().run();
    else if (type === 'orderedList') chain.toggleOrderedList().run();
    else if (type === 'blockquote') chain.toggleBlockquote().run();
    else if (type === 'codeBlock') chain.toggleCodeBlock().run();
    else if (type === 'paragraph') chain.setParagraph().run();
    else if (type === 'toggle') {
      let summaryContent = [];
      const title = blockInfo && blockInfo.node ? blockInfo.node.textContent : "";
      if (title.trim()) {
         summaryContent = [{ type: "text", text: title.trim() }];
      }

      editor
        .chain()
        .focus()
        .deleteRange({ from: blockInfo.pos, to: blockInfo.end })
        .insertContent({
          type: "toggleItem",
          attrs: { open: false },
          content: [
            { type: "toggleSummary", attrs: { level: attrs.level || null }, content: summaryContent },
            { type: "toggleContent", content: [{ type: "paragraph" }] },
          ],
        })
        .run();
    }
    else chain.setNode(type, attrs).run();
    
    onClose();
  };

  const turnIntoOptions = [
    { name: 'Text', icon: <Type size={14} />, action: () => handleTurnInto('paragraph'), isActive: editor.isActive('paragraph') && !editor.isActive('toggleSummary') },
    { name: 'Heading 1', icon: <Heading1 size={14} />, action: () => handleTurnInto('heading', { level: 1 }), isActive: editor.isActive('heading', { level: 1 }) },
    { name: 'Heading 2', icon: <Heading2 size={14} />, action: () => handleTurnInto('heading', { level: 2 }), isActive: editor.isActive('heading', { level: 2 }) },
    { name: 'Heading 3', icon: <Heading3 size={14} />, action: () => handleTurnInto('heading', { level: 3 }), isActive: editor.isActive('heading', { level: 3 }) },
    { name: 'Bullet List', icon: <List size={14} />, action: () => handleTurnInto('bulletList'), isActive: editor.isActive('bulletList') },
    { name: 'Numbered List', icon: <ListOrdered size={14} />, action: () => handleTurnInto('orderedList'), isActive: editor.isActive('orderedList') },
    { name: 'Quote', icon: <Quote size={14} />, action: () => handleTurnInto('blockquote'), isActive: editor.isActive('blockquote') },
    { name: 'Code Block', icon: <Code size={14} />, action: () => handleTurnInto('codeBlock'), isActive: editor.isActive('codeBlock') },
    { name: 'Toggle list', icon: <ChevronRight size={14} />, action: () => handleTurnInto('toggle'), isActive: editor.isActive('toggleSummary') && !editor.getAttributes("toggleSummary").level },
    { name: 'Toggle heading 1', icon: <div className="flex items-center"><ChevronRight size={12} className="mr-0.5"/><Heading1 size={14} /></div>, action: () => handleTurnInto('toggle', { level: 1 }), isActive: editor.isActive('toggleSummary') && editor.getAttributes("toggleSummary").level === 1 },
    { name: 'Toggle heading 2', icon: <div className="flex items-center"><ChevronRight size={12} className="mr-0.5"/><Heading2 size={14} /></div>, action: () => handleTurnInto('toggle', { level: 2 }), isActive: editor.isActive('toggleSummary') && editor.getAttributes("toggleSummary").level === 2 },
    { name: 'Toggle heading 3', icon: <div className="flex items-center"><ChevronRight size={12} className="mr-0.5"/><Heading3 size={14} /></div>, action: () => handleTurnInto('toggle', { level: 3 }), isActive: editor.isActive('toggleSummary') && editor.getAttributes("toggleSummary").level === 3 },
  ];

  // เปลี่ยนสี Block (Callout, Quote, Toggle)
  const handleSetBlockBgColor = (colorObj) => {
    const { state } = editor;
    const { selection } = state;
    const { $from } = selection;
    
    // หา parent node ที่เป็น special block
    for (let d = $from.depth; d > 0; d--) {
      const node = $from.node(d);
      const nodeType = node.type.name;
      
      // ถ้าเป็น Callout - ใช้ setCalloutBackground command
      if (nodeType === 'callout') {
        editor.commands.setCalloutBackground(
          colorObj.bg === 'transparent' ? null : colorObj.bg, 
          colorObj.bg === 'transparent' ? null : colorObj.border
        );
        onClose();
        return;
      }
      
      // ถ้าเป็น Toggle - ใช้ setToggleBackground command
      if (nodeType === 'toggleItem') {
        editor.commands.setToggleBackground(
          colorObj.bg === 'transparent' ? null : colorObj.bg, 
          colorObj.bg === 'transparent' ? null : colorObj.border
        );
        onClose();
        return;
      }
      
      // ถ้าเป็น Blockquote - ใช้ setBlockquoteBackground command
      if (nodeType === 'blockquote') {
        editor.commands.setBlockquoteBackground(
          colorObj.bg === 'transparent' ? null : colorObj.bg, 
          colorObj.bg === 'transparent' ? null : colorObj.border,
          colorObj.bg === 'transparent' ? null : colorObj.text
        );
        onClose();
        return;
      }
    }
    
    // ถ้าไม่ใช่ special block - ใส่ highlight ให้ทั้ง block
    if (colorObj.bg !== 'transparent') {
      const blockStart = $from.start($from.depth);
      const blockEnd = $from.end($from.depth);
      
      editor.chain()
        .focus()
        .setTextSelection({ from: blockStart, to: blockEnd })
        .setHighlight({ color: colorObj.bg })
        .run();
    }
    
    onClose();
  };

  const handleSetTextColor = (color) => {
    editor.chain().focus().setColor(color).run();
    onClose();
  };

  // หา special block parent (callout, toggleItem, blockquote)
  const findSpecialBlockPos = () => {
    const { state } = editor;
    const { selection } = state;
    const { $from } = selection;
    
    // หา special block
    for (let d = $from.depth; d > 0; d--) {
      const node = $from.node(d);
      const nodeType = node.type.name;
      
      if (['callout', 'toggleItem', 'blockquote'].includes(nodeType)) {
        try {
          return {
            node,
            pos: $from.before(d),
            end: $from.after(d),
            depth: d,
          };
        } catch (e) {
          // fallback if before/after fails
          continue;
        }
      }
    }
    
    // ไม่ใช่ special block - ใช้ current block
    // ตรวจสอบ depth ก่อน
    const safeDepth = Math.max(1, $from.depth);
    
    try {
      return {
        node: $from.node(safeDepth),
        pos: $from.before(safeDepth),
        end: $from.after(safeDepth),
        depth: safeDepth,
      };
    } catch (e) {
      // Fallback to start/end of block
      return {
        node: $from.parent,
        pos: $from.start(),
        end: $from.end(),
        depth: $from.depth,
      };
    }
  };

  const getActiveBgColor = () => {
    const blockInfo = findSpecialBlockPos();
    if (blockInfo && blockInfo.node && ['callout', 'toggleItem', 'blockquote'].includes(blockInfo.node.type.name)) {
      return blockInfo.node.attrs.backgroundColor || 'transparent';
    }
    return editor.getAttributes('highlight').color || 'transparent';
  };
  const activeBgColor = getActiveBgColor();

  const handleDuplicate = () => {
    try {
      const { state } = editor;
      const blockInfo = findSpecialBlockPos();
      
      const slice = state.doc.slice(blockInfo.pos, blockInfo.end);
      editor.chain().focus().insertContentAt(blockInfo.end, slice.content.toJSON()).run();
    } catch (e) {
      console.warn('Duplicate failed:', e);
    }
    onClose();
  };

  const handleDelete = () => {
    try {
      const blockInfo = findSpecialBlockPos();
      editor.chain().focus().deleteRange({ from: blockInfo.pos, to: blockInfo.end }).run();
    } catch (e) {
      console.warn('Delete failed:', e);
      // Fallback: delete current selection
      editor.chain().focus().deleteSelection().run();
    }
    onClose();
  };

  const MenuItem = ({ icon, label, onClick, submenu, children }) => {
    const [hovered, setHovered] = useState(false);
    
    return (
      <div
        className="relative"
        onMouseEnter={() => { 
          setHovered(true);
          if (submenu) setActiveSubmenu(submenu); 
        }}
        onMouseLeave={() => {
          // Delay closing submenu
          setTimeout(() => {
            if (!hovered && submenu) setActiveSubmenu(null);
          }, 100);
          setHovered(false);
        }}
      >
      <button
        onClick={onClick}
        className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-200 hover:bg-white/10 rounded-lg transition-colors"
      >
        <span className="w-5 flex items-center justify-center text-gray-400">{icon}</span>
        <span className="flex-1 text-left">{label}</span>
        {submenu && <ChevronRight size={14} className="text-gray-500" />}
      </button>
      {activeSubmenu === submenu && children}
    </div>
    );
  };

  const SubMenu = ({ children }) => {
    const submenuRef = useRef(null);
    const [style, setStyle] = useState({ top: 0, bottom: 'auto' });

    useEffect(() => {
      if (submenuRef.current) {
        const rect = submenuRef.current.getBoundingClientRect();
        // If submenu overflows bottom, stick to bottom
        if (rect.bottom > window.innerHeight) {
          setStyle({ top: 'auto', bottom: 0 });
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

  return (
    <div
      ref={menuRef}
      className="fixed bg-[#1f1f1f] border border-white/10 rounded-xl shadow-2xl py-2 min-w-[200px] z-[999]"
      style={{ top: adjustedPos.y, left: adjustedPos.x }}
    >
      {/* Turn Into */}
      <MenuItem icon={<Type size={14} />} label="Turn into" submenu="turnInto">
        <SubMenu>
          {turnIntoOptions.map((opt) => (
            <button
              key={opt.name}
              onClick={() => { opt.action(); onClose(); }}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-sm transition-colors rounded-lg group ${
              opt.isActive
                ? 'bg-indigo-600/20 text-white'
                : 'text-gray-200 hover:bg-white/10'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="w-5 flex items-center justify-center text-gray-400 shrink-0">{opt.icon}</span>
                <span className="whitespace-nowrap">{opt.name}</span>
              </div>
              {opt.isActive && (
                <div className="text-gray-500 group-hover:text-indigo-400 shrink-0 flex items-center justify-center pl-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                </div>
              )}
            </button>
          ))}
        </SubMenu>
      </MenuItem>

      {/* Text Color */}
      <MenuItem icon={<Palette size={14} />} label="Text color" submenu="textColor">
        <SubMenu>
          {TEXT_COLORS.map((c) => {
            const isActive = c.name === 'Default' 
              ? !editor.getAttributes('textStyle').color 
              : editor.getAttributes('textStyle').color === c.color;
            return (
            <button
              key={c.name}
              onClick={() => handleSetTextColor(c.color)}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-sm transition-colors rounded-lg group ${
              isActive
                ? 'bg-indigo-600/20 text-white'
                : 'text-gray-200 hover:bg-white/10'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="w-5 h-5 rounded flex items-center justify-center font-bold" style={{ color: c.color }}>A</span>
                <span>{c.name}</span>
              </div>
              {isActive && (
                <div className="text-gray-500 group-hover:text-indigo-400 shrink-0 flex items-center justify-center pl-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                </div>
              )}
            </button>
          )})}
        </SubMenu>
      </MenuItem>

      {/* Block Background Color */}
      <MenuItem icon={<PaintBucket size={14} />} label="Background" submenu="bgColor">
        <SubMenu>
          {BLOCK_BG_COLORS.map((c) => {
            const isActive = c.bg === activeBgColor;
            return (
            <button
              key={c.name}
              onClick={() => handleSetBlockBgColor(c)}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-sm transition-colors rounded-lg group ${
              isActive
                ? 'bg-indigo-600/20 text-white'
                : 'text-gray-200 hover:bg-white/10'
              }`}
            >
              <div className="flex items-center gap-3">
                <span 
                  className="w-5 h-5 rounded border" 
                  style={{ backgroundColor: c.bg === 'transparent' ? '#333' : c.bg, borderColor: c.border }}
                />
                <span>{c.name}</span>
              </div>
              {isActive && (
                <div className="text-gray-500 group-hover:text-indigo-400 shrink-0 flex items-center justify-center pl-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                </div>
              )}
            </button>
          )})}
        </SubMenu>
      </MenuItem>

      <div className="border-t border-white/10 my-1.5 mx-2" />

      {/* Duplicate */}
      <MenuItem icon={<Copy size={14} />} label="Duplicate" onClick={handleDuplicate} />

      {/* Delete */}
      <MenuItem 
        icon={<Trash2 size={14} className="text-red-400" />} 
        label={<span className="text-red-400">Delete</span>} 
        onClick={handleDelete} 
      />
    </div>
  );
};

export default BlockContextMenu;
