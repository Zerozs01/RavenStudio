import React, { useMemo, useState } from 'react';
import {
  ArrowLeft, FolderOpen, Plus, Users, Download, MapPin, Image,
  Trash, RotateCcw, Trash2, FileText, ChevronDown, ChevronRight, Edit3, Share2, X, Eye
} from 'lucide-react';

const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];

const getResearchItemName = (item) => item?.name || item?.title || item?.originalName || 'Untitled';

const getResearchItemSrc = (item) => item?.url || item?.path;

const isImageItem = (item) => {
  if (!item) return false;
  const src = getResearchItemSrc(item) || '';
  const name = getResearchItemName(item);
  const ext = (name.match(/\.[^.]+$/)?.[0] || '').toLowerCase();
  if (ext && IMAGE_EXTENSIONS.includes(ext)) return true;
  return IMAGE_EXTENSIONS.some((e) => src.toLowerCase().includes(e));
};

const getResearchPathParts = (item) => {
  const raw = getResearchItemSrc(item) || item?.id || getResearchItemName(item);
  if (!raw) return [getResearchItemName(item)];
  if (raw.startsWith('http://') || raw.startsWith('https://')) {
    return [getResearchItemName(item) || raw.split('/').pop()];
  }
  let path = raw.replace(/^vault:\/\//, '');
  path = path.replace(/^[A-Za-z]:[\\/]/, '');
  const idx = path.indexOf('research/');
  if (idx >= 0) path = path.slice(idx + 'research/'.length);
  path = path.replace(/\\/g, '/');
  const parts = path.split('/').filter(Boolean);
  if (!parts.length) return [getResearchItemName(item)];
  return parts;
};

const buildResearchTree = (items = []) => {
  const root = { name: 'root', key: '', folders: new Map(), files: [] };

  const addFile = (node, item, displayName) => {
    node.files.push({ item, displayName });
  };

  items.forEach((item) => {
    const parts = getResearchPathParts(item);
    if (parts.length <= 1) {
      addFile(root, item, parts[0] || getResearchItemName(item));
      return;
    }

    let node = root;
    for (let i = 0; i < parts.length - 1; i += 1) {
      const part = parts[i];
      const key = node.key ? `${node.key}/${part}` : part;
      if (!node.folders.has(part)) {
        node.folders.set(part, { name: part, key, folders: new Map(), files: [] });
      }
      node = node.folders.get(part);
    }

    const fileName = parts[parts.length - 1] || getResearchItemName(item);
    addFile(node, item, fileName);
  });

  return root;
};


const BinderSidebar = ({
  currentDoc,
  setBinderOpen,
  getManuscript,
  selectedScene,
  selectedChapter,
  expandedChapters,
  setExpandedChapters,
  selectScene,
  selectChapter,
  addChapter,
  addScene,
  renameChapter,
  renameScene,
  moveChapter,
  moveScene,
  isRenamingBinder,
  setIsRenamingBinder,
  renameValue,
  setRenameValue,
  showBinderContextMenu,
  // Characters
  setEditingProjectChar,
  setShowImportCharModal,
  hasGlobalBackup,
  removeFromProject,
  setDeleteCharConfirm,
  // Places
  setModals,
  setShowImportPlaceModal,
  quickViewPlace,
  setQuickViewPlace,
  hasGlobalPlaceBackup,
  canExportPlace,
  exportPlaceToGlobal,
  removePlaceFromProject,
  setDeleteProjectPlaceConfirm,
  // Research
  deleteResearchFile,
  insertResearchImage,
  // Trash
  restoreFromProjectTrash,
  deleteFromProjectTrash,
  ipcRenderer,
  handleAddResearch,
  onPreviewResearch,
}) => {
  const [researchExpanded, setResearchExpanded] = useState({});

  const researchTree = useMemo(
    () => buildResearchTree(currentDoc?.research || []),
    [currentDoc?.research]
  );

  const toggleResearchFolder = (key) => {
    setResearchExpanded((prev) => ({
      ...prev,
      [key]: prev[key] === false,
    }));
  };

  const isResearchFolderExpanded = (key) => researchExpanded[key] !== false;

  const renderResearchFiles = (files) =>
    files.map(({ item, displayName }, idx) => {
      const src = getResearchItemSrc(item);
      return (
        <div
          key={item.id || `research_${idx}`}
          onClick={() => {
            if (src && insertResearchImage) {
              insertResearchImage(src, displayName);
            }
          }}
          className="flex items-center gap-2 px-2 py-1 mx-1 rounded cursor-pointer text-gray-500 hover:bg-white/5 hover:text-white group/research"
          title="Click to insert into document"
        >
          {isImageItem(item) ? (
            <img
              src={src}
              alt={displayName}
              className="w-6 h-6 rounded object-cover border border-white/10"
            />
          ) : (
            <Image size={10} />
          )}
          <span className="text-[10px] truncate flex-1">{displayName}</span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (onPreviewResearch) onPreviewResearch(item);
            }}
            className="p-0.5 text-gray-700 hover:text-blue-400 opacity-0 group-hover/research:opacity-100 transition-opacity"
            title="Preview"
          >
            <Eye size={10} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              deleteResearchFile && deleteResearchFile(item.id || idx);
            }}
            className="p-0.5 text-gray-700 hover:text-red-500 opacity-0 group-hover/research:opacity-100 transition-opacity"
            title="Delete"
          >
            <X size={10} />
          </button>
        </div>
      );
    });

  const renderResearchFolder = (node, depth = 0) => {
    const expanded = isResearchFolderExpanded(node.key);
    const folders = Array.from(node.folders.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );

    return (
      <div key={node.key} className="space-y-1">
        <div
          className="flex items-center gap-2 px-2 py-1 mx-1 rounded cursor-pointer text-gray-500 hover:bg-white/5 hover:text-white"
          onClick={() => toggleResearchFolder(node.key)}
          style={{ marginLeft: depth * 8 }}
        >
          {expanded ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
          <FolderOpen size={10} />
          <span className="text-[10px] truncate">{node.name}</span>
        </div>
        {expanded && (
          <div className="space-y-1">
            {folders.map((folder) => renderResearchFolder(folder, depth + 1))}
            {renderResearchFiles(node.files)}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-56 bg-[#0a0a0a] border-r border-[#1a1a1a] flex flex-col h-full flex-shrink-0 transition-all duration-300">
      {/* Binder Header */}
      <div className="h-9 flex items-center px-3 border-b border-[#1a1a1a] bg-[#080808]">
        <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest truncate flex-1">
          {currentDoc.title}
        </span>
        <button 
          onClick={() => setBinderOpen(false)} 
          className="text-gray-500 hover:text-white p-1 rounded hover:bg-white/10"
        >
          <ArrowLeft size={12}/>
        </button>
      </div>
      
      {/* Binder Tree */}
      <div className="flex-1 overflow-y-auto custom-scrollbar py-2">
        {/* MANUSCRIPT Section */}
        <div className="px-2 mb-3">
          <div 
            className="flex items-center gap-2 px-2 py-1.5 text-[10px] font-black text-amber-500 uppercase tracking-wider cursor-pointer hover:bg-white/5 rounded group"
            onContextMenu={(e) => {
              e.preventDefault();
              showBinderContextMenu(e.clientX, e.clientY, 'manuscript');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addChapter();
              }
            }}
            tabIndex={0}
          >
            <FolderOpen size={14}/>
            <span className="flex-1">Manuscript</span>
            <button 
              onClick={(e) => { e.stopPropagation(); addChapter(); }}
              className="p-0.5 text-amber-600 hover:text-amber-400 opacity-0 group-hover:opacity-100 transition-opacity"
              title="Add Chapter"
            >
              <Plus size={10}/>
            </button>
          </div>
          
          {/* Chapter > Scenes */}
          <div className="ml-2 border-l border-[#1a1a1a]">
            {getManuscript().map((chapter, chapterIdx) => {
              const isExpanded = expandedChapters[chapterIdx] !== false;
              return (
                <ChapterItem
                  key={chapter.id || chapterIdx}
                  chapter={chapter}
                  chapterIdx={chapterIdx}
                  isExpanded={isExpanded}
                  setExpandedChapters={setExpandedChapters}
                  selectedChapter={selectedChapter}
                  selectedScene={selectedScene}
                  selectChapter={selectChapter}
                  selectScene={selectScene}
                  addScene={addScene}
                  renameChapter={renameChapter}
                  renameScene={renameScene}
                  moveChapter={moveChapter}
                  moveScene={moveScene}
                  isRenamingBinder={isRenamingBinder}
                  setIsRenamingBinder={setIsRenamingBinder}
                  renameValue={renameValue}
                  setRenameValue={setRenameValue}
                  showBinderContextMenu={showBinderContextMenu}
                />
              );
            })}
          </div>
        </div>

        {/* CHARACTERS Section */}
        <div className="px-2 mb-3">
          <div className="flex items-center gap-2 px-2 py-1.5 text-[10px] font-black text-blue-400 uppercase tracking-wider cursor-pointer hover:bg-white/5 rounded group">
            <Users size={14}/>
            <span className="flex-1">ตัวละคร</span>
            <div className="hidden group-hover:flex items-center gap-1">
              <button 
                onClick={(e) => { e.stopPropagation(); setEditingProjectChar({ isNew: true }); }}
                className="p-0.5 hover:bg-blue-600 rounded text-blue-400 hover:text-white transition-colors"
                title="เพิ่มตัวละครใหม่"
              >
                <Plus size={10}/>
              </button>
              <button 
                onClick={(e) => { e.stopPropagation(); setShowImportCharModal(true); }}
                className="p-0.5 hover:bg-indigo-600 rounded text-indigo-400 hover:text-white transition-colors"
                title="นำเข้าจาก Global"
              >
                <Download size={10}/>
              </button>
            </div>
          </div>
          <div className="ml-4 border-l border-[#1a1a1a]/50">
            {(currentDoc.characters || []).length === 0 ? (
              <div className="text-[9px] text-gray-700 px-2 py-1 italic flex items-center gap-2">
                <span>ยังไม่มีตัวละคร</span>
                <button 
                  onClick={() => setEditingProjectChar({ isNew: true })}
                  className="text-blue-500 hover:underline"
                >เพิ่ม</button>
              </div>
            ) : (
              (currentDoc.characters || []).map((char, idx) => (
                <CharacterItem
                  key={char.id || `char_${idx}`}
                  char={char}
                  idx={idx}
                  setEditingProjectChar={setEditingProjectChar}
                  hasGlobalBackup={hasGlobalBackup}
                  removeFromProject={removeFromProject}
                  setDeleteCharConfirm={setDeleteCharConfirm}
                  ipcRenderer={ipcRenderer}
                />
              ))
            )}
          </div>
        </div>

        {/* PLACES Section */}
        <div className="px-2 mb-3">
          <div className="flex items-center gap-2 px-2 py-1.5 text-[10px] font-black text-emerald-400 uppercase tracking-wider cursor-pointer hover:bg-white/5 rounded group">
            <MapPin size={14}/>
            <span className="flex-1">Places</span>
            <div className="hidden group-hover:flex items-center gap-1">
              <button 
                onClick={(e) => { e.stopPropagation(); setModals({ active: 'addPlace', data: { projectId: currentDoc.id } }); }}
                className="p-0.5 hover:bg-emerald-600 rounded text-emerald-400 hover:text-white transition-colors"
                title="เพิ่มสถานที่ใหม่"
              >
                <Plus size={10}/>
              </button>
              <button 
                onClick={(e) => { e.stopPropagation(); setShowImportPlaceModal(true); }}
                className="p-0.5 hover:bg-indigo-600 rounded text-indigo-400 hover:text-white transition-colors"
                title="นำเข้าจาก Global"
              >
                <Download size={10}/>
              </button>
            </div>
          </div>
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
                />
              ))
            )}
          </div>
        </div>

        {/* RESEARCH Section */}
        <div className="px-2 mb-3">
          <div 
            className="flex items-center gap-2 px-2 py-1.5 text-[10px] font-black text-pink-400 uppercase tracking-wider cursor-pointer hover:bg-white/5 rounded group"
            onClick={handleAddResearch}
          >
            <Image size={14}/>
            <span className="flex-1">Research</span>
            <button 
              onClick={(e) => { 
                e.stopPropagation(); 
                handleAddResearch(); 
              }}
              className="p-0.5 hover:bg-pink-600 rounded text-pink-400 hover:text-white transition-colors opacity-0 group-hover:opacity-100"
              title="Add Research"
            >
              <Plus size={10}/>
            </button>
          </div>
          <div className="ml-4 border-l border-[#1a1a1a]/50 max-h-[40vh] overflow-y-auto custom-scrollbar">
            {(currentDoc.research || []).length === 0 ? (
              <div className="text-[9px] text-gray-700 px-2 py-1 italic">No research files</div>
            ) : (
              <div className="space-y-1">
                {Array.from(researchTree.folders.values()).map((folder) =>
                  renderResearchFolder(folder)
                )}
                {renderResearchFiles(researchTree.files)}
              </div>
            )}
          </div>
        </div>

        {/* TRASH Section */}
        <div className="px-2 mb-3">
          <div className="flex items-center gap-2 px-2 py-1.5 text-[10px] font-black text-red-400/70 uppercase tracking-wider cursor-pointer hover:bg-white/5 rounded group">
            <Trash size={14}/>
            <span className="flex-1">Trash ({(currentDoc.trash || []).length})</span>
          </div>
          <div className="ml-4 border-l border-[#1a1a1a]/50">
            {(currentDoc.trash || []).length === 0 ? (
              <div className="text-[9px] text-gray-700 px-2 py-1 italic">Trash is empty</div>
            ) : (
              (currentDoc.trash || []).map((item, idx) => (
                <div 
                  key={item.id || `trash_${idx}`}
                  className="flex items-center gap-2 px-2 py-1 mx-1 rounded cursor-pointer text-gray-500 hover:bg-white/5 hover:text-white group/trash"
                >
                  {item.type === 'chapter' ? <FolderOpen size={10}/> : <FileText size={10}/>}
                  <span className="text-[10px] truncate flex-1">{item.data?.title || 'Deleted'}</span>
                  <button 
                    onClick={(e) => { e.stopPropagation(); restoreFromProjectTrash && restoreFromProjectTrash(item); }}
                    className="p-0.5 text-gray-700 hover:text-green-400 opacity-0 group-hover/trash:opacity-100"
                    title="Restore"
                  >
                    <RotateCcw size={10}/>
                  </button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); deleteFromProjectTrash && deleteFromProjectTrash(item); }}
                    className="p-0.5 text-gray-700 hover:text-red-500 opacity-0 group-hover/trash:opacity-100"
                    title="Delete permanently"
                  >
                    <Trash2 size={10}/>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * ChapterItem - Single chapter in binder tree
 */
const ChapterItem = ({
  chapter,
  chapterIdx,
  isExpanded,
  setExpandedChapters,
  selectedChapter,
  selectedScene,
  selectChapter,
  selectScene,
  addScene,
  renameChapter,
  renameScene,
  moveChapter,
  moveScene,
  isRenamingBinder,
  setIsRenamingBinder,
  renameValue,
  setRenameValue,
  showBinderContextMenu,
}) => {
  // Renaming mode
  if (isRenamingBinder?.type === 'chapter' && isRenamingBinder?.chapterIdx === chapterIdx) {
    return (
      <input
        ref={(input) => input && input.focus()}
        onFocus={(e) => e.target.select()}
        value={renameValue}
        onChange={(e) => setRenameValue(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Enter') {
            renameChapter(chapterIdx, renameValue);
            setIsRenamingBinder(null);
          } else if (e.key === 'Escape') {
            setIsRenamingBinder(null);
          }
        }}
        onBlur={() => {
          renameChapter(chapterIdx, renameValue);
          setIsRenamingBinder(null);
        }}
        onClick={(e) => e.stopPropagation()}
        className="w-full mx-1 px-2 py-1 bg-[#111] border border-indigo-500 rounded text-[11px] text-white outline-none"
      />
    );
  }

  return (
    <div className="group/chapter">
      {/* Chapter Row */}
      <div 
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData('binder-chapter', String(chapterIdx));
          e.dataTransfer.effectAllowed = 'move';
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.currentTarget.classList.add('border-t-2', 'border-indigo-500');
        }}
        onDragLeave={(e) => {
          e.currentTarget.classList.remove('border-t-2', 'border-indigo-500');
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.currentTarget.classList.remove('border-t-2', 'border-indigo-500');
          const fromIdx = parseInt(e.dataTransfer.getData('binder-chapter'));
          if (!isNaN(fromIdx)) {
            moveChapter(fromIdx, chapterIdx);
          }
        }}
        className={`flex items-center gap-1 px-1 py-1 mx-1 rounded cursor-pointer transition-all group
          ${selectedChapter === chapterIdx 
            ? 'bg-amber-600/20 text-amber-300' 
            : 'text-gray-400 hover:bg-white/5 hover:text-white'}
        `}
        onClick={() => selectChapter(chapterIdx)}
        onDoubleClick={() => {
          setRenameValue(chapter.title);
          setIsRenamingBinder({ type: 'chapter', chapterIdx });
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          showBinderContextMenu(e.clientX, e.clientY, 'chapter', chapterIdx);
        }}
        onKeyDown={async (e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          e.stopPropagation();
          setExpandedChapters((prev) => ({ ...prev, [chapterIdx]: true }));
          const created = await addScene(chapterIdx);
          if (created && typeof created.sceneIdx === 'number') {
            selectScene(chapterIdx, created.sceneIdx);
          }
        }}
        tabIndex={0}
      >
        <button
          onClick={(e) => {
            e.stopPropagation();
            setExpandedChapters(prev => ({...prev, [chapterIdx]: !isExpanded}));
          }}
          className="p-0.5 hover:bg-white/10 rounded"
        >
          {isExpanded ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
        </button>
        <span className="text-sm cursor-grab">📁</span>
        <span className="text-[11px] font-bold truncate flex-1">{chapter.title}</span>
        <span className="text-[8px] text-gray-600">{(chapter.scenes || []).length}</span>
      </div>
      
      {/* Scenes */}
      {isExpanded && (
        <div className="ml-4 border-l border-[#1a1a1a]/50">
          {(chapter.scenes || []).map((scene, sceneIdx) => (
            <SceneItem
              key={scene.id || sceneIdx}
              scene={scene}
              chapterIdx={chapterIdx}
              sceneIdx={sceneIdx}
              selectedScene={selectedScene}
              selectScene={selectScene}
              renameScene={renameScene}
              moveScene={moveScene}
              addScene={addScene}
              isRenamingBinder={isRenamingBinder}
              setIsRenamingBinder={setIsRenamingBinder}
              renameValue={renameValue}
              setRenameValue={setRenameValue}
              showBinderContextMenu={showBinderContextMenu}
            />
          ))}
        </div>
      )}
    </div>
  );
};

