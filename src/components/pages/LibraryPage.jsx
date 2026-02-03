/**
 * LibraryPage.jsx
 * Knowledge Archive - Library Documents Management
 * Extracted from App.jsx for better maintainability
 */

import React from 'react';
import { Plus } from 'lucide-react';

const LibraryPage = ({
  dbLibrary,
  setModals
}) => {
  return (
    <div className="max-w-4xl mx-auto space-y-12 animate-in fade-in pb-40">
      {/* Header */}
      <div className="flex justify-between items-center border-l-4 border-purple-600 pl-6">
        <h3 className="text-3xl font-black italic uppercase tracking-widest text-white">Knowledge Archive</h3>
        <button 
          onClick={() => setModals({active: 'addDoc', data: null})} 
          className="bg-purple-600 px-5 py-2.5 rounded-xl text-white font-black text-[10px]"
        >
          <Plus size={16} className="inline mr-2"/> ADD DOC
        </button>
      </div>
      
      {/* Empty State */}
      {dbLibrary.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed border-[#1a1a1a] rounded-3xl">
          <div className="text-6xl mb-6">📚</div>
          <p className="text-lg font-black text-gray-600 uppercase tracking-widest">ยังไม่มีเอกสาร</p>
          <p className="text-xs text-gray-700 mt-2">กดปุ่ม "ADD DOC" เพื่อเพิ่มเอกสารใหม่</p>
        </div>
      ) : (
        /* Library Grid */
        <div className="grid grid-cols-2 gap-8">
          {dbLibrary.map(lib => (
            <LibraryCard key={lib.id} lib={lib} />
          ))}
        </div>
      )}
    </div>
  );
};

/**
 * Library Card Component
 */
const LibraryCard = ({ lib }) => {
  return (
    <div className="p-10 bg-[#0d0d0d] border border-[#1a1a1a] rounded-[2.5rem] relative group shadow-2xl">
      {/* Tags */}
      <div className="flex gap-2 mb-6">
        {(lib.tags || []).map(t => (
          <span 
            key={t} 
            className="text-[9px] px-3 py-1 rounded-full bg-purple-900/20 text-purple-400 font-black border border-purple-800/30 uppercase"
          >
            {t}
          </span>
        ))}
      </div>
      
      {/* Title */}
      <h4 className="text-2xl font-black text-white italic mb-4">{lib.title}</h4>
      
      {/* Description */}
      <p className="text-sm text-gray-500 italic leading-relaxed">{lib.desc}</p>
    </div>
  );
};

export default LibraryPage;
