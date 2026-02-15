import React, { useMemo } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Plus,
  Users,
  MapPin,
  StickyNote,
  Film,
  Image as ImageIcon,
  UserPlus,
  FolderSearch,
  Link2,
} from 'lucide-react';

const CanvasEntityPalette = ({
  addTextNode,
  addSceneNode,
  addImageNode,
  onOpenResearchBrowser,
  onCreateCharacter,
  onCreatePlace,
  characters,
  places,
  addCharacterNode,
  addPlaceNode,
  selectedEdgeStyle,
  onSelectEdgeStyle,
  edgeStyles,
  onTogglePalette,
  isEdgeColorChartVisible = true,
  onToggleEdgeColorChart,
}) => {
  const visibleCharacters = useMemo(() => characters.slice(0, 20), [characters]);
  const visiblePlaces = useMemo(() => places.slice(0, 20), [places]);

  return (
    <div className="w-64 bg-[#0d0d0d] border-r border-white/10 flex flex-col">
      <div className="p-4 border-b border-white/5 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-xs font-black text-white uppercase tracking-widest">Entity Palette</h3>
          <p className="text-[9px] text-gray-600 mt-1">ลากหรือคลิกเพื่อเพิ่มลงกระดาน</p>
        </div>
        <button
          onClick={onTogglePalette}
          className="p-1 rounded hover:bg-white/5 text-gray-500 hover:text-white transition-colors"
          title="ซ่อน Entity Palette"
          aria-label="Hide entity palette"
        >
          <ChevronLeft size={14} />
        </button>
      </div>

      <div className="p-3 border-b border-white/5 grid grid-cols-2 gap-2">
        <button
          onClick={addTextNode}
          className="flex items-center gap-2 p-2 bg-yellow-950/30 hover:bg-yellow-900/50 border border-yellow-900/30 rounded-lg text-yellow-500 text-[10px] font-bold transition-colors"
        >
          <StickyNote size={14} /> Note
        </button>
        <button
          onClick={addSceneNode}
          className="flex items-center gap-2 p-2 bg-amber-950/30 hover:bg-amber-900/50 border border-amber-900/30 rounded-lg text-amber-500 text-[10px] font-bold transition-colors"
        >
          <Film size={14} /> Scene
        </button>
        <button
          onClick={addImageNode}
          className="flex items-center gap-2 p-2 bg-pink-950/30 hover:bg-pink-900/50 border border-pink-900/30 rounded-lg text-pink-500 text-[10px] font-bold transition-colors"
        >
          <ImageIcon size={14} /> Image
        </button>
        <button
          onClick={onOpenResearchBrowser}
          className="flex items-center gap-2 p-2 bg-cyan-950/30 hover:bg-cyan-900/50 border border-cyan-900/30 rounded-lg text-cyan-500 text-[10px] font-bold transition-colors"
        >
          <FolderSearch size={14} /> Research
        </button>
      </div>

      <div className="flex-1 overflow-y-auto minimal-scrollbar">
        <div className="p-3 border-b border-white/5">
          <div className="flex items-center justify-between mb-3">
            <h4 className="flex items-center gap-2 text-[10px] font-black text-indigo-400 uppercase tracking-widest">
              <Users size={12} /> Characters
            </h4>
            {onCreateCharacter && (
              <button
                onClick={onCreateCharacter}
                className="p-1 rounded hover:bg-indigo-900/30 text-indigo-500 hover:text-indigo-400 transition-colors"
                title="สร้างตัวละครใหม่"
              >
                <UserPlus size={14} />
              </button>
            )}
          </div>
          <div className="space-y-1 max-h-40 overflow-y-auto minimal-scrollbar pr-1">
            {characters.length === 0 ? (
              <p className="text-[9px] text-gray-600 italic">ไม่มีตัวละคร</p>
            ) : (
              visibleCharacters.map((char) => (
                <button
                  key={char.id}
                  onClick={() => addCharacterNode(char)}
                  className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-indigo-950/30 border border-transparent hover:border-indigo-900/30 transition-colors text-left"
                >
                  {char.avatar ? (
                    <img src={char.avatar} className="w-6 h-6 rounded object-cover" alt="" />
                  ) : (
                    <div className="w-6 h-6 rounded bg-indigo-900/50 flex items-center justify-center">
                      <Users size={12} className="text-indigo-400" />
                    </div>
                  )}
                  <span className="text-xs text-white truncate">{char.name}</span>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="p-3 border-b border-white/5">
          <div className="flex items-center justify-between mb-3">
            <h4 className="flex items-center gap-2 text-[10px] font-black text-emerald-400 uppercase tracking-widest">
              <MapPin size={12} /> Places
            </h4>
            {onCreatePlace && (
              <button
                onClick={onCreatePlace}
                className="p-1 rounded hover:bg-emerald-900/30 text-emerald-500 hover:text-emerald-400 transition-colors"
                title="สร้างสถานที่ใหม่"
              >
                <Plus size={14} />
              </button>
            )}
          </div>
          <div className="space-y-1 max-h-40 overflow-y-auto minimal-scrollbar pr-1">
            {places.length === 0 ? (
              <p className="text-[9px] text-gray-600 italic">ไม่มีสถานที่</p>
            ) : (
              visiblePlaces.map((place) => (
                <button
                  key={place.id}
                  onClick={() => addPlaceNode(place)}
                  className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-emerald-950/30 border border-transparent hover:border-emerald-900/30 transition-colors text-left"
                >
                  {place.cover ? (
                    <img src={place.cover} className="w-6 h-6 rounded object-cover" alt="" />
                  ) : (
                    <div className="w-6 h-6 rounded bg-emerald-900/50 flex items-center justify-center">
                      <MapPin size={12} className="text-emerald-400" />
                    </div>
                  )}
                  <span className="text-xs text-white truncate">{place.name}</span>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="p-3 border-t border-white/5">
        <div className="flex items-center justify-between mb-2">
          <h4 className="flex items-center gap-2 text-[10px] font-black text-red-400 uppercase tracking-widest">
            <Link2 size={12} /> New Edge Color
          </h4>
          <button
            onClick={onToggleEdgeColorChart}
            className="p-1 rounded hover:bg-white/5 text-gray-500 hover:text-white transition-colors"
            title={isEdgeColorChartVisible ? "ซ่อนแถบสีเส้น" : "แสดงแถบสีเส้น"}
            aria-label="Toggle edge color chart"
          >
            {isEdgeColorChartVisible ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>
        </div>
        {isEdgeColorChartVisible && (
          <>
            <div className="flex flex-wrap gap-1">
              {Object.entries(edgeStyles)
                .slice(0, 10)
                .map(([key, style]) => (
                  <button
                    key={key}
                    onClick={() => onSelectEdgeStyle(key)}
                    className={`w-5 h-5 rounded-full border-2 transition-transform hover:scale-110 ${
                      selectedEdgeStyle === key ? 'ring-2 ring-white/50 scale-110' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: style.stroke }}
                    title={style.label}
                  />
                ))}
            </div>
            <p className="text-[8px] text-gray-600 mt-2">คลิกที่เส้นเพื่อแก้ไขสี/Label</p>
          </>
        )}
      </div>
    </div>
  );
};

export default React.memo(CanvasEntityPalette);
