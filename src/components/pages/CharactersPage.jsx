/**
 * CharactersPage.jsx
 * Global Character Profiles Management
 * High-end executive dossier design for RavenStudio
 */

import React, { useState, useMemo } from 'react';
import { useCharacterStore, useUIStore } from '../../stores';
import { Users, User, UserPlus, Edit3, Trash2, Search, Sparkles, Folder, Wind, Volume2, Heart, Shield } from 'lucide-react';

const CharactersPage = (props) => {
  const storeSetModals = useUIStore((state) => state.setModals);
  const setModals = props.setModals ?? storeSetModals;
  const { dbCharacters, setDeleteGlobalCharConfirm } = useCharacterStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 150);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const activeCharacters = useMemo(() => {
    return dbCharacters.filter(c => {
      if (c.isTrashed) return false;
      if (!debouncedSearch) return true;
      const lowerSearch = debouncedSearch.toLowerCase();
      return (
        (c.name && c.name.toLowerCase().includes(lowerSearch)) ||
        (c.aliases && c.aliases.toLowerCase().includes(lowerSearch)) ||
        (c.role && c.role.toLowerCase().includes(lowerSearch)) ||
        (c.folder && c.folder.toLowerCase().includes(lowerSearch))
      );
    });
  }, [dbCharacters, debouncedSearch]);

  const folderGroups = useMemo(() => {
    return Object.entries(
      activeCharacters.reduce((acc, char) => {
        const folder = char.folder?.trim() || 'ตัวละครทั่วไป';
        if (!acc[folder]) acc[folder] = [];
        acc[folder].push(char);
        return acc;
      }, {})
    ).sort(([a], [b]) => {
      if (a === 'ตัวละครทั่วไป') return 1;
      if (b === 'ตัวละครทั่วไป') return -1;
      return a.localeCompare(b);
    });
  }, [activeCharacters]);

  return (
    <div className="w-full h-full flex flex-col overflow-y-auto custom-scrollbar font-sans pb-40 animate-in fade-in duration-300">
      {/* Top Page Header (Full Width Edge-to-Edge) */}
      <div className="w-full border-b border-[#212638] bg-gradient-to-r from-[#141824] via-[#0f121d] to-[#0a0c13] px-6 py-4 shadow-xl sticky top-0 z-20 backdrop-blur-md electron-drag">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 w-full">
          {/* Title & Subtitle */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.2)]">
              <Users size={18} />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h3 className="text-xl font-black italic uppercase tracking-wider bg-gradient-to-r from-white via-indigo-100 to-indigo-300 bg-clip-text text-transparent">
                  Character Dossier
                </h3>
                <span className="text-[10px] font-mono font-bold bg-[#141824] px-2.5 py-0.5 rounded-full text-indigo-300 border border-[#232a3d]">
                  {dbCharacters.length} Characters
                </span>
                <span className="text-[10px] font-mono font-bold bg-[#141824] px-2.5 py-0.5 rounded-full text-purple-300 border border-[#232a3d]">
                  {folderGroups.length} Folders
                </span>
              </div>
              <p className="text-[11px] text-gray-400 font-medium">
                คลังแฟ้มข้อมูลตัวละคร บุคลิกภาพ และความสัมพันธ์เชิงลึก
              </p>
            </div>
          </div>

          {/* Right Controls: Search & Add Button */}
          <div className="flex items-center gap-3 w-full md:w-auto pr-36">
            <div className="relative flex-1 md:w-72">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="ค้นหาชื่อ, นามแฝง, บทบาท..."
                className="w-full bg-[#0d1017] border border-[#252b3c] rounded-2xl pl-10 pr-4 py-1.5 text-xs text-white placeholder-gray-500 outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30 transition-all shadow-inner"
              />
            </div>

            <button 
              onClick={() => setModals({active: 'addChar', data: null})} 
              className="inline-flex items-center gap-2 bg-gradient-to-r from-indigo-500 via-indigo-600 to-purple-600 px-5 py-2 rounded-2xl text-white font-bold text-xs shadow-lg shadow-indigo-500/25 hover:brightness-110 active:scale-95 transition-all shrink-0 border border-indigo-400/30"
            >
              <UserPlus size={15} strokeWidth={2.5} />
              <span>เพิ่มตัวละคร</span>
            </button>
          </div>
        </div>
      </div>
      
      {/* Content Container (Full Width Flex) */}
      <div className="w-full px-6 py-6 space-y-8 flex-1">
        {activeCharacters.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 border-2 border-dashed border-[#1f2433] rounded-3xl bg-[#0a0c12]/60 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-400 mb-4 shadow-inner">
              <Users size={32} className="opacity-60" />
            </div>
            <p className="text-base font-bold text-gray-300">
              {searchTerm ? "ไม่พบชื่อตัวละครที่ค้นหา" : "ยังไม่มีข้อมูลตัวละครในแฟ้ม"}
            </p>
            <p className="text-xs text-gray-500 mt-1 max-w-sm">
              {searchTerm ? "ลองเปลี่ยนคำค้นหาหรือล้างช่องค้นหา" : "เริ่มต้นสร้างโปรไฟล์ตัวละครเพื่อใช้อ้างอิงและพัฒนาเส้นเรื่อง"}
            </p>
            {!searchTerm && (
              <button 
                onClick={() => setModals({active: 'addChar', data: null})} 
                className="mt-4 inline-flex items-center gap-2 bg-indigo-600/30 border border-indigo-500/40 text-indigo-200 px-4 py-2 rounded-xl text-xs font-bold hover:bg-indigo-600/50 transition-all"
              >
                <UserPlus size={14} />
                <span>สร้างตัวละครตัวแรก</span>
              </button>
            )}
          </div>
        ) : (
          /* Character Folders */
          <div className="space-y-10 animate-in slide-in-from-bottom-4 duration-500">
            {folderGroups.map(([folder, chars]) => (
              <FolderGroup 
                key={folder}
                folder={folder}
                chars={chars}
                onEditChar={(char) => setModals({active: 'editChar', data: char})}
                onDeleteChar={(char) => setDeleteGlobalCharConfirm({ char, inputValue: '' })}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Folder Group Component (Allows renaming folder)
 */
const FolderGroup = ({ folder, chars, onEditChar, onDeleteChar }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(folder);
  const { renameGlobalCharacterFolder } = useCharacterStore();

  const handleSave = () => {
    if (editName.trim() && editName.trim() !== folder) {
      renameGlobalCharacterFolder(folder, editName.trim());
    }
    setIsEditing(false);
  };

  return (
    <div className="space-y-4">
      {/* Folder Header Banner */}
      <div className="flex items-center justify-between border-b border-[#23293a] pb-3 group">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <Folder size={16} />
          </div>
          
          {isEditing && folder !== 'ตัวละครทั่วไป' ? (
            <input 
              autoFocus
              value={editName}
              onChange={e => setEditName(e.target.value)}
              onBlur={handleSave}
              onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') setIsEditing(false); }}
              className="text-xl font-black italic text-white tracking-wider bg-[#101420] border-b-2 border-indigo-500 outline-none px-2 py-0.5 rounded-t"
            />
          ) : (
            <div className="flex items-center gap-2">
              <h4 className="text-xl font-black italic text-indigo-200 tracking-wider">
                {folder}
              </h4>
              {folder !== 'ตัวละครทั่วไป' && (
                <button 
                  onClick={() => { setIsEditing(true); setEditName(folder); }} 
                  className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-gray-500 hover:text-indigo-300 hover:bg-white/5 transition-all"
                  title="เปลี่ยนชื่อโฟลเดอร์"
                >
                  <Edit3 size={14} />
                </button>
              )}
            </div>
          )}
        </div>
        
        <span className="text-xs font-mono font-bold bg-[#141824] px-3 py-1 rounded-full text-indigo-300 border border-[#232a3d]">
          {chars.length} {chars.length === 1 ? 'Profile' : 'Profiles'}
        </span>
      </div>

      {/* Grid of Character Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
        {chars.map(char => (
          <CharacterCard 
            key={char.id}
            char={char}
            onEdit={() => onEditChar(char)}
            onDelete={() => onDeleteChar(char)}
          />
        ))}
      </div>
    </div>
  );
};

/**
 * Character Card Component
 */
const CharacterCard = ({ char, onEdit, onDelete }) => {
  return (
    <div className="group relative rounded-3xl border border-[#202534] bg-gradient-to-b from-[#131622] via-[#0d0f17] to-[#090b10] shadow-xl hover:border-indigo-500/50 hover:shadow-indigo-500/10 transition-all duration-300 overflow-hidden">
      {/* Top Action Buttons (Hover Reveal) */}
      <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all duration-200 z-20">
        <button 
          onClick={onEdit} 
          className="p-2 rounded-xl bg-[#0e111a]/80 backdrop-blur border border-white/10 text-gray-400 hover:text-white hover:bg-indigo-600 hover:border-indigo-500 shadow-md transition-all"
          title="แก้ไขโปรไฟล์"
        >
          <Edit3 size={14}/>
        </button>
        <button 
          onClick={onDelete} 
          className="p-2 rounded-xl bg-[#0e111a]/80 backdrop-blur border border-white/10 text-gray-400 hover:text-rose-400 hover:bg-rose-950/80 hover:border-rose-800 shadow-md transition-all"
          title="ลบตัวละคร"
        >
          <Trash2 size={14}/>
        </button>
      </div>
      
      <div className="flex flex-col sm:flex-row h-full">
        {/* Avatar Section (Left Side) */}
        <div className="sm:w-2/5 aspect-[3/4] sm:aspect-auto bg-[#080a10] relative flex-shrink-0 overflow-hidden border-b sm:border-b-0 sm:border-r border-[#1a1f2e]">
          {char.avatar ? (
            <img 
              src={char.avatar} 
              alt={char.name} 
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full min-h-[160px] flex flex-col items-center justify-center bg-gradient-to-br from-[#151928] via-[#0d101b] to-[#080910] text-gray-600">
              <div className="h-16 w-16 rounded-full border border-indigo-500/20 bg-indigo-500/10 flex items-center justify-center text-indigo-400/60 mb-2">
                <User size={32} />
              </div>
              <span className="text-[10px] font-medium text-gray-500">NO AVATAR</span>
            </div>
          )}

          {/* Role Badge Overlay */}
          {char.role && (
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#090b10] via-[#090b10]/80 to-transparent p-3">
              <span className="inline-block rounded-full border border-indigo-500/30 bg-indigo-500/15 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-indigo-300 backdrop-blur shadow-sm">
                {char.role}
              </span>
            </div>
          )}
        </div>
        
        {/* Profile Info Section (Right Side) */}
        <div className="flex-1 p-5 flex flex-col justify-between">
          <div>
            <div className="pr-12">
              <h3 className="text-xl font-black italic text-white tracking-tight group-hover:text-indigo-200 transition-colors">
                {char.name}
              </h3>
              {char.aliases && (
                <p className="text-[10px] text-gray-400 italic mt-0.5">
                  "{char.aliases}"
                </p>
              )}
            </div>
            
            {/* Quick Specs Chips */}
            <div className="flex flex-wrap gap-1.5 mt-3">
              {char.age && (
                <span className="text-[9px] font-semibold px-2 py-0.5 rounded-lg bg-[#141824] text-gray-300 border border-[#222736]">
                  {char.age}
                </span>
              )}
              {char.gender && (
                <span className="text-[9px] font-semibold px-2 py-0.5 rounded-lg bg-[#141824] text-gray-300 border border-[#222736]">
                  {char.gender}
                </span>
              )}
              {char.libido && char.libido !== 'ปกติ' && (
                <span className="text-[9px] font-bold px-2 py-0.5 rounded-lg bg-rose-500/10 text-rose-300 border border-rose-500/30">
                  {char.libido}
                </span>
              )}
              {char.orientation && (
                <span className="text-[9px] font-bold px-2 py-0.5 rounded-lg bg-purple-500/10 text-purple-300 border border-purple-500/30">
                  {char.orientation}
                </span>
              )}
            </div>
            
            {/* Appearance / Bio Preview */}
            {char.appearance && (
              <p className="text-[10px] text-gray-400 leading-relaxed line-clamp-2 mt-3 border-l-2 border-indigo-500/50 pl-2.5 italic">
                {char.appearance}
              </p>
            )}
          </div>

          {/* Sensory Info & Kinks Footer */}
          <div className="mt-4 pt-3 border-t border-[#1a1f2e] space-y-1.5">
            {char.scent && (
              <div className="flex items-center gap-1.5 text-[9px] text-gray-400">
                <Wind size={10} className="text-indigo-400 shrink-0" />
                <span className="truncate">{char.scent}</span>
              </div>
            )}
            {char.voice && (
              <div className="flex items-center gap-1.5 text-[9px] text-gray-400">
                <Volume2 size={10} className="text-purple-400 shrink-0" />
                <span className="truncate">{char.voice}</span>
              </div>
            )}
            {char.kinks && char.kinks.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                {(Array.isArray(char.kinks) ? char.kinks : [char.kinks]).slice(0, 3).map((kink, i) => (
                  <span key={i} className="text-[8px] font-bold px-1.5 py-0.2 rounded bg-pink-500/10 text-pink-300 border border-pink-500/20">
                    {kink}
                  </span>
                ))}
                {(Array.isArray(char.kinks) ? char.kinks : [char.kinks]).length > 3 && (
                  <span className="text-[8px] font-mono text-gray-500">
                    +{(Array.isArray(char.kinks) ? char.kinks : [char.kinks]).length - 3}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CharactersPage;

