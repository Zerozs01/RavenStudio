import React, { useState } from "react";
import { ArrowLeft, ChevronDown, ChevronRight, Download, MapPin, Plus, Share2, Trash2 } from "lucide-react";

const BinderPlacesSection = ({
  defaultOpen = false,
  currentDoc,
  quickViewPlace,
  setQuickViewPlace,
  setModals,
  setShowImportPlaceModal,
  hasGlobalPlaceBackup,
  canExportPlace,
  exportPlaceToGlobal,
  removePlaceFromProject,
  setDeleteProjectPlaceConfirm,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="px-2 mb-3">
      <div
        className="flex items-center gap-1.5 px-2 py-1.5 text-[10px] font-black text-[#96E7F9] uppercase tracking-wider cursor-pointer hover:bg-white/5 rounded group select-none"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <span className="text-[#96E7F9]/70">
          {isOpen ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
        </span>
        <MapPin size={14} />
        <span className="flex-1">Places</span>
        <div className="hidden group-hover:flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setModals({ active: "addPlace", data: { projectId: currentDoc.id } });
            }}
            className="p-0.5 hover:bg-[#96E7F9]/20 rounded text-[#96E7F9] hover:brightness-125 transition-all"
            title="เพิ่มสถานที่ใหม่"
          >
            <Plus size={10} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowImportPlaceModal(true);
            }}
            className="p-0.5 hover:bg-[#96E7F9]/20 rounded text-[#96E7F9] hover:brightness-125 transition-all"
            title="นำเข้าจาก Global"
          >
            <Download size={10} />
          </button>
        </div>
      </div>
      {isOpen && (
        <div className="ml-4 border-l border-[#1a1a1a]/50">
          {(currentDoc.places || []).length === 0 ? (
            <div className="text-[9px] text-gray-700 px-2 py-1 italic">No places yet</div>
          ) : (
            (currentDoc.places || []).map((place, idx) => (
              <PlaceItem
                key={place.id || `place_${idx}`}
                place={place}
                quickViewPlace={quickViewPlace}
                setQuickViewPlace={setQuickViewPlace}
                hasGlobalPlaceBackup={hasGlobalPlaceBackup}
                canExportPlace={canExportPlace}
                exportPlaceToGlobal={exportPlaceToGlobal}
                removePlaceFromProject={removePlaceFromProject}
                setDeleteProjectPlaceConfirm={setDeleteProjectPlaceConfirm}
                setModals={setModals}
                currentDoc={currentDoc}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
};

const PlaceItem = ({
  place,
  quickViewPlace,
  setQuickViewPlace,
  hasGlobalPlaceBackup,
  canExportPlace,
  exportPlaceToGlobal,
  removePlaceFromProject,
  setDeleteProjectPlaceConfirm,
  setModals,
  currentDoc,
}) => {
  const isSelected = quickViewPlace && (quickViewPlace.id === place.id || quickViewPlace.name === place.name);

  return (
    <div className="relative group/place">
      <div
        className={`flex items-center gap-2 px-2 py-1 mx-1 rounded cursor-pointer transition-colors ${
          isSelected ? "bg-[#96E7F9]/20 text-white" : "text-gray-500 hover:bg-white/5 hover:text-white"
        }`}
        onClick={(e) => {
          e.stopPropagation();
          setModals({ active: "editPlace", data: { ...place, projectId: currentDoc?.id } });
        }}
      >
        <span className="text-xs"></span>
        <span className="text-[10px] truncate flex-1">{place.name}</span>

        {(() => {
          const backup = hasGlobalPlaceBackup(place);
          if (place.sourceGlobalId && backup) {
            return (
              <span className="text-[7px] text-indigo-500" title="นำเข้าจาก Global">
                ●
              </span>
            );
          }
          if (place.wasExported && backup) {
            return (
              <span className="text-[7px] text-green-500" title="ส่งออกไป Global แล้ว">
                ✓
              </span>
            );
          }
          if ((place.sourceGlobalId || place.exportedGlobalId || place.wasExported) && !backup) {
            return (
              <span className="text-[7px] text-orange-500" title="สำเนา Global ถูกลบแล้ว">
                ⚠
              </span>
            );
          }
          if (!place.sourceGlobalId && !place.wasExported) {
            return (
              <span className="text-[8px] font-bold text-amber-500" title="ยังไม่ส่งออกไป Global">
                !
              </span>
            );
          }
          return null;
        })()}

        {canExportPlace(place) && (
          <button
            onClick={async (e) => {
              e.stopPropagation();
              await exportPlaceToGlobal(place);
            }}
            className="p-0.5 text-gray-700 hover:text-green-400 opacity-0 group-hover/place:opacity-100 transition-opacity"
            title={place.wasExported ? "ส่งออกไป Global อีกครั้ง" : "ส่งออกไป Global"}
          >
            <Share2 size={10} />
          </button>
        )}

        {hasGlobalPlaceBackup(place) ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              removePlaceFromProject(place.id);
            }}
            className="p-0.5 text-gray-700 hover:text-indigo-400 opacity-0 group-hover/place:opacity-100 transition-opacity"
            title="นำออกจากโปรเจค"
          >
            <ArrowLeft size={10} />
          </button>
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setDeleteProjectPlaceConfirm({ place, inputValue: "" });
            }}
            className="p-0.5 text-gray-700 hover:text-red-500 opacity-0 group-hover/place:opacity-100 transition-opacity"
            title="ลบสถานที่"
          >
            <Trash2 size={10} />
          </button>
        )}
      </div>
    </div>
  );
};

export default BinderPlacesSection;
