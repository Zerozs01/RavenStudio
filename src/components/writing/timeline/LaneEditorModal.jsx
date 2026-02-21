/** @format */

/**
 * LaneEditorModal — Modal for editing timeline lane properties
 */

import React, { useState, useRef, useEffect } from 'react';
import { X } from 'lucide-react';
import { LANE_COLORS } from './timelineConstants';

const LaneEditorModal = ({ lane, onSave, onDelete, onClose }) => {
  const [name, setName] = useState(lane?.name || '');
  const [color, setColor] = useState(lane?.color || LANE_COLORS[0].color);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  const handleSave = () => {
    onSave?.({ ...lane, name, color });
    onClose?.();
  };

  const handleDelete = () => {
    onDelete?.(lane.id);
    onClose?.();
  };

  return (
    <div 
      className="fixed inset-0 bg-black/70 flex items-center justify-center z-[100]"
      onClick={onClose}
    >
      <div 
        className="bg-[#1a1a1a] border border-white/10 rounded-xl p-5 w-80 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-white">Edit Lane</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-white">
            <X size={14} />
          </button>
        </div>

        {/* Delete Confirmation */}
        {showDeleteConfirm ? (
          <div className="bg-red-950/30 border border-red-500/30 rounded-lg p-4 mb-4">
            <p className="text-sm text-red-300 mb-3">
              ลบ lane "{lane.name}" หรือไม่?
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-3 py-1.5 text-[10px] font-bold text-gray-400 hover:text-white transition-colors"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleDelete}
                className="px-3 py-1.5 text-[10px] font-bold bg-red-600 hover:bg-red-500 text-white rounded-lg transition-colors"
              >
                ลบเลย
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Lane Name */}
            <div className="mb-4">
              <label className="block text-[9px] text-gray-500 uppercase tracking-widest mb-1">
                Lane Name
              </label>
              <input
                ref={inputRef}
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
                placeholder="Enter lane name..."
              />
            </div>

            {/* Color Picker */}
            <div className="mb-4">
              <label className="block text-[9px] text-gray-500 uppercase tracking-widest mb-2">
                Color
              </label>
              <div className="flex flex-wrap gap-2">
                {LANE_COLORS.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setColor(c.color)}
                    className={`w-8 h-8 rounded-lg transition-all ${
                      color === c.color 
                        ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1a1a1a] scale-110' 
                        : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.color }}
                    title={c.name}
                  />
                ))}
              </div>
            </div>
          </>
        )}

        {/* Actions */}
        {!showDeleteConfirm && (
          <div className="flex items-center justify-between pt-3 border-t border-white/10">
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="px-3 py-1.5 text-[10px] font-bold text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
            >
              Delete Lane
            </button>
            <div className="flex gap-2">
              <button
                onClick={onClose}
                className="px-3 py-1.5 text-[10px] font-bold text-gray-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-1.5 text-[10px] font-bold bg-amber-600 hover:bg-amber-500 text-white rounded-lg transition-colors"
              >
                Save
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LaneEditorModal;
