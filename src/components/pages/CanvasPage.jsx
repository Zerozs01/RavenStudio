import React, { useState, useEffect, useCallback } from 'react';
import CanvasWorkspace from '../canvas/CanvasWorkspace';
import CharacterProfileModal from '../CharacterProfileModal';
import PlaceProfileModal from '../PlaceProfileModal';
import { 
  Plus, Trash2, Network, Calendar, Search, Users, MapPin, X, Save, Edit2, Tag, Hash
} from 'lucide-react';

const { ipcRenderer } = window.require('electron');

/**
 * CanvasPage - Main page for managing and viewing canvases
 * Now supports creating new Characters/Places from within Canvas
 * And opening full Profile Modals for editing
 * And navigation to Editor from SceneNode
 */
const CanvasPage = ({ 
  dbCharacters = [], 
  dbPlaces = [],
  currentDoc = null,
  loadVault,
  navigateToSceneFromCanvas,   // Atomic function that loads doc + selects scene + switches tab
  notifyVaultChange, // Trigger refreshing vault in App.jsx
  dbTags = [],       // Global tags from App.jsx
}) => {
  const [canvases, setCanvases] = useState([]);
  const [activeCanvas, setActiveCanvas] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showNewCanvasModal, setShowNewCanvasModal] = useState(false);
  const [newCanvasName, setNewCanvasName] = useState('');
  
  // Context Menu & Modals
  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0, canvas: null });
  const [renameModal, setRenameModal] = useState({ visible: false, canvas: null, newName: '' });
  const [tagModal, setTagModal] = useState({ visible: false, canvas: null, tags: [] }); // tags = array of string IDs or names
  const [tagInput, setTagInput] = useState(''); // Search term for adding tags
  
  // All projects (for SceneNode linking)
  const [allProjects, setAllProjects] = useState([]);
  
  // Create Character/Place modal states
  const [showCreateCharModal, setShowCreateCharModal] = useState(false);
  const [showCreatePlaceModal, setShowCreatePlaceModal] = useState(false);
  const [newCharName, setNewCharName] = useState('');
  const [newCharRole, setNewCharRole] = useState('');
  const [newPlaceName, setNewPlaceName] = useState('');
  const [newPlaceType, setNewPlaceType] = useState('Public');
  
  // Full Profile Modal states (for editing existing)
  const [editCharacterModal, setEditCharacterModal] = useState(null); // character object
  const [editPlaceModal, setEditPlaceModal] = useState(null); // place object

  // Load all canvases
  const loadCanvases = useCallback(async () => {
    try {
      setIsLoading(true);
      const result = await ipcRenderer.invoke('vault:list', { category: 'canvases' });
      setCanvases(result || []);
    } catch (err) {
      console.error('Failed to load canvases:', err);
      setCanvases([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Load all projects (documents) for Scene linking
  const loadAllProjects = useCallback(async () => {
    try {
      const result = await ipcRenderer.invoke('vault:list', { category: 'documents' });
      // For each project, we need to load full content to get manuscript
      const projectsWithScenes = [];
      for (const doc of (result || [])) {
        try {
          const fullDoc = await ipcRenderer.invoke('vault:getFullItem', { 
            category: 'documents', 
            id: doc.id 
          });
          if (fullDoc && fullDoc.manuscript && fullDoc.manuscript.length > 0) {
            projectsWithScenes.push(fullDoc);
          }
        } catch (e) {
          // Skip if can't load
        }
      }
      setAllProjects(projectsWithScenes);
    } catch (err) {
      console.error('Failed to load projects:', err);
      setAllProjects([]);
    }
  }, []);

  useEffect(() => {
    loadCanvases();
    loadAllProjects();
  }, [loadCanvases, loadAllProjects]);

  // Listen for 'raven:open-canvas' event (from Tags Page)
  useEffect(() => {
    const handleOpenRequest = (e) => {
      const { canvasId } = e.detail || {};
      if (canvasId && canvases.length > 0) {
        const targetCanvas = canvases.find(c => c.id === canvasId);
        if (targetCanvas) {
          handleOpenCanvas(targetCanvas);
        }
      }
    };
    
    window.addEventListener('raven:open-canvas', handleOpenRequest);
    return () => window.removeEventListener('raven:open-canvas', handleOpenRequest);
  }, [canvases]); // Need canvases to be loaded

  // Create new canvas
  const handleCreateCanvas = async () => {
    if (!newCanvasName.trim()) return;

    const canvasData = {
      id: 'canvas_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
      name: newCanvasName.trim(),
      projectId: currentDoc?.id || null,
      nodes: [],
      edges: [],
      tags: [], // Include tags support
      viewport: { x: 0, y: 0, zoom: 1 },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      await ipcRenderer.invoke('vault:save', { 
        category: 'canvases', 
        id: canvasData.id, 
        data: canvasData 
      });
      await loadCanvases();
      if (notifyVaultChange) notifyVaultChange(); // Sync
      setNewCanvasName('');
      setShowNewCanvasModal(false);
      setActiveCanvas(canvasData);
    } catch (err) {
      console.error('Failed to create canvas:', err);
    }
  };

  // Save canvas
  const handleSaveCanvas = async (canvasData) => {
    try {
      await ipcRenderer.invoke('vault:save', { 
        category: 'canvases', 
        id: canvasData.id, 
        data: canvasData 
      });
      await loadCanvases();
    } catch (err) {
      console.error('Failed to save canvas:', err);
    }
  };

  // Delete canvas
  const handleDeleteCanvas = async (canvasId) => {
    // Hide context menu if open
    setContextMenu({ visible: false, x: 0, y: 0, canvas: null });
    
    const confirmed = await ipcRenderer.invoke('dialog:confirm', {
      message: 'ต้องการลบ Canvas นี้ถาวรหรือไม่?',
      title: 'ยืนยันการลบ'
    });

    if (confirmed) {
      try {
        await ipcRenderer.invoke('vault:delete', { category: 'canvases', id: canvasId });
        await loadCanvases();
        if (notifyVaultChange) notifyVaultChange(); // Sync
        if (activeCanvas?.id === canvasId) {
          setActiveCanvas(null);
        }
      } catch (err) {
        console.error('Failed to delete canvas:', err);
      }
    }
  };

  // === RENAME CANVAS ===
  const handleRenameCanvas = async () => {
    if (!renameModal.canvas || !renameModal.newName.trim()) return;
    
    try {
      const updatedCanvas = {
        ...renameModal.canvas,
        name: renameModal.newName.trim(),
        updatedAt: new Date().toISOString()
      };
      
      await ipcRenderer.invoke('vault:save', {
        category: 'canvases',
        id: updatedCanvas.id,
        data: updatedCanvas
      });
      
      await loadCanvases();
      if (notifyVaultChange) notifyVaultChange();
      setRenameModal({ visible: false, canvas: null, newName: '' });
    } catch (err) {
      console.error('Failed to rename canvas:', err);
    }
  };

  // === TAGS MANAGEMENT ===
  const handleUpdateTags = async () => {
    if (!tagModal.canvas) return;
    
    try {
      const updatedCanvas = {
        ...tagModal.canvas,
        tags: tagModal.tags,
        updatedAt: new Date().toISOString()
      };
      
      await ipcRenderer.invoke('vault:save', {
        category: 'canvases',
        id: updatedCanvas.id,
        data: updatedCanvas
      });
      
      await loadCanvases();
      if (notifyVaultChange) notifyVaultChange();
      setTagModal({ visible: false, canvas: null, tags: [] });
    } catch (err) {
      console.error('Failed to update tags:', err);
    }
  };

  // Close Context Menu on click outside
  useEffect(() => {
    const handleClick = () => setContextMenu({ visible: false, x: 0, y: 0, canvas: null });
    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, []);

  // Open canvas for editing
  const handleOpenCanvas = async (canvas) => {
    try {
      const fullData = await ipcRenderer.invoke('vault:load', { 
        category: 'canvases', 
        id: canvas.id 
      });
      setActiveCanvas(fullData || canvas);
    } catch (err) {
      console.error('Failed to load canvas:', err);
      setActiveCanvas(canvas);
    }
  };

  // === CREATE NEW CHARACTER (from Canvas) ===
  const handleCreateCharacter = async () => {
    if (!newCharName.trim()) return;

    const charData = {
      id: 'char_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
      name: newCharName.trim(),
      role: newCharRole.trim() || 'Supporting',
      avatar: '',
      stamina: 50,
      kinks: [],
      relationship: '',
      desc: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      // Save to Global Characters
      await ipcRenderer.invoke('vault:save', { 
        category: 'characters', 
        id: charData.id, 
        data: charData 
      });
      
      // Reload vault to get new character
      if (loadVault) await loadVault();
      
      setNewCharName('');
      setNewCharRole('');
      setShowCreateCharModal(false);
    } catch (err) {
      console.error('Failed to create character:', err);
    }
  };

  // === CREATE NEW PLACE (from Canvas) ===
  const handleCreatePlace = async () => {
    if (!newPlaceName.trim()) return;

    const placeData = {
      id: 'place_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
      name: newPlaceName.trim(),
      type: newPlaceType,
      cover: '',
      accessibility: '',
      layout: '',
      lighting: '',
      scent: '',
      sound: '',
      temperature: 'Comfortable',
      privacy: 3,
      risk: 'None',
      props: [],
      history: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      // Save to Global Places
      await ipcRenderer.invoke('vault:save', { 
        category: 'places', 
        id: placeData.id, 
        data: placeData 
      });
      
      // Reload vault to get new place
      if (loadVault) await loadVault();
      
      setNewPlaceName('');
      setNewPlaceType('Public');
      setShowCreatePlaceModal(false);
    } catch (err) {
      console.error('Failed to create place:', err);
    }
  };

  // === OPEN FULL PROFILE MODAL ===
  const handleOpenProfile = useCallback((refId, type) => {
    if (type === 'character') {
      const char = dbCharacters.find(c => c.id === refId);
      if (char) setEditCharacterModal(char);
    } else if (type === 'place') {
      const place = dbPlaces.find(p => p.id === refId);
      if (place) setEditPlaceModal(place);
    }
  }, [dbCharacters, dbPlaces]);

  // === SAVE PROFILE FROM MODAL ===
  const handleSaveCharacter = async (charData) => {
    try {
      await ipcRenderer.invoke('vault:save', { 
        category: 'characters', 
        id: charData.id, 
        data: charData 
      });
      if (loadVault) await loadVault();
      setEditCharacterModal(null);
    } catch (err) {
      console.error('Failed to save character:', err);
    }
  };

  const handleSavePlace = async (placeData) => {
    try {
      await ipcRenderer.invoke('vault:save', { 
        category: 'places', 
        id: placeData.id, 
        data: placeData 
      });
      if (loadVault) await loadVault();
      setEditPlaceModal(null);
    } catch (err) {
      console.error('Failed to save place:', err);
    }
  };

  // === NAVIGATE TO SCENE IN EDITOR ===
  // Just delegate to the atomic function from App.jsx
  const handleNavigateToScene = useCallback(async (docId, chapterIdx, sceneIdx) => {
    if (navigateToSceneFromCanvas) {
      await navigateToSceneFromCanvas(docId, chapterIdx, sceneIdx);
    } else {
      console.error('navigateToSceneFromCanvas not provided');
    }
  }, [navigateToSceneFromCanvas]);

  // Filter canvases
  const filteredCanvases = canvases.filter(c => 
    c.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // If a canvas is open, show the workspace
  if (activeCanvas) {
    const allCharacters = [
      ...(currentDoc?.characters || []),
      ...dbCharacters
    ].filter((char, index, self) => 
      index === self.findIndex(c => c.id === char.id)
    );

    const allPlaces = [
      ...(currentDoc?.places || []),
      ...dbPlaces
    ].filter((place, index, self) => 
      index === self.findIndex(p => p.id === place.id)
    );

    // Prepare scenes data from ALL projects for SceneNode linking
    // Structure: [{ projectTitle, projectId, chapters: [{ title, scenes: [{ id, title, status }] }] }]
    // This allows linking to any scene in any project
    const projectScenes = allProjects.map((project) => ({
      projectTitle: project.title || project.name || 'Untitled Project',
      projectId: project.id,
      chapters: (project.manuscript || []).map((chapter, chapterIdx) => ({
        title: chapter.title || `Chapter ${chapterIdx + 1}`,
        chapterIdx,
        scenes: (chapter.scenes || []).map((scene, sceneIdx) => ({
          id: scene.id || `scene_${project.id}_${chapterIdx}_${sceneIdx}`,
          title: scene.title || `Scene ${sceneIdx + 1}`,
          status: scene.status || 'draft',
          sceneIdx,
        }))
      }))
    }));

    return (
      <>
        <CanvasWorkspace
          canvasId={activeCanvas.id}
          projectId={activeCanvas.projectId}
          canvasName={activeCanvas.name}
          characters={allCharacters}
          places={allPlaces}
          scenes={projectScenes}
          initialNodes={activeCanvas.nodes || []}
          initialEdges={activeCanvas.edges || []}
          onSave={handleSaveCanvas}
          onClose={() => setActiveCanvas(null)}
          onCreateCharacter={() => setShowCreateCharModal(true)}
          onCreatePlace={() => setShowCreatePlaceModal(true)}
          onOpenProfile={handleOpenProfile}
          onNavigateToScene={handleNavigateToScene}
        />

        {/* Quick Create Character Modal */}
        {showCreateCharModal && (
          <>
            <div className="fixed inset-0 bg-black/90 z-[300]" onClick={() => setShowCreateCharModal(false)} />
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
                <button onClick={() => setShowCreateCharModal(false)} className="flex-1 py-2 text-gray-500 hover:text-white rounded-lg hover:bg-white/5">
                  Cancel
                </button>
                <button 
                  onClick={handleCreateCharacter}
                  disabled={!newCharName.trim()}
                  className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-800 text-white font-bold rounded-lg flex items-center justify-center gap-2"
                >
                  <Save size={14} /> Create
                </button>
              </div>
            </div>
          </>
        )}

        {/* Quick Create Place Modal */}
        {showCreatePlaceModal && (
          <>
            <div className="fixed inset-0 bg-black/90 z-[300]" onClick={() => setShowCreatePlaceModal(false)} />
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
                <button onClick={() => setShowCreatePlaceModal(false)} className="flex-1 py-2 text-gray-500 hover:text-white rounded-lg hover:bg-white/5">
                  Cancel
                </button>
                <button 
                  onClick={handleCreatePlace}
                  disabled={!newPlaceName.trim()}
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-800 text-white font-bold rounded-lg flex items-center justify-center gap-2"
                >
                  <Save size={14} /> Create
                </button>
              </div>
            </div>
          </>
        )}

        {/* Full Character Profile Modal */}
        {editCharacterModal && (
          <>
            <div className="fixed inset-0 bg-black/95 z-[500]" onClick={() => setEditCharacterModal(null)} />
            <div className="fixed inset-4 z-[501] bg-[#0a0a0a] border border-indigo-500/30 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#0d0d0d]">
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <Users size={20} className="text-indigo-500" />
                  Edit Character: {editCharacterModal.name}
                </h2>
                <button onClick={() => setEditCharacterModal(null)} className="p-2 hover:bg-white/10 rounded-lg text-gray-500 hover:text-white">
                  <X size={18} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-6">
                <CharacterProfileModal
                  isOpen={true}
                  onClose={() => setEditCharacterModal(null)}
                  onSave={handleSaveCharacter}
                  initialData={editCharacterModal}
                />
              </div>
            </div>
          </>
        )}

        {/* Full Place Profile Modal */}
        {editPlaceModal && (
          <>
            <div className="fixed inset-0 bg-black/95 z-[500]" onClick={() => setEditPlaceModal(null)} />
            <div className="fixed inset-4 z-[501] bg-[#0a0a0a] border border-emerald-500/30 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#0d0d0d]">
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <MapPin size={20} className="text-emerald-500" />
                  Edit Place: {editPlaceModal.name}
                </h2>
                <button onClick={() => setEditPlaceModal(null)} className="p-2 hover:bg-white/10 rounded-lg text-gray-500 hover:text-white">
                  <X size={18} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-6">
                <PlaceProfileModal
                  isOpen={true}
                  onClose={() => setEditPlaceModal(null)}
                  onSave={handleSavePlace}
                  initialData={editPlaceModal}
                />
              </div>
            </div>
          </>
        )}
      </>
    );
  }

  // Canvas list view
  return (
    <div className="min-h-screen bg-[#080808] p-8 animate-in fade-in">
      {/* Header */}
      <div className="max-w-6xl mx-auto mb-8">
        <div className="flex items-center justify-between">
          <div className="border-l-4 border-red-600 pl-6">
            <h1 className="text-4xl font-black text-white uppercase tracking-wider flex items-center gap-4">
              <Network className="text-red-500" size={36} />
              Plotting Canvas
            </h1>
            <p className="text-gray-600 text-sm mt-1 font-mono uppercase tracking-widest">
              The Conspiracy Board • แผนผังความสัมพันธ์และการวางพล็อต
            </p>
          </div>
          
          <button
            onClick={() => setShowNewCanvasModal(true)}
            className="flex items-center gap-2 px-6 py-3 bg-red-600 hover:bg-red-500 text-white font-black rounded-xl shadow-lg shadow-red-900/30 transition-all hover:scale-105"
          >
            <Plus size={18} /> New Canvas
          </button>
        </div>

        {/* Search */}
        <div className="mt-6 relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="ค้นหา Canvas..."
            className="w-full bg-[#0d0d0d] border border-white/10 rounded-xl pl-12 pr-4 py-3 text-white placeholder-gray-600 outline-none focus:border-red-600 transition-colors"
          />
        </div>
      </div>

      {/* Canvas Grid */}
      <div className="max-w-6xl mx-auto">
        {isLoading ? (
          <div className="text-center py-20">
            <div className="w-8 h-8 border-2 border-red-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-gray-600 mt-4">Loading canvases...</p>
          </div>
        ) : filteredCanvases.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed border-white/10 rounded-3xl">
            <Network size={64} className="mx-auto text-gray-800 mb-4" />
            <h3 className="text-xl font-black text-gray-600 uppercase tracking-widest mb-2">
              {searchTerm ? 'ไม่พบผลลัพธ์' : 'ยังไม่มี Canvas'}
            </h3>
            <p className="text-gray-700 text-sm mb-6">
              {searchTerm 
                ? 'ลองค้นหาด้วยคำอื่น' 
                : 'สร้าง Canvas ใหม่เพื่อวาดแผนผังความสัมพันธ์'}
            </p>
            {!searchTerm && (
              <button
                onClick={() => setShowNewCanvasModal(true)}
                className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl transition-colors"
              >
                <Plus size={16} className="inline mr-2" /> สร้าง Canvas แรก
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCanvases.map(canvas => (
              <div
                key={canvas.id}
                className="group bg-[#0d0d0d] border border-white/10 rounded-2xl overflow-hidden hover:border-red-500/50 transition-all hover:shadow-xl hover:shadow-red-900/10 cursor-pointer"
                onClick={() => handleOpenCanvas(canvas)}
                onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setContextMenu({
                        visible: true,
                        x: e.clientX,
                        y: e.clientY,
                        canvas: canvas
                    });
                }}
              >
                {/* Preview Area */}
                <div className="h-40 bg-gradient-to-br from-red-950/20 to-black relative overflow-hidden">
                  <div className="absolute inset-0 opacity-30">
                    <div className="absolute w-3 h-3 bg-indigo-500 rounded-full top-1/4 left-1/4" />
                    <div className="absolute w-3 h-3 bg-emerald-500 rounded-full top-1/3 right-1/3" />
                    <div className="absolute w-3 h-3 bg-pink-500 rounded-full bottom-1/4 left-1/2" />
                    <svg className="absolute inset-0 w-full h-full">
                      <line x1="25%" y1="25%" x2="67%" y2="33%" stroke="#ef4444" strokeWidth="2" opacity="0.5" />
                      <line x1="67%" y1="33%" x2="50%" y2="75%" stroke="#ef4444" strokeWidth="2" opacity="0.5" />
                    </svg>
                  </div>
                  
                  <div className="absolute top-3 left-3 flex gap-2">
                    <span className="text-[9px] bg-black/50 backdrop-blur px-2 py-1 rounded-full text-gray-400 font-mono">
                      {canvas.nodes?.length || 0} nodes
                    </span>
                    <span className="text-[9px] bg-black/50 backdrop-blur px-2 py-1 rounded-full text-gray-400 font-mono">
                      {canvas.edges?.length || 0} edges
                    </span>
                  </div>

                  <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDeleteCanvas(canvas.id); }}
                      className="p-2 bg-red-600 hover:bg-red-500 rounded-lg text-white transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="p-4">
                  <h3 className="font-bold text-white truncate mb-1">{canvas.name}</h3>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[10px] text-gray-600">
                      <Calendar size={10} />
                      <span>
                        {canvas.updatedAt 
                          ? new Date(canvas.updatedAt).toLocaleDateString('th-TH')
                          : 'Unknown date'}
                      </span>
                    </div>
                    {/* Tags Indicator */}
                    {canvas.tags && canvas.tags.length > 0 && (
                        <div className="flex gap-1 flex-wrap">
                            {canvas.tags.slice(0, 3).map((tagId, i) => {
                                // Try to find global tag, or fallback if it's a legacy string tag
                                const tagObj = dbTags.find(t => t.id === tagId);
                                const color = tagObj ? tagObj.color : '#6b7280'; // Gray for unlinked
                                return (
                                   <div key={i} className="w-2 h-2 rounded-full ring-1 ring-white/10" style={{ backgroundColor: color }}></div>
                                );
                            })}
                            {canvas.tags.length > 3 && <div className="text-[8px] text-gray-500">+{canvas.tags.length-3}</div>}
                        </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* New Canvas Modal */}
      {showNewCanvasModal && (
        <>
          <div 
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[200]"
            onClick={() => setShowNewCanvasModal(false)}
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[201] bg-[#0d0d0d] border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-black text-white mb-4 flex items-center gap-2">
              <Network className="text-red-500" size={24} />
              สร้าง Canvas ใหม่
            </h2>
            
            <input
              type="text"
              value={newCanvasName}
              onChange={(e) => setNewCanvasName(e.target.value)}
              placeholder="ชื่อ Canvas..."
              className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-red-600 mb-4"
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && handleCreateCanvas()}
            />

            <div className="flex gap-3">
              <button
                onClick={() => setShowNewCanvasModal(false)}
                className="flex-1 py-3 text-gray-500 hover:text-white font-bold rounded-xl hover:bg-white/5 transition-colors"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleCreateCanvas}
                disabled={!newCanvasName.trim()}
                className="flex-1 py-3 bg-red-600 hover:bg-red-500 disabled:bg-gray-800 disabled:text-gray-600 text-white font-bold rounded-xl transition-colors"
              >
                สร้าง Canvas
              </button>
            </div>
          </div>
        </>
      )}


      {/* CONTEXT MENU */}
      {contextMenu.visible && (
        <div 
          className="fixed z-[999] bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl py-1 w-48 animate-in fade-in zoom-in-95 duration-100"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={(e) => e.stopPropagation()}
        >
           <button 
             onClick={() => {
                 setRenameModal({ visible: true, canvas: contextMenu.canvas, newName: contextMenu.canvas.name });
                 setContextMenu({ visible: false, x: 0, y: 0, canvas: null });
             }}
             className="w-full text-left px-4 py-2.5 text-xs font-bold text-gray-300 hover:bg-indigo-600 hover:text-white flex items-center gap-2"
           >
             <Edit2 size={12}/> Rename
           </button>
           <button 
             onClick={() => {
                 setTagModal({ visible: true, canvas: contextMenu.canvas, tags: contextMenu.canvas.tags || [] });
                 setContextMenu({ visible: false, x: 0, y: 0, canvas: null });
             }}
             className="w-full text-left px-4 py-2.5 text-xs font-bold text-gray-300 hover:bg-indigo-600 hover:text-white flex items-center gap-2"
           >
             <Tag size={12}/> Manage Tags
           </button>
           <div className="h-px bg-white/10 my-1"></div>
           <button 
             onClick={() => handleDeleteCanvas(contextMenu.canvas.id)}
             className="w-full text-left px-4 py-2.5 text-xs font-bold text-red-400 hover:bg-red-900/50 hover:text-red-300 flex items-center gap-2"
           >
             <Trash2 size={12}/> Delete
           </button>
        </div>
      )}

      {/* RENAME MODAL */}
      {renameModal.visible && (
        <>
            <div className="fixed inset-0 bg-black/80 z-[300]" onClick={() => setRenameModal({ visible: false, canvas: null, newName: '' })} />
            <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[301] bg-[#0d0d0d] border border-white/10 rounded-2xl p-6 w-full max-w-sm">
                <h3 className="text-white font-bold mb-4">Rename Canvas</h3>
                <input 
                    value={renameModal.newName}
                    onChange={(e) => setRenameModal(prev => ({ ...prev, newName: e.target.value }))}
                    className="w-full bg-black border border-white/10 rounded-xl p-3 text-white outline-none focus:border-indigo-600 mb-4"
                    autoFocus
                    onKeyDown={(e) => e.key === 'Enter' && handleRenameCanvas()}
                />
                <div className="flex gap-2">
                    <button onClick={() => setRenameModal({ visible: false, canvas: null, newName: '' })} className="flex-1 py-2 text-gray-500 hover:text-white">Cancel</button>
                    <button onClick={handleRenameCanvas} className="flex-1 py-2 bg-indigo-600 text-white rounded-xl font-bold">Save</button>
                </div>
            </div>
        </>
      )}

      {/* TAG MODAL (Advanced with Autocomplete) */}
      {tagModal.visible && (
        <>
            <div className="fixed inset-0 bg-black/80 z-[300]" onClick={() => {
                setTagModal({ visible: false, canvas: null, tags: [] });
                setTagInput('');
            }} />
            <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[301] bg-[#0d0d0d] border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
                <h3 className="text-white font-bold mb-4 flex items-center gap-2">
                    <Tag size={16}/> 
                    Edit Tags: <span className="text-gray-400 font-normal truncate max-w-[150px]">{tagModal.canvas?.name}</span>
                </h3>
                
                {/* 1. Selected Tags Area */}
                <div className="flex flex-wrap gap-2 mb-4 min-h-[40px] p-3 bg-black/50 rounded-xl border border-white/5">
                    {tagModal.tags.length === 0 && <span className="text-gray-600 text-xs italic">No tags selected</span>}
                    {tagModal.tags.map((tagId, idx) => {
                        const tagRef = dbTags.find(t => t.id === tagId);
                        // Fallback purely for display if user has legacy string tags
                        const tagName = tagRef ? tagRef.title : tagId;
                        const tagColor = tagRef ? tagRef.color : '#6b7280';
                        
                        return (
                            <span 
                                key={idx} 
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold ring-1 ring-white/10"
                                style={{ backgroundColor: tagColor + '20', color: tagColor }}
                            >
                                {tagName}
                                <button 
                                    onClick={() => setTagModal(prev => ({ ...prev, tags: prev.tags.filter(t => t !== tagId) }))}
                                    className="hover:text-white"
                                >
                                    <X size={10} />
                                </button>
                            </span>
                        );
                    })}
                </div>

                {/* 2. Tag Input & Suggestions */}
                <div className="relative mb-6">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"/>
                    <input 
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        className="w-full bg-black border border-white/10 rounded-xl pl-9 pr-3 py-3 text-white outline-none focus:border-indigo-600 text-sm"
                        placeholder="Search or Create tag..."
                        autoFocus
                    />
                    
                    {/* Suggestions Dropdown */}
                    {tagInput && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-[#151515] border border-white/10 rounded-xl shadow-xl overflow-hidden z-20 max-h-40 overflow-y-auto custom-scrollbar">
                           {/* Filter logic */}
                           {(() => {
                               const availableTags = dbTags.filter(t => 
                                   !tagModal.tags.includes(t.id) && 
                                   t.title.toLowerCase().includes(tagInput.toLowerCase())
                               );
                               
                               const exactMatch = availableTags.find(t => t.title.toLowerCase() === tagInput.toLowerCase());

                               return (
                                   <>
                                     {availableTags.map(tag => (
                                         <button
                                            key={tag.id}
                                            onClick={() => {
                                                setTagModal(prev => ({ ...prev, tags: [...prev.tags, tag.id] }));
                                                setTagInput('');
                                            }}
                                            className="w-full text-left px-4 py-2 hover:bg-white/5 flex items-center gap-2 group transition-colors"
                                         >
                                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: tag.color }}></div>
                                            <span className="text-gray-300 text-sm group-hover:text-white">{tag.title}</span>
                                         </button>
                                     ))}
                                     
                                     {/* Create Option if no exact match */}
                                     {!exactMatch && (
                                         <button
                                            onClick={async () => {
                                                // Create New Tag Logic
                                                const newColor = '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0');
                                                const newTagData = {
                                                    id: 'tag_' + Date.now(),
                                                    title: tagInput.trim(),
                                                    color: newColor,
                                                    parentId: null
                                                };
                                                
                                                try {
                                                    // Save to Global Vault
                                                    await ipcRenderer.invoke('vault:save', { category: 'tags', id: newTagData.id, data: newTagData });
                                                    
                                                    // Add to local selection immediately
                                                    setTagModal(prev => ({ ...prev, tags: [...prev.tags, newTagData.id] }));
                                                    setTagInput('');
                                                    
                                                    // Notify app to refresh global tags
                                                    if(notifyVaultChange) notifyVaultChange();
                                                } catch(e) {
                                                    console.error("Failed to create tag", e);
                                                }
                                            }}
                                            className="w-full text-left px-4 py-2 hover:bg-indigo-600 hover:text-white flex items-center gap-2 text-indigo-400 font-bold border-t border-white/5"
                                         >
                                            <Plus size={12} /> Create "{tagInput}"
                                         </button>
                                     )}
                                   </>
                               );
                           })()}
                        </div>
                    )}
                </div>

                <div className="flex gap-2">
                    <button 
                        onClick={() => {
                            setTagModal({ visible: false, canvas: null, tags: [] });
                            setTagInput('');
                        }} 
                        className="flex-1 py-2 text-gray-500 hover:text-white"
                    >
                        Cancel
                    </button>
                    <button onClick={handleUpdateTags} className="flex-1 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-500 transition-colors">
                        Save Changes
                    </button>
                </div>
            </div>
        </>
      )}
    </div>
  );
};

export default CanvasPage;
