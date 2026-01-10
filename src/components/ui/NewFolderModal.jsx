/**
 * NewFolderModal Component
 * 
 * Modal for creating new folder with icon & color picker
 * Extracted from App.jsx (line 6503-6590)
 * 
 * Pure UI component - receives onSubmit callback, no vault/data logic
 * 
 * @format
 */

import React, { useState } from 'react';

// Default icon and color options
const FOLDER_ICONS = ['📁', '📂', '🗂️', '📄', '📝', '✏️', '📕', '📚', '📖', '🎯', '💡', '⭐', '🔥', '💎', '🎨', '🎭', '🎬', '📷'];
const FOLDER_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#06b6d4'];

export const NewFolderModal = ({ onClose, onSubmit }) => {
  const [title, setTitle] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('📁');
  const [selectedColor, setSelectedColor] = useState(null);
  
  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      title: title || 'Untitled Folder',
      icon: selectedIcon,
      folderColor: selectedColor,
    });
  };
  
  return (
    <form onSubmit={handleSubmit} className="space-y-8 animate-in slide-in-from-bottom-4">
      {/* Folder Name */}
      <div>
        <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Folder Name</label>
        <input 
          type="text" 
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="My New Folder" 
          className="w-full bg-black border border-white/5 rounded-2xl p-5 text-white outline-none focus:border-amber-600 shadow-inner text-lg font-black" 
          required 
          autoFocus
        />
      </div>
      
      {/* Icon Picker */}
      <div>
        <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Choose Icon</label>
        <div className="grid grid-cols-9 gap-2 p-4 bg-black/50 rounded-2xl border border-white/5">
          {FOLDER_ICONS.map(emoji => (
            <button 
              key={emoji}
              type="button"
              onClick={() => setSelectedIcon(emoji)}
              className={`text-2xl p-2 rounded-xl transition-all hover:bg-white/10 ${selectedIcon === emoji ? 'bg-amber-600/30 ring-2 ring-amber-500' : ''}`}
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>
      
      {/* Color Picker */}
      <div>
        <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Folder Glow Color</label>
        <div className="flex gap-3 p-4 bg-black/50 rounded-2xl border border-white/5">
          {FOLDER_COLORS.map((color, i) => (
            <button 
              key={i}
              type="button"
              onClick={() => setSelectedColor(color)}
              className={`w-8 h-8 rounded-full border-2 transition-all hover:scale-110 ${selectedColor === color ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : 'border-white/20'}`}
              style={{ backgroundColor: color }}
            />
          ))}
          <button 
            type="button"
            onClick={() => setSelectedColor(null)}
            className={`w-8 h-8 rounded-full border-2 border-dashed border-gray-600 transition-all hover:scale-110 flex items-center justify-center text-gray-600 text-xs ${selectedColor === null ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : ''}`}
          >
            ✕
          </button>
        </div>
      </div>
      
      {/* Preview */}
      <div className="flex items-center justify-center p-6 bg-[#0d0d0d] rounded-2xl border border-white/5">
        <div className="flex flex-col items-center gap-2">
          <span className="text-4xl" style={selectedColor ? {filter: `drop-shadow(0 0 10px ${selectedColor})`} : {}}>{selectedIcon}</span>
          <span className="text-sm font-black text-white">{title || 'Untitled Folder'}</span>
        </div>
      </div>
      
      <button type="submit" className="w-full bg-amber-600 text-white font-black py-5 rounded-[2rem] shadow-2xl shadow-amber-900/40 uppercase tracking-widest text-lg hover:bg-amber-500 transition-all">
        Create Folder
      </button>
    </form>
  );
};

export default NewFolderModal;