/**
 * SceneItem - Single scene in binder tree
 */
const SceneItem = ({
  scene,
  chapterIdx,
  sceneIdx,
  selectedScene,
  selectScene,
  renameScene,
  moveScene,
  addScene,
  isRenamingBinder,
  setIsRenamingBinder,
  renameValue,
  setRenameValue,
  showBinderContextMenu,
}) => {
  // Renaming mode
  if (isRenamingBinder?.type === 'scene' && 
      isRenamingBinder?.chapterIdx === chapterIdx && 
      isRenamingBinder?.sceneIdx === sceneIdx) {
    return (
      <input
        ref={(input) => input && input.focus()}
        onFocus={(e) => e.target.select()}
        value={renameValue}
        onChange={(e) => setRenameValue(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Enter') {
            renameScene(chapterIdx, sceneIdx, renameValue);
            setIsRenamingBinder(null);
          } else if (e.key === 'Escape') {
            setIsRenamingBinder(null);
          }
        }}
        onBlur={() => {
          renameScene(chapterIdx, sceneIdx, renameValue);
          setIsRenamingBinder(null);
        }}
        onClick={(e) => e.stopPropagation()}
        className="w-full mx-1 px-2 py-0.5 bg-[#111] border border-indigo-500 rounded text-[10px] text-white outline-none"
      />
    );
  }

  return (
    <div 
      draggable
      onDragStart={(e) => {
        e.stopPropagation();
        e.dataTransfer.setData('binder-scene', JSON.stringify({ chapterIdx, sceneIdx }));
        e.dataTransfer.effectAllowed = 'move';
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.classList.add('border-t-2', 'border-indigo-500');
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.classList.remove('border-t-2', 'border-indigo-500');
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.classList.remove('border-t-2', 'border-indigo-500');
        const data = e.dataTransfer.getData('binder-scene');
        if (data) {
          const source = JSON.parse(data);
          moveScene(source.chapterIdx, source.sceneIdx, chapterIdx, sceneIdx);
        }
      }}
      onClick={(e) => { e.stopPropagation(); selectScene(chapterIdx, sceneIdx); }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        setRenameValue(scene.title);
        setIsRenamingBinder({ type: 'scene', chapterIdx, sceneIdx });
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        showBinderContextMenu(e.clientX, e.clientY, 'scene', chapterIdx, sceneIdx);
      }}
      tabIndex={0}
      className={`flex items-center gap-2 px-2 py-1 mx-1 rounded cursor-pointer transition-all
        ${selectedScene?.chapterIdx === chapterIdx && selectedScene?.sceneIdx === sceneIdx 
          ? 'bg-indigo-600/20 text-indigo-300' 
          : 'text-gray-500 hover:bg-white/5 hover:text-white'}
      `}
    >
      <span className="text-xs cursor-grab">📄</span>
      <span className="text-[10px] truncate">{scene.title}</span>
    </div>
  );
};

