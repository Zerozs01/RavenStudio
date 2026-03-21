/**
 * CharactersPage.jsx
 * Global Character Profiles Management
 * Extracted from App.jsx for better maintainability
 */

import React, { useState, useMemo } from 'react';
import { useCharacterStore } from '../../stores';
import { Users, User, UserPlus, Edit3, Trash2, Search } from 'lucide-react';

const CharactersPage = ({ setModals }) => {
  const { dbCharacters, setDeleteGlobalCharConfirm } = useCharacterStore();
  const [searchTerm, setSearchTerm] = useState('');

  const activeCharacters = useMemo(() => {
    return dbCharacters.filter(c => {
      if (c.isTrashed) return false;
      if (!searchTerm) return true;
      const lowerSearch = searchTerm.toLowerCase();
      return (
        (c.name && c.name.toLowerCase().includes(lowerSearch)) ||
        (c.aliases && c.aliases.toLowerCase().includes(lowerSearch))
      );
    });
  }, [dbCharacters, searchTerm]);

  return (
    <div className="max-w-5xl mx-auto space-y-12 animate-in fade-in pb-40">
      {/* Header */}
      <div className="flex justify-between items-center border-l-4 border-[#92AEFF] pl-6 mb-6">
        <div>
          <h3 className="text-3xl font-black italic uppercase tracking-widest text-white">Character</h3>
          <p className="text-[10px] text-gray-500 font-mono uppercase tracking-[0.2em]">โปรไฟล์ตัวละคร</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="ค้นหาตัวละคร..."
              className="w-56 bg-[#0d0d0d] border border-white/10 rounded-xl pl-9 pr-4 py-2 text-sm text-white placeholder-gray-600 outline-none focus:border-[#92AEFF] transition-colors"
            />
          </div>
          <button 
            onClick={() => setModals({active: 'addChar', data: null})} 
            className="bg-[#92AEFF] px-6 py-2.5 rounded-xl text-[#111] font-black text-[10px] shadow-lg shadow-[#92AEFF]/40 flex items-center gap-2 hover:brightness-110 transition-colors"
          >
            <UserPlus size={14}/> เพิ่มตัวละคร
          </button>
        </div>
      </div>
      
      {/* Empty State */}
      {activeCharacters.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed border-[#1a1a1a] rounded-3xl">
          <Users size={64} className="mx-auto text-gray-800 mb-6"/>
          <p className="text-lg font-black text-gray-600 uppercase tracking-widest">
            {searchTerm ? "ไม่พบชื่อตัวละครที่ค้นหา" : "ยังไม่มีตัวละคร"}
          </p>
          {!searchTerm && <p className="text-xs text-gray-700 mt-2">กดปุ่ม "เพิ่มตัวละคร" เพื่อสร้างตัวละครใหม่</p>}
        </div>
      ) : (
        /* Character Folders */
        <div className="space-y-12 animate-in slide-in-from-bottom-4 duration-500">
          {Object.entries(
            activeCharacters.reduce((acc, char) => {
              const folder = char.folder?.trim() || 'ตัวละครทั่วไป';
              if (!acc[folder]) acc[folder] = [];
              acc[folder].push(char);
              return acc;
            }, {})
          )
          .sort(([a], [b]) => {
            if (a === 'ตัวละครทั่วไป') return 1;
            if (b === 'ตัวละครทั่วไป') return -1;
            return a.localeCompare(b);
          })
          .map(([folder, chars]) => (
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
      <div className="flex items-center gap-3 border-b border-indigo-900/30 pb-3 group">
        <span className="text-xl">📁</span>
        
        {isEditing && folder !== 'ตัวละครทั่วไป' ? (
          <input 
            autoFocus
            value={editName}
            onChange={e => setEditName(e.target.value)}
            onBlur={handleSave}
            onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') setIsEditing(false); }}
            className="text-2xl font-black italic text-white tracking-widest bg-transparent border-b border-indigo-500 outline-none w-auto py-1"
          />
        ) : (
          <h4 className="text-2xl font-black italic text-[#92AEFF] tracking-widest flex items-center gap-2">
            {folder}
            {folder !== 'ตัวละครทั่วไป' && (
              <button 
                onClick={() => { setIsEditing(true); setEditName(folder); }} 
                className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-gray-500 hover:text-indigo-400 hover:bg-white/5 transition-all"
                title="เปลี่ยนชื่อโฟลเดอร์"
              >
                <Edit3 size={18} />
              </button>
            )}
          </h4>
        )}
        
        <span className="text-[10px] font-bold bg-[#1a1a1a] px-2.5 py-1 rounded-lg text-gray-400 border border-white/5">{chars.length}</span>
      </div>
      <div className="grid grid-cols-2 gap-8">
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
    <div className="bg-[#0d0d0d] border border-[#1a1a1a] rounded-3xl relative group shadow-2xl hover:border-[#92AEFF]/50 transition-all hover:shadow-lg hover:shadow-[#92AEFF]/10 overflow-hidden cursor-pointer">
      {/* Action Buttons */}
      <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-all z-10">
        <button 
          onClick={onEdit} 
          className="p-2 rounded-full bg-black/50 backdrop-blur text-gray-600 hover:text-white hover:bg-indigo-600"
        >
          <Edit3 size={16}/>
        </button>
        <button 
          onClick={onDelete} 
          className="p-2 rounded-full bg-black/50 backdrop-blur text-gray-600 hover:text-red-500 hover:bg-red-950"
          title="ลบตัวละคร"
        >
          <Trash2 size={16}/>
        </button>
      </div>
      
      <div className="flex">
        {/* Avatar Section */}
        <div className="w-1/3 aspect-[3/4] bg-[#080808] flex-shrink-0 relative overflow-hidden">
          {char.avatar ? (
            <img 
              src={char.avatar} 
              alt={char.name} 
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-900/20 to-black">
              <User size={48} className="text-gray-800"/>
            </div>
          )}
          {/* Role Badge */}
          {char.role && (
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-3">
              <span className="text-[9px] font-black uppercase tracking-widest text-indigo-400">{char.role}</span>
            </div>
          )}
        </div>
        
        {/* Info Section */}
        <div className="flex-1 p-6 flex flex-col">
          <h3 className="text-2xl font-black italic text-white mb-1 tracking-tight">{char.name}</h3>
          {char.aliases && <p className="text-[10px] text-gray-500 mb-3 italic">"{char.aliases}"</p>}
          
          {/* Quick Info Tags */}
          <div className="flex flex-wrap gap-2 mb-4">
            {char.age && (
              <span className="text-[9px] font-bold px-2 py-1 rounded-lg bg-[#1a1a1a] text-gray-400 border border-white/5">{char.age}</span>
            )}
            {char.gender && (
              <span className="text-[9px] font-bold px-2 py-1 rounded-lg bg-[#1a1a1a] text-gray-400 border border-white/5">{char.gender}</span>
            )}
            {char.libido && char.libido !== 'ปกติ' && (
              <span className="text-[9px] font-bold px-2 py-1 rounded-lg bg-red-950/30 text-red-400 border border-red-900/30">{char.libido}</span>
            )}
            {char.orientation && (
              <span className="text-[9px] font-bold px-2 py-1 rounded-lg bg-pink-950/30 text-pink-400 border border-pink-900/30">{char.orientation}</span>
            )}
          </div>
          
          {/* Appearance Preview */}
          {char.appearance && (
            <p className="text-[10px] text-gray-500 leading-relaxed line-clamp-2 mb-3 border-l-2 border-indigo-900/50 pl-3 italic">{char.appearance}</p>
          )}
          
          {/* Sensory Info */}
          <div className="mt-auto space-y-1.5">
            {char.scent && (
              <div className="flex items-center gap-2 text-[9px] text-gray-600">
                <span className="text-[10px]">💨</span>
                <span className="truncate">{char.scent}</span>
              </div>
            )}
            {char.voice && (
              <div className="flex items-center gap-2 text-[9px] text-gray-600">
                <span className="text-[10px]">🔊</span>
                <span className="truncate">{char.voice}</span>
              </div>
            )}
            {char.kinks && char.kinks.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-2 border-t border-white/5">
                {(Array.isArray(char.kinks) ? char.kinks : [char.kinks]).slice(0, 3).map((kink, i) => (
                  <span key={i} className="text-[8px] font-bold px-1.5 py-0.5 rounded bg-pink-950/20 text-pink-400/70">{kink}</span>
                ))}
                {(Array.isArray(char.kinks) ? char.kinks : [char.kinks]).length > 3 && (
                  <span className="text-[8px] text-gray-600">+{(Array.isArray(char.kinks) ? char.kinks : [char.kinks]).length - 3}</span>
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
