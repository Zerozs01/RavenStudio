/**
 * NewTagModal Component
 * 
 * Modal for creating new tag with color picker
 * Extracted from App.jsx (line 6592-6657)
 * 
 * Pure UI component - receives onSubmit callback, no vault/data logic
 * 
 * @format
 */

import React, { useState } from 'react';

// Default color options
const TAG_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#06b6d4', '#84cc16', '#f97316'];

export const NewTagModal = ({ parentId, onClose, onSubmit }) => {
  const [title, setTitle] = useState('');
  const [selectedColor, setSelectedColor] = useState('#6366f1');
  
  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      title: title || 'Untitled Tag',
      color: selectedColor,
    });
  };
  
  return (
    <form onSubmit={handleSubmit} className="space-y-8 animate-in slide-in-from-bottom-4">
      {/* Tag Name */}
      <div>
        <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Tag Name</label>
        <input 
          type="text" 
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter tag name..." 
          className="w-full bg-black border border-white/5 rounded-2xl p-5 text-white outline-none focus:border-purple-600 shadow-inner text-lg font-black" 
          required 
          autoFocus
        />
      </div>
      
      {/* Color Picker */}
      <div>
        <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Tag Color</label>
        <div className="flex flex-wrap gap-3 p-4 bg-black/50 rounded-2xl border border-white/5">
          {TAG_COLORS.map((color, i) => (
            <button 
              key={i}
              type="button"
              onClick={() => setSelectedColor(color)}
              className={`w-8 h-8 rounded-full border-2 transition-all hover:scale-110 ${selectedColor === color ? 'ring-2 ring-white ring-offset-2 ring-offset-black scale-110' : 'border-white/20'}`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>
      
      {/* Preview */}
      <div className="flex items-center justify-center p-6 bg-[#0d0d0d] rounded-2xl border border-white/5">
        <div className="flex items-center gap-3">
          <div 
            className="w-10 h-10 rounded-full flex items-center justify-center text-white text-lg font-black"
            style={{ backgroundColor: selectedColor }}
          >
            #
          </div>
          <span className="text-lg font-black text-white">{title || 'Untitled Tag'}</span>
        </div>
      </div>
      
      <button type="submit" className="w-full bg-purple-600 text-white font-black py-5 rounded-[2rem] shadow-2xl shadow-purple-900/40 uppercase tracking-widest text-lg hover:bg-purple-500 transition-all">
        Create Tag
      </button>
    </form>
  );
};

export default NewTagModal;