/**
 * CharacterItem - Single character in binder
 */
const CharacterItem = ({
  char,
  idx,
  setEditingProjectChar,
  hasGlobalBackup,
  removeFromProject,
  setDeleteCharConfirm,
  ipcRenderer,
}) => {
  // Safety: Ensure char has an ID
  if (!char.id) {
    char.id = `legacy_char_${idx}_${Date.now()}`;
  }

  return (
    <div 
      onClick={() => setEditingProjectChar(char)}
      onContextMenu={async (e) => {
        e.preventDefault();
        const action = await ipcRenderer.invoke('dialog:confirm', { 
          message: `${char.name}\n\n[OK] = แก้ไข\n[Cancel] = ลบ/Export (ใช้ปุ่มใน Modal)` 
        });
        if (action) setEditingProjectChar(char);
      }}
      className="flex items-center gap-2 px-2 py-1 mx-1 rounded cursor-pointer text-gray-500 hover:bg-white/5 hover:text-white group/char"
    >
      {/* Mini Avatar */}
      {char.avatar ? (
        <img src={char.avatar} className="w-4 h-4 rounded-full object-cover border border-white/10"/>
      ) : (
        <span className="w-4 h-4 rounded-full bg-blue-900/30 flex items-center justify-center text-[8px] text-blue-400">👤</span>
      )}
      <span className="text-[10px] truncate flex-1">{char.name}</span>
      
      {/* Backup Status Indicator */}
      {(() => {
        const backup = hasGlobalBackup(char);
        if (char.exportedGlobalId && backup) {
          return <span className="text-[7px] text-green-500" title="ส่งออกแล้ว">✓</span>;
        }
        if (char.sourceGlobalId && !char.exportedGlobalId && backup) {
          return <span className="text-[7px] text-indigo-500" title="นำเข้าจาก Global">●</span>;
        }
        if ((char.sourceGlobalId || char.exportedGlobalId) && !backup) {
          return <span className="text-[7px] text-red-500" title="ต้นทางถูกลบแล้ว">⚠</span>;
        }
        if (!char.sourceGlobalId && !char.exportedGlobalId) {
          return <span className="text-[8px] font-bold text-amber-500" title="ยังไม่ส่งออกไป Global">!</span>;
        }
        return null;
      })()}
      
      {/* Action Button */}
      {hasGlobalBackup(char) ? (
        <button 
          onClick={(e) => { e.stopPropagation(); removeFromProject(char.id); }}
          className="p-0.5 text-gray-700 hover:text-indigo-400 opacity-0 group-hover/char:opacity-100 transition-opacity"
          title="นำออกจากโปรเจค"
        >
          <ArrowLeft size={10}/>
        </button>
      ) : (
        <button 
          onClick={(e) => { e.stopPropagation(); setDeleteCharConfirm({ char, inputValue: '' }); }}
          className="p-0.5 text-gray-700 hover:text-red-500 opacity-0 group-hover/char:opacity-100 transition-opacity"
          title="ลบตัวละคร"
        >
          <Trash2 size={10}/>
        </button>
      )}
    </div>
  );
};

