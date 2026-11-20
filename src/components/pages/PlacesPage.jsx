/**
 * PlacesPage.jsx
 * Global Locations/World Setting Management
 * High-end executive design for RavenStudio
 */

import React, { useState, useMemo } from 'react';
import { usePlaceStore, useUIStore } from '../../stores';
import { Plus, Edit3, Trash2, MapPin, Compass, Search } from 'lucide-react';

const PlacesPage = (props) => {
  const storeSetModals = useUIStore((state) => state.setModals);
  const setModals = props.setModals ?? storeSetModals;
  const { dbPlaces, getActivePlaces, setDeleteGlobalPlaceConfirm } = usePlaceStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 150);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const activePlaces = useMemo(() => {
    return getActivePlaces();
  }, [dbPlaces, getActivePlaces]);

  const filteredPlaces = useMemo(() => {
    return activePlaces.filter(p => {
      if (!debouncedSearch) return true;
      const q = debouncedSearch.toLowerCase();
      return (
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.type && p.type.toLowerCase().includes(q)) ||
        (p.desc && p.desc.toLowerCase().includes(q))
      );
    });
  }, [activePlaces, debouncedSearch]);

  return (
    <div className="w-full h-full flex flex-col overflow-y-auto custom-scrollbar font-sans pb-40 animate-in fade-in duration-300">
      {/* Top Page Header (Full Width Edge-to-Edge) */}
      <div className="w-full border-b border-[#212638] bg-gradient-to-r from-[#141824] via-[#0f121d] to-[#0a0c13] px-6 py-4 shadow-xl sticky top-0 z-20 backdrop-blur-md electron-drag">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 w-full">
          {/* Title & Subtitle */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
              <MapPin size={18} />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h3 className="text-xl font-black italic uppercase tracking-wider bg-gradient-to-r from-white via-cyan-100 to-cyan-300 bg-clip-text text-transparent">
                  World Setting
                </h3>
                <span className="text-[10px] font-mono font-bold bg-[#141824] px-2.5 py-0.5 rounded-full text-cyan-300 border border-[#232a3d]">
                  {filteredPlaces.length} Locations
                </span>
              </div>
              <p className="text-[11px] text-gray-400 font-medium">
                จัดการสถานที่ ฉาก และบรรยากาศโดยรวมของเรื่อง
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto pr-36">
            {/* Search Input */}
            <div className="relative flex-1 md:w-72">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="ค้นหาสถานที่..."
                className="w-full bg-[#0d1017] border border-[#252b3c] rounded-2xl pl-10 pr-4 py-1.5 text-xs text-white placeholder-gray-500 outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/30 transition-all shadow-inner"
              />
            </div>

            <button 
              onClick={() => setModals({active: 'addPlace', data: null})} 
              className="inline-flex items-center gap-2 bg-gradient-to-r from-cyan-500 via-teal-500 to-emerald-600 px-5 py-2 rounded-2xl text-gray-950 font-bold text-xs shadow-lg shadow-cyan-500/25 hover:brightness-110 active:scale-95 transition-all shrink-0 border border-cyan-300/30"
            >
              <Plus size={15} strokeWidth={2.5} />
              <span>NEW LOCATION</span>
            </button>
          </div>
        </div>
      </div>
      
      {/* Content Container (Full Width Flex Grid) */}
      <div className="w-full px-6 py-6 space-y-8 flex-1">
        {filteredPlaces.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 border-2 border-dashed border-[#1f2433] rounded-3xl bg-[#0a0c12]/60 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-500/20 bg-cyan-500/10 text-cyan-400 mb-4 shadow-inner">
              <Compass size={32} className="opacity-60" />
            </div>
            <p className="text-base font-bold text-gray-300">
              {searchTerm ? "ไม่พบสถานที่ที่ตรงกับเงื่อนไข" : "ยังไม่มีสถานที่ใน World Setting"}
            </p>
            <p className="text-xs text-gray-500 mt-1 max-w-sm">
              เพิ่มฉากสำคัญ ห้อง สถานที่ลับ หรือเมืองต่างๆ เพื่อให้เห็นภาพรวมของเรื่อง
            </p>
            {!searchTerm && (
              <button 
                onClick={() => setModals({active: 'addPlace', data: null})} 
                className="mt-4 inline-flex items-center gap-2 bg-cyan-500/20 border border-cyan-500/40 text-cyan-200 px-4 py-2 rounded-xl text-xs font-bold hover:bg-cyan-500/30 transition-all"
              >
                <Plus size={14} />
                <span>สร้างสถานที่แรก</span>
              </button>
            )}
          </div>
        ) : (
          /* Places Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPlaces.map(place => (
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
    </div>
  );
};

/**
 * Place Card Component
 */
const PlaceCard = ({ place, onEdit, onDelete }) => {
  return (
    <div className="group relative h-80 rounded-[2rem] overflow-hidden bg-[#0c0e15] border border-[#202638] shadow-xl hover:border-cyan-500/60 hover:shadow-cyan-500/15 transition-all duration-500 cursor-pointer">
      {/* Background Image */}
      <div 
        className="absolute inset-0 bg-cover bg-center opacity-60 group-hover:opacity-40 transition-all duration-700 group-hover:scale-105" 
        style={{backgroundImage: place.cover ? `url(${place.cover})` : 'none'}}
      >
        {!place.cover && (
          <div className="w-full h-full bg-gradient-to-br from-[#121929] via-[#0b0e17] to-[#080910] flex items-center justify-center">
            <Compass size={64} className="text-cyan-500/10" />
          </div>
        )}
      </div>
      
      {/* Gradient Vignette Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#090b10] via-[#090b10]/75 to-transparent" />
      
      {/* Card Body Content */}
      <div className="absolute inset-0 p-6 flex flex-col justify-between z-10">
        <div className="flex justify-between items-start">
          <span className="bg-[#0b0f19]/90 backdrop-blur-md px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider text-cyan-300 border border-cyan-500/30 shadow-md">
            {place.type || 'Location'}
          </span>

          <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all duration-200">
            <button 
              onClick={onEdit} 
              className="p-2 rounded-xl bg-[#0b0f19]/90 backdrop-blur border border-white/10 text-gray-300 hover:text-white hover:bg-cyan-600 hover:border-cyan-400 shadow-md transition-all"
              title="แก้ไขสถานที่"
            >
              <Edit3 size={14}/>
            </button>
            <button 
              onClick={onDelete} 
              className="p-2 rounded-xl bg-[#0b0f19]/90 backdrop-blur border border-white/10 text-gray-300 hover:text-rose-400 hover:bg-rose-950/80 hover:border-rose-800 shadow-md transition-all" 
              title="ลบสถานที่"
            >
              <Trash2 size={14}/>
            </button>
          </div>
        </div>
        
        <div>
          <h3 className="text-2xl font-black italic text-white mb-2 uppercase tracking-tight group-hover:text-cyan-200 transition-colors">
            {place.name}
          </h3>
          {place.desc && (
            <p className="text-xs text-gray-300 leading-relaxed font-serif italic border-l-2 border-cyan-500/70 pl-3 line-clamp-3 bg-black/40 backdrop-blur-sm p-2 rounded-r-xl border-y border-r border-white/5">
              {place.desc}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlacesPage;

