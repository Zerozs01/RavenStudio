/**
 * PlacesPage.jsx
 * Global Locations/World Setting Management
 * Extracted from App.jsx for better maintainability
 */

import React from 'react';
import { usePlaceStore } from '../../stores';
import { Plus, Edit3, Trash2 } from 'lucide-react';

const PlacesPage = ({ setModals }) => {
  const { getActivePlaces, setDeleteGlobalPlaceConfirm } = usePlaceStore();
  const activePlaces = getActivePlaces();

  return (
    <div className="max-w-6xl mx-auto space-y-12 animate-in fade-in pb-40">
      {/* Header */}
      <div className="flex justify-between items-center border-l-4 border-[#96E7F9] pl-6">
        <div>
          <h3 className="text-3xl font-black italic uppercase tracking-widest text-white">World Setting</h3>
          <p className="text-[10px] text-gray-500 font-mono uppercase tracking-[0.2em]">Locations & Atmosphere</p>
        </div>
        <button 
          onClick={() => setModals({active: 'addPlace', data: null})} 
          className="bg-[#96E7F9] hover:brightness-110 px-6 py-2.5 rounded-xl text-[#111] font-black text-[10px] shadow-[0_0_20px_rgba(150,231,249,0.3)]"
        >
          <Plus size={14} className="inline mr-2"/> NEW LOCATION
        </button>
      </div>
      
      {/* Empty State */}
      {activePlaces.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed border-[#1a1a1a] rounded-3xl">
          <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-emerald-900/20 flex items-center justify-center">
            <Plus size={32} className="text-emerald-600"/>
          </div>
          <p className="text-lg font-black text-gray-600 uppercase tracking-widest">ยังไม่มีสถานที่</p>
          <p className="text-xs text-gray-700 mt-2">กดปุ่ม "NEW LOCATION" เพื่อสร้างสถานที่ใหม่</p>
        </div>
      ) : (
        /* Places Grid */
        <div className="grid grid-cols-2 gap-10">
          {activePlaces.map(place => (
            <PlaceCard 
              key={place.id}
              place={place}
              onEdit={() => setModals({active: 'editPlace', data: place})}
              onDelete={() => setDeleteGlobalPlaceConfirm({ place, inputValue: '' })}
            />
          ))}
        </div>
      )}
    </div>
  );
};

/**
 * Place Card Component
 */
const PlaceCard = ({ place, onEdit, onDelete }) => {
  return (
    <div className="group relative h-72 rounded-[2rem] overflow-hidden bg-[#0a0a0a] border border-[#1a1a1a] shadow-2xl hover:border-[#96E7F9]/50 transition-all hover:shadow-lg hover:shadow-[#96E7F9]/10 cursor-pointer">
      {/* Background Image */}
      <div 
        className="absolute inset-0 bg-cover bg-center opacity-50 group-hover:opacity-30 transition-all duration-700 group-hover:scale-110" 
        style={{backgroundImage: place.cover ? `url(${place.cover})` : 'none'}}
      >
        {!place.cover && <div className="w-full h-full bg-gradient-to-br from-emerald-900/10 to-black"></div>}
      </div>
      
      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent"></div>
      
      {/* Content */}
      <div className="absolute inset-0 p-8 flex flex-col justify-end">
        <div className="mb-auto flex justify-between items-start">
          <span className="bg-black/50 backdrop-blur px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest text-emerald-500 border border-emerald-900/30">
            {place.type || 'Unknown Type'}
          </span>
          <div className="flex gap-2">
            <button 
              onClick={onEdit} 
              className="p-2 rounded-full bg-black/50 backdrop-blur text-white opacity-0 group-hover:opacity-100 transition-all hover:bg-emerald-600"
            >
              <Edit3 size={14}/>
            </button>
            <button 
              onClick={onDelete} 
              className="p-2 rounded-full bg-black/50 backdrop-blur text-white opacity-0 group-hover:opacity-100 transition-all hover:bg-red-600" 
              title="ลบสถานที่"
            >
              <Trash2 size={14}/>
            </button>
          </div>
        </div>
        
        <h3 className="text-3xl font-black italic text-white mb-2 uppercase tracking-tighter">{place.name}</h3>
        <div className="h-0 group-hover:h-auto overflow-hidden transition-all duration-500">
          <p className="text-xs text-gray-400 leading-relaxed font-serif italic border-l-2 border-emerald-600 pl-4 opacity-0 group-hover:opacity-100 transition-opacity delay-100">
            {place.desc}
          </p>
        </div>
      </div>
    </div>
  );
};

export default PlacesPage;