/**
 * PlaceItem - Single place in binder
 */
const PlaceItem = ({
  place,
  quickViewPlace,
  setQuickViewPlace,
  hasGlobalPlaceBackup,
  canExportPlace,
  exportPlaceToGlobal,
  removePlaceFromProject,
  setDeleteProjectPlaceConfirm,
}) => {
  const isSelected = quickViewPlace && (quickViewPlace.id === place.id || quickViewPlace.name === place.name);
  
  return (
    <div className="relative group/place">
      <div 
        className={`flex items-center gap-2 px-2 py-1 mx-1 rounded cursor-pointer transition-colors ${
          isSelected ? 'bg-emerald-900/40 text-white' : 'text-gray-500 hover:bg-white/5 hover:text-white'
        }`}
        onClick={(e) => {
          e.stopPropagation();
          setQuickViewPlace(isSelected ? null : { ...place });
        }}
      >
        <span className="text-xs">📍</span>
        <span className="text-[10px] truncate flex-1">{place.name}</span>
        
        {/* Status Indicators */}
        {(() => {
          const backup = hasGlobalPlaceBackup(place);
          if (place.sourceGlobalId && backup) {
            return <span className="text-[7px] text-indigo-500" title="นำเข้าจาก Global">●</span>;
          }
          if (place.wasExported && backup) {
            return <span className="text-[7px] text-green-500" title="ส่งออกไป Global แล้ว">✓</span>;
          }
          if ((place.sourceGlobalId || place.exportedGlobalId || place.wasExported) && !backup) {
            return <span className="text-[7px] text-orange-500" title="สำเนา Global ถูกลบแล้ว">⚠</span>;
          }
          if (!place.sourceGlobalId && !place.wasExported) {
            return <span className="text-[8px] font-bold text-amber-500" title="ยังไม่ส่งออกไป Global">!</span>;
          }
          return null;
        })()}
        
        {/* Export Button */}
        {canExportPlace(place) && (
          <button 
            onClick={async (e) => { 
              e.stopPropagation(); 
              await exportPlaceToGlobal(place);
            }}
            className="p-0.5 text-gray-700 hover:text-green-400 opacity-0 group-hover/place:opacity-100 transition-opacity"
            title={place.wasExported ? "ส่งออกไป Global อีกครั้ง" : "ส่งออกไป Global"}
          >
            <Share2 size={10}/>
          </button>
        )}
        
        {/* Remove/Delete Button */}
        {hasGlobalPlaceBackup(place) ? (
          <button 
            onClick={(e) => { e.stopPropagation(); removePlaceFromProject(place.id); }}
            className="p-0.5 text-gray-700 hover:text-indigo-400 opacity-0 group-hover/place:opacity-100 transition-opacity"
            title="นำออกจากโปรเจค"
          >
            <ArrowLeft size={10}/>
          </button>
        ) : (
          <button 
            onClick={(e) => { e.stopPropagation(); setDeleteProjectPlaceConfirm({ place, inputValue: '' }); }}
            className="p-0.5 text-gray-700 hover:text-red-500 opacity-0 group-hover/place:opacity-100 transition-opacity"
            title="ลบสถานที่"
          >
            <Trash2 size={10}/>
          </button>
        )}
      </div>
    </div>
  );
};

