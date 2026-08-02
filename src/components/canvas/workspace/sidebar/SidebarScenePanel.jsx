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
    <div className="w-full h-full flex flex-col bg-[#0c0e14] text-gray-200 border-r border-[#1f2434]">
      {/* Panel Header */}
      <div className="p-4 border-b border-[#1f2434] flex items-center justify-between bg-[#0e1017]">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <Film size={14} />
          </div>
          <div>
            <h3 className="text-xs font-black text-white uppercase tracking-wider">Story Entities</h3>
            <p className="text-[9px] text-gray-400 mt-0.5">เอนทิตีเรื่องราวจากคลังข้อมูลนิยาย</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition-colors"
          title="ปิดหน้าต่างย่อย"
        >
          <X size={14} />
        </button>
      </div>

      {/* Search and Filters */}
      <div className="p-3 border-b border-[#1f2434] space-y-2.5 bg-[#0e1017]">
        {/* Search Input */}
        <div className="relative">
          <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหา ตัวละคร, สถานที่, ฉาก..."
            className="w-full bg-[#131622] border border-[#21273a] focus:border-indigo-500/50 rounded-xl pl-9 pr-4 py-2 text-xs text-white outline-none transition-all placeholder-gray-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-2.5 text-gray-400 hover:text-white"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Filters Tabs */}
        <div className="flex gap-1 overflow-x-auto pb-1 custom-scrollbar">
          {[
            { id: 'all', label: 'All' },
            { id: 'characters', label: 'Characters', icon: Users },
            { id: 'places', label: 'Places', icon: MapPin },
            { id: 'scenes', label: 'Scenes', icon: Film },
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
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/30'
                    : 'bg-[#131622] border border-[#21273a] text-gray-400 hover:text-white hover:bg-white/5'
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
                    className="group w-full flex items-center justify-between p-2 rounded-xl bg-white/[0.01] hover:bg-indigo-950/20 border border-transparent hover:border-indigo-900/20 transition-all text-left cursor-grab"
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
                        <div className="text-xs text-white/90 truncate font-semibold">{char.name}</div>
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
                  <Plus size={12} />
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
                    className="group w-full flex items-center justify-between p-2 rounded-xl bg-white/[0.01] hover:bg-emerald-950/20 border border-transparent hover:border-emerald-900/20 transition-all text-left cursor-grab"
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
                        <div className="text-xs text-white/90 truncate font-semibold">{place.name}</div>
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
                    className="group w-full flex items-center justify-between p-2.5 rounded-xl bg-white/[0.01] hover:bg-amber-950/20 border border-transparent hover:border-amber-900/20 transition-all text-left cursor-grab"
                  >
                    <div className="flex-1 truncate pr-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[8px] font-bold px-1 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          SCENE #{scene.number || '?'}
                        </span>
                        <span className="text-[8px] text-gray-500 uppercase tracking-wider">{scene.status}</span>
                      </div>
                      <div className="text-xs text-white/90 truncate font-semibold mt-1">{scene.title}</div>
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
      <div className="p-3 bg-white/[0.01] border-t border-white/5 text-[9px] text-gray-500 text-center">
        💡 ลากเอนทิตีไปวางบนกระดาน หรือคลิกเพื่อเพิ่มทันที
      </div>
    </div>
  );
};

export default React.memo(SidebarScenePanel);
