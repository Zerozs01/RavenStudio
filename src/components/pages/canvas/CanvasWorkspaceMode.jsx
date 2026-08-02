import React, { useEffect } from "react";
import { MapPin, Save, Users, X } from "lucide-react";
import CanvasWorkspace from "../../canvas/CanvasWorkspace";
import CharacterProfileModal from "../../CharacterProfileModal";
import PlaceProfileModal from "../../PlaceProfileModal";
import { useUIStore } from "../../../stores";

const CanvasWorkspaceMode = ({
  activeCanvas,
  workspaceCharacters,
  workspacePlaces,
  workspaceScenes,
  onSaveCanvas,
  onCloseCanvas,
  onShowCreateCharacter,
  onShowCreatePlace,
  onOpenProfile,
  onNavigateToScene,
  showCreateCharModal,
  setShowCreateCharModal,
  newCharName,
  setNewCharName,
  newCharRole,
  setNewCharRole,
  onCreateCharacter,
  showCreatePlaceModal,
  setShowCreatePlaceModal,
  newPlaceName,
  setNewPlaceName,
  newPlaceType,
  setNewPlaceType,
  onCreatePlace,
  editCharacterModal,
  setEditCharacterModal,
  onSaveCharacter,
  editPlaceModal,
  setEditPlaceModal,
  onSavePlace,
}) => {
  const setSidebarOpen = useUIStore((state) => state.setSidebarOpen);
  const setCanvasFocus = useUIStore((state) => state.setCanvasFocus);

  useEffect(() => {
    if (activeCanvas) {
      setCanvasFocus(true);
      setSidebarOpen(false);
    }
    return () => {
      setCanvasFocus(false);
    };
  }, [activeCanvas, setCanvasFocus, setSidebarOpen]);

  const handleCloseCanvas = () => {
    setCanvasFocus(false);
    setSidebarOpen(true);
    onCloseCanvas();
  };

  if (!activeCanvas) return null;

  return (
    <>
      <CanvasWorkspace
        canvasId={activeCanvas.id}
        projectId={activeCanvas.projectId}
        canvasName={activeCanvas.name}
        characters={workspaceCharacters}
        places={workspacePlaces}
        scenes={workspaceScenes}
        initialNodes={activeCanvas.nodes || []}
        initialEdges={activeCanvas.edges || []}
        initialMeta={activeCanvas.meta || {}}
        initialViewport={activeCanvas.viewport || null}
        onSave={onSaveCanvas}
        onClose={handleCloseCanvas}
        onCreateCharacter={onShowCreateCharacter}
        onCreatePlace={onShowCreatePlace}
        onOpenProfile={onOpenProfile}
        onNavigateToScene={onNavigateToScene}
        onSaveCharacter={onSaveCharacter}
      />

      {showCreateCharModal && (
        <>
          <div
            className="fixed inset-0 bg-black/90 z-[300]"
            onClick={() => setShowCreateCharModal(false)}
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[301] bg-[#0d0d0d] border border-indigo-500/30 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-lg font-black text-white mb-4 flex items-center gap-2">
              <Users className="text-indigo-500" size={20} />
              Quick Create Character
            </h3>

            <div className="space-y-3 mb-4">
              <input
                type="text"
                value={newCharName}
                onChange={(e) => setNewCharName(e.target.value)}
                placeholder="ชื่อตัวละคร..."
                className="w-full bg-black border border-white/10 rounded-lg px-3 py-2 text-white outline-none focus:border-indigo-500"
                autoFocus
              />
              <input
                type="text"
                value={newCharRole}
                onChange={(e) => setNewCharRole(e.target.value)}
                placeholder="บทบาท (เช่น Protagonist, Villain)..."
                className="w-full bg-black border border-white/10 rounded-lg px-3 py-2 text-white outline-none focus:border-indigo-500"
              />
            </div>

            <p className="text-[9px] text-gray-500 mb-4">
              * ตัวละครจะถูกสร้างใน Global Characters และสามารถแก้ไขเพิ่มเติมได้ในหน้า Characters
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => setShowCreateCharModal(false)}
                className="flex-1 py-2 text-gray-500 hover:text-white rounded-lg hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                onClick={onCreateCharacter}
                disabled={!newCharName.trim()}
                className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-800 text-white font-bold rounded-lg flex items-center justify-center gap-2"
              >
                <Save size={14} /> Create
              </button>
            </div>
          </div>
        </>
      )}

      {showCreatePlaceModal && (
        <>
          <div
            className="fixed inset-0 bg-black/90 z-[300]"
            onClick={() => setShowCreatePlaceModal(false)}
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[301] bg-[#0d0d0d] border border-emerald-500/30 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-lg font-black text-white mb-4 flex items-center gap-2">
              <MapPin className="text-emerald-500" size={20} />
              Quick Create Place
            </h3>

            <div className="space-y-3 mb-4">
              <input
                type="text"
                value={newPlaceName}
                onChange={(e) => setNewPlaceName(e.target.value)}
                placeholder="ชื่อสถานที่..."
                className="w-full bg-black border border-white/10 rounded-lg px-3 py-2 text-white outline-none focus:border-emerald-500"
                autoFocus
              />
              <select
                value={newPlaceType}
                onChange={(e) => setNewPlaceType(e.target.value)}
                className="w-full bg-black border border-white/10 rounded-lg px-3 py-2 text-white outline-none focus:border-emerald-500"
              >
                <option value="Public">Public (สาธารณะ)</option>
                <option value="Private">Private (ส่วนตัว)</option>
                <option value="Secluded">Secluded (ลับตาคน)</option>
                <option value="Forbidden">Forbidden (เขตหวงห้าม)</option>
              </select>
            </div>

            <p className="text-[9px] text-gray-500 mb-4">
              * สถานที่จะถูกสร้างใน Global Places และสามารถแก้ไขเพิ่มเติมได้ในหน้า Places
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => setShowCreatePlaceModal(false)}
                className="flex-1 py-2 text-gray-500 hover:text-white rounded-lg hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                onClick={onCreatePlace}
                disabled={!newPlaceName.trim()}
                className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-800 text-white font-bold rounded-lg flex items-center justify-center gap-2"
              >
                <Save size={14} /> Create
              </button>
            </div>
          </div>
        </>
      )}

      {editCharacterModal && (
        <>
          <div
            className="fixed inset-0 bg-black/95 z-[500]"
            onClick={() => setEditCharacterModal(null)}
          />
          <div className="fixed inset-4 z-[501] bg-[#0a0a0a] border border-indigo-500/30 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#0d0d0d]">
              <h2 className="text-lg font-black text-white flex items-center gap-2">
                <Users size={20} className="text-indigo-500" />
                Edit Character: {editCharacterModal.name}
              </h2>
              <button
                onClick={() => setEditCharacterModal(null)}
                className="p-2 hover:bg-white/10 rounded-lg text-gray-500 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <CharacterProfileModal
                isOpen={true}
                onClose={() => setEditCharacterModal(null)}
                onSave={onSaveCharacter}
                initialData={editCharacterModal}
              />
            </div>
          </div>
        </>
      )}

      {editPlaceModal && (
        <>
          <div
            className="fixed inset-0 bg-black/95 z-[500]"
            onClick={() => setEditPlaceModal(null)}
          />
          <div className="fixed inset-4 z-[501] bg-[#0a0a0a] border border-emerald-500/30 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#0d0d0d]">
              <h2 className="text-lg font-black text-white flex items-center gap-2">
                <MapPin size={20} className="text-emerald-500" />
                Edit Place: {editPlaceModal.name}
              </h2>
              <button
                onClick={() => setEditPlaceModal(null)}
                className="p-2 hover:bg-white/10 rounded-lg text-gray-500 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <PlaceProfileModal
                isOpen={true}
                onClose={() => setEditPlaceModal(null)}
                onSave={onSavePlace}
                initialData={editPlaceModal}
              />
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default CanvasWorkspaceMode;