/**
 * OutlineView - Table-style view of manuscript (Scrivener-style)
 */
const OutlineView = ({
  manuscript,
  selectedScene,
  selectedChapter,
  selectScene,
  selectChapter,
  expandedOutlineChapters,
  setExpandedOutlineChapters,
}) => {
  // Initialize expanded state if needed
  const isChapterExpanded = (chapterIdx) => {
    return expandedOutlineChapters?.[chapterIdx] !== false; // Default expanded
  };
  
  const toggleChapter = (chapterIdx, e) => {
    e.stopPropagation();
    setExpandedOutlineChapters?.(prev => ({
      ...prev,
      [chapterIdx]: !isChapterExpanded(chapterIdx)
    }));
  };

  return (
    <div className="flex-1 overflow-auto custom-scrollbar bg-[#080808]">
      {/* Table Header */}
      <div className="sticky top-0 bg-[#0d0d0d] border-b border-white/10 z-10">
        <div className="grid grid-cols-12 gap-2 px-4 py-2 text-[9px] font-black uppercase tracking-widest text-gray-500">
          <div className="col-span-4">Title & Synopsis</div>
          <div className="col-span-1 text-center">Label</div>
          <div className="col-span-2 text-center">Status</div>
          <div className="col-span-2 text-center">Chapter</div>
          <div className="col-span-1 text-center">Target</div>
          <div className="col-span-1 text-center">Words</div>
          <div className="col-span-1 text-center">Progress</div>
        </div>
      </div>
      
      {/* Table Body */}
      <div className="divide-y divide-white/5">
        {manuscript.map((chapter, chapterIdx) => {
          const chapterWordCount = (chapter.scenes || []).reduce((sum, s) => 
            sum + (s.content?.split(/\s+/).filter(Boolean).length || 0), 0
          );
          const chapterTarget = (chapter.scenes || []).reduce((sum, s) => 
            sum + (s.targetWords || 1000), 0
          );
          const chapterProgress = chapterTarget > 0 
            ? Math.min(100, Math.round((chapterWordCount / chapterTarget) * 100)) 
            : 0;
          
          return (
            <div key={chapter.id || chapterIdx}>
              {/* Chapter Row */}
              <div 
                onClick={() => selectChapter(chapterIdx)}
                className={`grid grid-cols-12 gap-2 px-4 py-3 cursor-pointer transition-all ${
                  selectedChapter === chapterIdx 
                    ? 'bg-amber-950/30' 
                    : 'hover:bg-white/5'
                }`}
              >
                {/* Title & Synopsis */}
                <div className="col-span-4 flex items-center gap-2">
                  <button 
                    onClick={(e) => toggleChapter(chapterIdx, e)}
                    className="text-amber-500 hover:text-amber-400"
                  >
                    {isChapterExpanded(chapterIdx) ? <ChevronDown size={14}/> : <ChevronRight size={14}/>}
                  </button>
                  <FolderOpen size={14} className="text-amber-500"/>
                  <span className="font-bold text-amber-400 truncate">{chapter.title}</span>
                  <span className="text-[10px] text-gray-600 ml-1">({(chapter.scenes || []).length})</span>
                </div>
                {/* Label */}
                <div className="col-span-1 flex justify-center items-center">
                  {chapter.label && chapter.label !== 'none' && (
                    <div className={`w-3 h-3 rounded-full ${
                      chapter.label === 'red' ? 'bg-red-500' :
                      chapter.label === 'yellow' ? 'bg-yellow-500' :
                      chapter.label === 'green' ? 'bg-green-500' :
                      chapter.label === 'blue' ? 'bg-blue-500' :
                      'bg-purple-500'
                    }`}/>
                  )}
                </div>
                {/* Status */}
                <div className="col-span-2 flex justify-center items-center">
                  {chapter.status && (
                    <span className={`text-[8px] font-bold px-2 py-0.5 rounded ${
                      chapter.status === 'done' || chapter.status === 'final_draft' ? 'bg-emerald-900/30 text-emerald-400' :
                      chapter.status === 'revised_draft' ? 'bg-blue-900/30 text-blue-400' :
                      chapter.status === 'first_draft' ? 'bg-yellow-900/30 text-yellow-400' :
                      chapter.status === 'in_progress' ? 'bg-purple-900/30 text-purple-400' :
                      'bg-gray-800 text-gray-500'
                    }`}>
                      {(chapter.status || '').replace(/_/g, ' ').toUpperCase()}
                    </span>
                  )}
                </div>
                {/* Chapter (folder name) - empty for chapter row */}
                <div className="col-span-2"></div>
                {/* Target */}
                <div className="col-span-1 text-center text-[10px] text-gray-500 font-mono">
                  {chapterTarget.toLocaleString()}
                </div>
                {/* Words */}
                <div className="col-span-1 text-center text-[10px] text-gray-400 font-mono">
                  {chapterWordCount.toLocaleString()}
                </div>
                {/* Progress */}
                <div className="col-span-1 flex items-center gap-1 px-1">
                  <div className="flex-1 h-1.5 bg-[#1a1a1a] rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all ${
                        chapterProgress >= 100 ? 'bg-green-500' :
                        chapterProgress >= 75 ? 'bg-blue-500' :
                        chapterProgress >= 50 ? 'bg-yellow-500' :
                        'bg-gray-600'
                      }`}
                      style={{ width: `${chapterProgress}%` }}
                    />
                  </div>
                  <span className="text-[9px] text-gray-500 font-mono">{chapterProgress}%</span>
                </div>
              </div>
              
              {/* Scene Rows */}
              {isChapterExpanded(chapterIdx) && (chapter.scenes || []).map((scene, sceneIdx) => {
                const wordCount = scene.content?.split(/\s+/).filter(Boolean).length || 0;
                const targetWords = scene.targetWords || 1000;
                const progress = Math.min(100, Math.round((wordCount / targetWords) * 100));
                const isSelected = selectedScene?.chapterIdx === chapterIdx && selectedScene?.sceneIdx === sceneIdx;
                
                return (
                  <div 
                    key={scene.id || sceneIdx}
                    onClick={() => selectScene(chapterIdx, sceneIdx)}
                    className={`grid grid-cols-12 gap-2 px-4 py-2 cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-indigo-950/30' 
                        : 'hover:bg-white/5'
                    }`}
                  >
                    {/* Title & Synopsis */}
                    <div className="col-span-4 pl-10 flex flex-col justify-center">
                      <div className="flex items-center gap-2">
                        <FileText size={12} className="text-gray-500 flex-shrink-0"/>
                        <span className="text-sm text-gray-300 truncate">{scene.title}</span>
                      </div>
                      {scene.synopsis && (
                        <p className="text-[10px] text-gray-600 truncate ml-5 mt-0.5">{scene.synopsis}</p>
                      )}
                    </div>
                    {/* Label */}
                    <div className="col-span-1 flex justify-center items-center">
                      {scene.label && scene.label !== 'none' && (
                        <div className={`w-2.5 h-2.5 rounded-full ${
                          scene.label === 'red' ? 'bg-red-500' :
                          scene.label === 'yellow' ? 'bg-yellow-500' :
                          scene.label === 'green' ? 'bg-green-500' :
                          scene.label === 'blue' ? 'bg-blue-500' :
                          'bg-purple-500'
                        }`}/>
                      )}
                    </div>
                    {/* Status */}
                    <div className="col-span-2 flex justify-center items-center">
                      {scene.status && (
                        <span className={`text-[8px] font-bold px-2 py-0.5 rounded ${
                          scene.status === 'done' || scene.status === 'final_draft' ? 'bg-emerald-900/30 text-emerald-400' :
                          scene.status === 'revised_draft' ? 'bg-blue-900/30 text-blue-400' :
                          scene.status === 'first_draft' ? 'bg-yellow-900/30 text-yellow-400' :
                          scene.status === 'in_progress' ? 'bg-purple-900/30 text-purple-400' :
                          'bg-gray-800 text-gray-500'
                        }`}>
                          {scene.status.replace(/_/g, ' ').toUpperCase()}
                        </span>
                      )}
                    </div>
                    {/* Chapter (folder name) */}
                    <div className="col-span-2 flex justify-center items-center">
                      <span className="text-[10px] text-amber-500/70 truncate">{chapter.title}</span>
                    </div>
                    {/* Target */}
                    <div className="col-span-1 text-center text-[10px] text-gray-500 font-mono">
                      {targetWords.toLocaleString()}
                    </div>
                    {/* Words */}
                    <div className="col-span-1 text-center text-[10px] text-gray-400 font-mono">
                      {wordCount.toLocaleString()}
                    </div>
                    {/* Progress */}
                    <div className="col-span-1 flex items-center gap-1 px-1">
                      <div className="flex-1 h-1 bg-[#1a1a1a] rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all ${
                            progress >= 100 ? 'bg-green-500' :
                            progress >= 75 ? 'bg-blue-500' :
                            progress >= 50 ? 'bg-yellow-500' :
                            'bg-gray-600'
                          }`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <span className="text-[9px] text-gray-500 font-mono">{progress}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * CorkboardView - Card grid view grouped by chapter (Scrivener-style)
 */

export { OutlineView };
export default BinderSidebar;
