/**
 * AtlasPage.jsx
 * Physicality Atlas - Pose Library Management
 * Extracted from App.jsx for better maintainability
 */

import React from 'react';
import { Plus, Edit3 } from 'lucide-react';

const AtlasPage = ({
  dbAtlas,
  setModals,
  insertText
}) => {
  const categoryKeys = Object.keys(dbAtlas);

  return (
    <div className="max-w-5xl mx-auto space-y-16 pb-40 animate-in fade-in">
      {/* Header */}
      <div className="flex justify-between items-center border-l-4 border-indigo-600 pl-6">
        <h3 className="text-3xl font-black italic uppercase tracking-widest text-white">Physicality Atlas</h3>
        <button 
          onClick={() => setModals({active: 'addPose', data: null})} 
          className="bg-indigo-600 px-6 py-2.5 rounded-xl text-white font-black text-[10px] shadow-lg shadow-indigo-900/40"
        >
          <Plus size={16} className="inline mr-2"/> NEW POSE
        </button>
      </div>
      
      {/* Empty State */}
      {categoryKeys.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed border-[#1a1a1a] rounded-3xl">
          <div className="text-6xl mb-6">🧘</div>
          <p className="text-lg font-black text-gray-600 uppercase tracking-widest">ยังไม่มีท่าทาง</p>
          <p className="text-xs text-gray-700 mt-2">กดปุ่ม "NEW POSE" เพื่อเพิ่มท่าทางใหม่</p>
        </div>
      ) : (
        /* Categories */
        categoryKeys.map(key => (
          <div key={key} className="space-y-8">
            <div className="flex items-center justify-between border-b border-[#1a1a1a] pb-4">
              <h4 className="text-xs font-black text-gray-600 uppercase tracking-[0.4em]">
                {key.replace('_', ' ')}
              </h4>
            </div>
            <div className="grid grid-cols-3 gap-8">
              {dbAtlas[key].map(pose => (
                <PoseCard 
                  key={pose.id || pose.name}
                  pose={pose}
                  onEdit={() => setModals({active: 'editPose', data: pose})}
                  onApply={() => insertText(`[ท่า ${pose.name}]`)}
                />
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
};

/**
 * Pose Card Component
 */
const PoseCard = ({ pose, onEdit, onApply }) => {
  return (
    <div className="p-8 bg-[#0d0d0d] border border-[#1a1a1a] rounded-[3.5rem] flex flex-col items-center text-center relative group overflow-hidden hover:border-indigo-500 transition-all shadow-2xl">
      {/* Edit Button */}
      <button 
        onClick={onEdit} 
        className="absolute top-8 right-8 p-2 rounded-full bg-[#111] text-gray-600 hover:text-white opacity-0 group-hover:opacity-100 transition-all shadow-xl"
      >
        <Edit3 size={14}/>
      </button>
      
      {/* Icon */}
      <span className="text-7xl mb-10 group-hover:scale-110 transition-transform duration-700">
        {pose.icon}
      </span>
      
      {/* Name */}
      <span className="font-black text-2xl text-white mb-2 italic tracking-tighter uppercase">
        {pose.name}
      </span>
      
      {/* Target Badge */}
      <div className="px-5 py-1.5 rounded-full bg-indigo-950/20 border border-indigo-900/30 text-[10px] text-indigo-400 font-black mb-10 uppercase">
        Target: {pose.target}
      </div>
      
      {/* Apply Button */}
      <button 
        onClick={onApply} 
        className="text-[10px] font-black uppercase text-indigo-500 hover:text-white border-t border-white/5 w-full pt-6 tracking-[0.2em] transition-all"
      >
        Apply Artifact
      </button>
    </div>
  );
};

export default AtlasPage;
