import React, { useState, useMemo } from 'react';
import {
  Users,
  MapPin,
  Film,
  Search,
  UserPlus,
  Plus,
  X,
  ChevronRight
} from 'lucide-react';

import { useUIStore } from '../../../../stores';

const SidebarScenePanel = ({
  characters = [],
  places = [],
  scenes = [],
  addCharacterNode,
  addPlaceNode,
  addSceneNode,
  onCreateCharacter,
  onCreatePlace,
  onClose,
}) => {
  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const isLight = canvasTheme === 'light';
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all'); // 'all', 'characters', 'places', 'scenes'

  const onDragStart = (event, nodeType, payload) => {
    event.dataTransfer.setData('application/reactflow/type', nodeType);
    event.dataTransfer.setData('application/reactflow/payload', JSON.stringify(payload));
    event.dataTransfer.effectAllowed = 'move';
  };

  // Filter items based on search and selected filter type
  const filteredCharacters = useMemo(() => {
    return characters.filter(char => 
      (char.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (char.role && char.role.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [characters, searchQuery]);

  const filteredPlaces = useMemo(() => {
    return places.filter(place => 
      (place.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (place.type && place.type.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [places, searchQuery]);

  // Flatten scenes structure (project -> chapters -> scenes) if nested
  const flatScenes = useMemo(() => {
    if (!Array.isArray(scenes)) return [];
    if (scenes.length === 0) return [];

    // If first item contains chapters or projectId, it's the project-grouped structure
    if (scenes[0] && (scenes[0].chapters || 'projectId' in scenes[0])) {
      const list = [];
      scenes.forEach((project) => {
        project.chapters?.forEach((chapter) => {
          chapter.scenes?.forEach((scene) => {
            list.push({
              ...scene,
              projectTitle: project.projectTitle,
              projectId: project.projectId,
              chapterTitle: chapter.title,
              chapterIdx: chapter.chapterIdx,
            });
          });
        });
      });
      return list;
    }
    return scenes;
  }, [scenes]);

  const filteredScenes = useMemo(() => {
    return flatScenes.filter(scene => 
      (scene.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (scene.summary && scene.summary.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (scene.projectTitle && scene.projectTitle.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [flatScenes, searchQuery]);

  return (
    <div className={`w-full h-full flex flex-col transition-colors ${isLight ? 'bg-gradient-to-b from-[#f8fafc] via-[#f1f5f9] to-[#e2e8f0] text-slate-800 border-r border-slate-300 shadow-2xl' : 'bg-[#0c0e14] text-gray-200 border-r border-[#1f2434]'}`}>
      {/* Panel Header */}
      <div className={`p-4 border-b flex items-center justify-between ${isLight ? 'border-slate-200/80 bg-white/40' : 'border-[#1f2434] bg-[#0e1017]'}`}>
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded-lg border ${isLight ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-600' : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400'}`}>
            <Film size={14} />
          </div>
          <div>
            <h3 className={`text-xs font-black uppercase tracking-wider ${isLight ? 'text-slate-900' : 'text-white'}`}>Story Entities</h3>
            
          </div>
        </div>
        <button
          onClick={onClose}
          className={`p-1.5 rounded-lg transition-colors ${isLight ? 'hover:bg-slate-200 text-slate-500 hover:text-slate-900' : 'hover:bg-white/5 text-gray-400 hover:text-white'}`}
          title="ปิดหน้าต่างย่อย"
        >
          <X size={14} />
        </button>
      </div>

      {/* Search and Filters */}
      <div className={`p-3 border-b space-y-2.5 ${isLight ? 'border-slate-200/80 bg-white/30' : 'border-[#1f2434] bg-[#0e1017]'}`}>
        {/* Search Input */}
        <div className="relative">
          <Search size={14} className={`absolute left-3 top-2.5 ${isLight ? 'text-slate-400' : 'text-gray-400'}`} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหา ตัวละคร, สถานที่, ฉาก..."
            className={`w-full rounded-xl pl-9 pr-4 py-2 text-xs outline-none transition-all ${
              isLight 
                ? 'bg-white border border-slate-300 text-slate-900 placeholder-slate-400 focus:border-indigo-500 shadow-sm' 
                : 'bg-black/50 border border-white/5 text-white placeholder-gray-600 focus:border-[#578088]/50'
            }`}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className={`absolute right-3 top-2.5 ${isLight ? 'text-slate-400 hover:text-slate-700' : 'text-gray-400 hover:text-white'}`}
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Filters Tabs */}
        <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
          {[
            { id: 'all', label: 'All', lightActive: 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-sm' },
            { id: 'characters', label: 'Characters', icon: Users, lightActive: 'bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-sm' },
            { id: 'places', label: 'Places', icon: MapPin, lightActive: 'bg-gradient-to-r from-teal-500 via-emerald-500 to-cyan-500 text-white shadow-sm' },
            { id: 'scenes', label: 'Scenes', icon: Film, lightActive: 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white shadow-sm' },
          ].map((tab) => {
            const Icon = tab.icon;
            const isTabActive = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveFilter(tab.id)}
                className={`
                  flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all whitespace-nowrap cursor-pointer
                  ${isTabActive
                    ? (isLight ? tab.lightActive : 'bg-[#578088] text-white shadow-lg shadow-[#578088]/20')
                    : (isLight ? 'bg-white/80 border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-white' : 'bg-white/[0.02] border border-white/5 text-gray-400 hover:text-white hover:bg-white/5')
                  }
                `}
              >
                {Icon && <Icon size={10} />}
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Lists Container */}
      <div className="flex-1 overflow-y-auto minimal-scrollbar p-3 space-y-4">
        
        {/* Characters Section */}
        {(activeFilter === 'all' || activeFilter === 'characters') && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-1">
              <h4 className="flex items-center gap-1.5 text-[9px] font-bold text-indigo-400 uppercase tracking-widest">
                <Users size={12} /> Characters ({filteredCharacters.length})
              </h4>
              {onCreateCharacter && (
                <button
                  onClick={onCreateCharacter}
                  className="p-1 rounded hover:bg-indigo-900/20 text-indigo-500 hover:text-indigo-400 transition-colors"
                  title="สร้างตัวละครใหม่"
                >
                  <UserPlus size={12} />
                </button>
              )}
            </div>

            <div className="space-y-1">
              {filteredCharacters.length === 0 ? (
                <p className="text-[9px] text-gray-600 italic px-1">ไม่มีข้อมูลตัวละคร</p>
              ) : (
                filteredCharacters.slice(0, 15).map((char, index) => (
                  <div
                    key={char.id || `char-${index}`}
                    draggable
                    onDragStart={(e) => onDragStart(e, 'characterNode', char)}
                    onClick={() => addCharacterNode(char)}
                    className={`group w-full flex items-center justify-between p-2 rounded-xl transition-all text-left cursor-grab ${
                      isLight 
                        ? 'bg-slate-100/90 hover:bg-indigo-50 border border-slate-200/90 hover:border-indigo-300' 
                        : 'bg-white/[0.01] hover:bg-indigo-950/20 border border-transparent hover:border-indigo-900/20'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      {char.avatar ? (
                        <img src={char.avatar} className="w-7 h-7 rounded-lg object-cover border border-white/5" alt="" />
                      ) : (
                        <div className="w-7 h-7 rounded-lg bg-indigo-950/50 border border-indigo-900/20 flex items-center justify-center">
                          <Users size={12} className="text-indigo-400" />
                        </div>
                      )}
                      <div className="truncate">
                        <div className={`text-xs truncate font-semibold ${isLight ? 'text-slate-800' : 'text-white/90'}`}>{char.name}</div>
                        {char.role && <div className="text-[8px] text-gray-500 truncate">{char.role}</div>}
                      </div>
                    </div>
                    <button className="p-1 rounded bg-white/5 opacity-0 group-hover:opacity-100 hover:bg-indigo-600 hover:text-white text-gray-400 transition-all">
                      <ChevronRight size={10} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Places Section */}
        {(activeFilter === 'all' || activeFilter === 'places') && (
          <div className="space-y-1.5 pt-2">
            <div className="flex items-center justify-between px-1">
              <h4 className="flex items-center gap-1.5 text-[9px] font-bold text-emerald-400 uppercase tracking-widest">
                <MapPin size={12} /> Places ({filteredPlaces.length})
              </h4>
              {onCreatePlace && (
                <button
                  onClick={onCreatePlace}
                  className="p-1 rounded hover:bg-emerald-900/20 text-emerald-500 hover:text-emerald-400 transition-colors"
                  title="สร้างสถานที่ใหม่"
                >
                  <MapPin size={12} />
                </button>
              )}
            </div>

            <div className="space-y-1">
              {filteredPlaces.length === 0 ? (
                <p className="text-[9px] text-gray-600 italic px-1">ไม่มีข้อมูลสถานที่</p>
              ) : (
                filteredPlaces.slice(0, 15).map((place, index) => (
                  <div
                    key={place.id || `place-${index}`}
                    draggable
                    onDragStart={(e) => onDragStart(e, 'placeNode', place)}
                    onClick={() => addPlaceNode(place)}
                    className={`group w-full flex items-center justify-between p-2 rounded-xl transition-all text-left cursor-grab ${
                      isLight 
                        ? 'bg-slate-100/90 hover:bg-emerald-50 border border-slate-200/90 hover:border-emerald-300' 
                        : 'bg-white/[0.01] hover:bg-emerald-950/20 border border-transparent hover:border-emerald-900/20'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      {place.cover ? (
                        <img src={place.cover} className="w-7 h-7 rounded-lg object-cover border border-white/5" alt="" />
                      ) : (
                        <div className="w-7 h-7 rounded-lg bg-emerald-950/50 border border-emerald-900/20 flex items-center justify-center">
                          <MapPin size={12} className="text-emerald-400" />
                        </div>
                      )}
                      <div className="truncate">
                        <div className={`text-xs truncate font-semibold ${isLight ? 'text-slate-800' : 'text-white/90'}`}>{place.name}</div>
                        <div className="text-[8px] text-gray-500 truncate">{place.type || 'Public'}</div>
                      </div>
                    </div>
                    <button className="p-1 rounded bg-white/5 opacity-0 group-hover:opacity-100 hover:bg-emerald-600 hover:text-white text-gray-400 transition-all">
                      <ChevronRight size={10} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Scenes Section */}
        {(activeFilter === 'all' || activeFilter === 'scenes') && (
          <div className="space-y-1.5 pt-2">
            <div className="flex items-center justify-between px-1">
              <h4 className="flex items-center gap-1.5 text-[9px] font-bold text-amber-400 uppercase tracking-widest">
                <Film size={12} /> Scenes ({filteredScenes.length})
              </h4>
            </div>

            <div className="space-y-1">
              {filteredScenes.length === 0 ? (
                <p className="text-[9px] text-gray-600 italic px-1">ไม่มีข้อมูลฉากนิยาย</p>
              ) : (
                filteredScenes.slice(0, 15).map((scene, index) => (
                  <div
                    key={`${scene.projectId || ''}_${scene.chapterIdx ?? ''}_${scene.id || index}`}
                    draggable
                    onDragStart={(e) => onDragStart(e, 'sceneNode', scene)}
                    onClick={() => addSceneNode(undefined, scene)}
                    className={`group w-full flex items-center justify-between p-2.5 rounded-xl transition-all text-left cursor-grab ${
                      isLight 
                        ? 'bg-slate-100/90 hover:bg-amber-50 border border-slate-200/90 hover:border-amber-300' 
                        : 'bg-white/[0.01] hover:bg-amber-950/20 border border-transparent hover:border-amber-900/20'
                    }`}
                  >
                    <div className="flex-1 truncate pr-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[8px] font-bold px-1 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          SCENE #{scene.number || '?'}
                        </span>
                        <span className="text-[8px] text-gray-500 uppercase tracking-wider">{scene.status}</span>
                      </div>
                      <div className={`text-xs truncate font-semibold mt-1 ${isLight ? 'text-slate-800' : 'text-white/90'}`}>{scene.title}</div>
                      {scene.summary && <div className="text-[8px] text-gray-500 truncate mt-0.5">{scene.summary}</div>}
                    </div>
                    <button className="p-1 rounded bg-white/5 opacity-0 group-hover:opacity-100 hover:bg-amber-600 hover:text-white text-gray-400 transition-all">
                      <Plus size={10} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

      </div>

      {/* Drag Hint at Bottom */}
      <div className={`p-3 border-t text-[9px] text-center font-medium ${isLight ? 'bg-white/40 border-slate-200/80 text-slate-600' : 'bg-white/[0.01] border-white/5 text-gray-500'}`}>
        💡 ลากเอนทิตีไปวางบนกระดาน หรือคลิกเพื่อเพิ่มทันที
      </div>
    </div>
  );
};

export default React.memo(SidebarScenePanel);
