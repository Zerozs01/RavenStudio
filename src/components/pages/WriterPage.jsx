/**
 * WriterPage Component
 * 
 * Extracted from App.jsx - Main writing interface with:
 * - Binder sidebar (manuscript tree)
 * - TipTap editor
 * - Right inspector panel (scene info, vocabulary, etc.)
 * 
 * Phase 1: Receive all data as props from App.jsx
 * Phase 2: (Future) Connect directly to Zustand stores
 */

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useDocumentStore, useCharacterStore, usePlaceStore, useBinderStore, useUIStore } from '../../stores';
import {
  Book, FolderOpen, ChevronRight, ChevronDown, Plus, Users, MapPin,
  ArrowLeft, Download, Edit3, Trash2, Share2, FileText, Layers,
  Activity, Wind, Book as BookIcon, Flame, Maximize2, StickyNote,
  Sun, Minus, Eye, EyeOff, PanelLeft, PanelRight, User, 
  LayoutGrid, List, GitCommit, ChevronLeft, Image,
  RotateCcw, Trash, FilePlus, X
} from 'lucide-react';

import TiptapEditor from '../TiptapEditor';
import EditorToolbar from '../EditorToolbar';
import { VOCABULARY_DATABASE, CATEGORY_DEFINITIONS } from '../../data/vocabularyData';
import VocabularyManager from '../VocabularyManager';
import TimelineView from '../writing/TimelineView';
import MediaPreviewModal from '../MediaPreviewModal';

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

// Aftermath tags data
const AFTERMATH_TAGS = [
  { label: 'Physical Exhaustion', value: 'ร่างกายของเธออ่อนล้า หายใจไม่ทัน' },
  { label: 'Emotional Collapse', value: 'น้ำตาไหลพราก ไม่สามารถควบคุมอารมณ์ได้' },
  { label: 'Trembling', value: 'ตัวสั่นเทา ไม่สามารถหยุดได้' },
  { label: 'Lingering Pleasure', value: 'คลื่นความสุขที่ยังคงซ่านไปทั่วร่าง' },
  { label: 'Surrender', value: 'ยอมจำนนอย่างสิ้นเชิง ไม่มีแรงต่อต้าน' },
];

const WriterPage = ({
  // Document state
  currentDoc,
  setCurrentDoc,
  
  selectScene,
  selectChapter,
  
  // Right sidebar state
  isRightSidebarOpen,
  setRightSidebarOpen,
  rightSidebarWidth,
  setRightSidebarWidth,
  toolkitTab,
  setToolkitTab,
  notesPanelHeight,
  setNotesPanelHeight,
  
  // Editor state  
  editorRef,
  setEditorRef,
  viewMode,
  setViewMode,
  isTypewriterMode,
  setTypewriterMode,
  zoomLevel,
  setZoomLevel,
  showWordCounter,
  setShowWordCounter,
  focusMode,
  setFocusMode,
  
  // Editor functions
  insertText,
  applyFormat,
  handleExport,
  
  // Vocabulary state
  isRawMode,
  toggleRawMode,
  wordCat,
  setWordCat,
  atlasCat,
  setAtlasCat,
  dbAtlas,
  selectedAftermath,
  setSelectedAftermath,
  vocabManagerOpen,
  setVocabManagerOpen,
  
  // Modals
  setModals,
  setAlchemyModal,
  
  // Incognito mode
  isIncognito,
  toggleIncognito,
  
  // Research Browser
  setResearchBrowserModal,
  deleteResearchFile,
  insertResearchImage,
  
  // Misc
  ipcRenderer,
  saveToVault,
  loadVault,
  settings,
  }) => {
  const { content, setContent, docNotes, setDocNotes } = useDocumentStore();
  const {
    dbCharacters,
    setEditingProjectChar,
    setShowImportCharModal,
    setDeleteCharConfirm,
    removeFromProject: removeFromProjectAction,
    hasGlobalBackup,
  } = useCharacterStore();
  const {
    dbPlaces,
    quickViewPlace,
    setQuickViewPlace,
    setShowImportPlaceModal,
    setDeleteProjectPlaceConfirm,
    removePlaceFromProject: removePlaceFromProjectAction,
    exportPlaceToGlobal: exportPlaceToGlobalAction,
    hasGlobalPlaceBackup,
    canExportPlace,
  } = usePlaceStore();
  const { isBinderOpen, setBinderOpen, showBinderContextMenu } = useUIStore();
  const {
    selectedScene,
    selectedChapter,
    expandedChapters,
    setExpandedChapters,
    isRenamingBinder,
    setIsRenamingBinder,
    renameValue,
    setRenameValue,
    getManuscript: getManuscriptAction,
    getSelectedSceneObj: getSelectedSceneObjAction,
    addChapter: addChapterAction,
    addScene: addSceneAction,
    renameChapter: renameChapterAction,
    renameScene: renameSceneAction,
    moveChapter: moveChapterAction,
    moveScene: moveSceneAction,
    requestDelete: requestDeleteAction,
    restoreFromProjectTrash: restoreFromProjectTrashAction,
    deleteFromProjectTrash: deleteFromProjectTrashAction,
    updateSceneMetadata: updateSceneMetadataAction,
  } = useBinderStore();

  const getManuscript = useCallback(
    () => getManuscriptAction(currentDoc),
    [getManuscriptAction, currentDoc]
  );

  const getSelectedSceneObj = useCallback(
    () => getSelectedSceneObjAction(currentDoc),
    [getSelectedSceneObjAction, currentDoc]
  );

  const addChapter = useCallback(
    () => addChapterAction(currentDoc, setCurrentDoc),
    [addChapterAction, currentDoc, setCurrentDoc]
  );

  const addScene = useCallback(
    (chapterIdx) => addSceneAction(currentDoc, chapterIdx, setCurrentDoc),
    [addSceneAction, currentDoc, setCurrentDoc]
  );

  const renameChapter = useCallback(
    (chapterIdx, newTitle) =>
      renameChapterAction(currentDoc, chapterIdx, newTitle, setCurrentDoc),
    [renameChapterAction, currentDoc, setCurrentDoc]
  );

  const renameScene = useCallback(
    (chapterIdx, sceneIdx, newTitle) =>
      renameSceneAction(currentDoc, chapterIdx, sceneIdx, newTitle, setCurrentDoc),
    [renameSceneAction, currentDoc, setCurrentDoc]
  );

  const moveChapter = useCallback(
    (fromIdx, toIdx) => moveChapterAction(currentDoc, fromIdx, toIdx, setCurrentDoc),
    [moveChapterAction, currentDoc, setCurrentDoc]
  );

  const moveScene = useCallback(
    (fromChapterIdx, fromSceneIdx, toChapterIdx, toSceneIdx) =>
      moveSceneAction(currentDoc, fromChapterIdx, fromSceneIdx, toChapterIdx, toSceneIdx, setCurrentDoc),
    [moveSceneAction, currentDoc, setCurrentDoc]
  );

  const deleteChapter = useCallback(
    (chapterIdx) => requestDeleteAction("chapter", chapterIdx, null, currentDoc, setCurrentDoc),
    [requestDeleteAction, currentDoc, setCurrentDoc]
  );

  const deleteScene = useCallback(
    (chapterIdx, sceneIdx) => requestDeleteAction("scene", chapterIdx, sceneIdx, currentDoc, setCurrentDoc),
    [requestDeleteAction, currentDoc, setCurrentDoc]
  );

  const restoreFromProjectTrash = useCallback(
    (trashItem) => restoreFromProjectTrashAction(currentDoc, trashItem, setCurrentDoc),
    [restoreFromProjectTrashAction, currentDoc, setCurrentDoc]
  );

  const deleteFromProjectTrash = useCallback(
    (trashItem) => deleteFromProjectTrashAction(currentDoc, trashItem, setCurrentDoc),
    [deleteFromProjectTrashAction, currentDoc, setCurrentDoc]
  );

  const updateSceneMetadata = useCallback(
    (chapterIdx, sceneIdx, updates) =>
      updateSceneMetadataAction(currentDoc, chapterIdx, sceneIdx, updates, setCurrentDoc),
    [updateSceneMetadataAction, currentDoc, setCurrentDoc]
  );

  const removeFromProject = useCallback(
    (charId) => removeFromProjectAction(currentDoc, charId, setCurrentDoc),
    [removeFromProjectAction, currentDoc, setCurrentDoc]
  );

  const removePlaceFromProject = useCallback(
    (placeId) => removePlaceFromProjectAction(currentDoc, placeId, setCurrentDoc),
    [removePlaceFromProjectAction, currentDoc, setCurrentDoc]
  );

  const exportPlaceToGlobal = useCallback(
    (place) => exportPlaceToGlobalAction(currentDoc, place, setCurrentDoc),
    [exportPlaceToGlobalAction, currentDoc, setCurrentDoc]
  );

  const hasGlobalBackupMemo = useCallback(
    (char) => hasGlobalBackup(char),
    [hasGlobalBackup, dbCharacters]
  );

  const hasGlobalPlaceBackupMemo = useCallback(
    (place) => hasGlobalPlaceBackup(place),
    [hasGlobalPlaceBackup, dbPlaces]
  );

  const canExportPlaceMemo = useCallback(
    (place) => canExportPlace(place),
    [canExportPlace, dbPlaces]
  );
  const handleAddResearch = useCallback(() => {
    if (!currentDoc || !setResearchBrowserModal) return;

    setResearchBrowserModal({
      isOpen: true,
      mode: 'project',
      insertCallback: async (payload, imageName, item) => {
        if (!currentDoc) return;

        const normalizeItem = (raw, fallbackName) => {
          const name = raw?.name || raw?.title || fallbackName || 'Research Image';
          const url = raw?.url || raw?.path || (typeof raw === 'string' ? raw : null);
          return {
            id: `res_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            name,
            url: url && url.startsWith('http') ? url : null,
            path: url && !url.startsWith('http') ? url : raw?.path || null,
            createdAt: new Date().toISOString(),
          };
        };

        let newItems = [];
        if (payload && payload.type === 'folder' && Array.isArray(payload.items)) {
          newItems = payload.items.map((entry) => normalizeItem(entry));
        } else if (payload) {
          newItems = [normalizeItem({ ...item, url: payload }, imageName)];
        }

        if (newItems.length === 0) return;

        const updatedDoc = {
          ...currentDoc,
          research: [...(currentDoc.research || []), ...newItems],
          updatedAt: new Date().toISOString(),
        };

        setCurrentDoc(updatedDoc);
        await ipcRenderer.invoke('vault:save', {
          category: 'documents',
          id: currentDoc.id,
          data: updatedDoc,
        });
      },
    });
  }, [currentDoc, setCurrentDoc, setResearchBrowserModal, ipcRenderer]);
  // Local refs for resizing
  const rightSidebarResizeRef = useRef(null);
  const notesResizeRef = useRef(null);
  const [isResizingRightSidebar, setIsResizingRightSidebar] = useState(false);
  const [isResizingNotes, setIsResizingNotes] = useState(false);
  
  // View mode for outline/corkboard
  const [viewExpandedChapters, setViewExpandedChapters] = useState({});
  const [expandedOutlineChapters, setExpandedOutlineChapters] = useState({});
  const [researchPreviewItem, setResearchPreviewItem] = useState(null);

  // Handle resize for right sidebar
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (isResizingRightSidebar && rightSidebarResizeRef.current) {
        const delta = rightSidebarResizeRef.current.startX - e.clientX;
        const newWidth = Math.min(600, Math.max(200, rightSidebarResizeRef.current.startWidth + delta));
        setRightSidebarWidth(newWidth);
      }
      if (isResizingNotes && notesResizeRef.current) {
        const delta = notesResizeRef.current.startY - e.clientY;
        const newHeight = Math.min(400, Math.max(80, notesResizeRef.current.startHeight + delta));
        setNotesPanelHeight(newHeight);
      }
    };
    
    const handleMouseUp = () => {
      setIsResizingRightSidebar(false);
      setIsResizingNotes(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    if (isResizingRightSidebar || isResizingNotes) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }
    
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizingRightSidebar, isResizingNotes, setRightSidebarWidth, setNotesPanelHeight]);

  // Show "Select Project" if no currentDoc
  if (!currentDoc) {
    return (
      <div className="flex w-full h-[calc(100vh-2rem)] items-center justify-center bg-[#111]">
        <div className="text-center animate-in fade-in zoom-in duration-300">
          <div className="relative mx-auto mb-6 w-20 h-20 flex items-center justify-center rounded-full bg-gradient-to-tr from-indigo-900/20 to-purple-900/20 border border-white/5">
            <Book size={40} className="text-gray-700"/>
            <div className="absolute inset-0 border border-white/5 rounded-full animate-ping opacity-20"></div>
          </div>
          <h2 className="text-2xl font-black text-gray-700 uppercase tracking-widest mb-3">Select a Project</h2>
          <p className="text-gray-500 mb-8 max-w-sm mx-auto text-xs leading-relaxed">
            Choose a document from the Home tab to start writing.<br/>
            Each document is a separate project with its own manuscript, characters, places, and notes.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full h-full overflow-hidden">
        {/* ===== LEFT: BINDER SIDEBAR ===== */}
      {isBinderOpen && (
        <BinderSidebar
          currentDoc={currentDoc}
          setBinderOpen={setBinderOpen}
          getManuscript={getManuscript}
          selectedScene={selectedScene}
          selectedChapter={selectedChapter}
          expandedChapters={expandedChapters}
          setExpandedChapters={setExpandedChapters}
          selectScene={selectScene}
          selectChapter={selectChapter}
          addChapter={addChapter}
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
          // Characters
          setEditingProjectChar={setEditingProjectChar}
          setShowImportCharModal={setShowImportCharModal}
          hasGlobalBackup={hasGlobalBackupMemo}
          removeFromProject={removeFromProject}
          setDeleteCharConfirm={setDeleteCharConfirm}
          // Places
          setModals={setModals}
          setShowImportPlaceModal={setShowImportPlaceModal}
          quickViewPlace={quickViewPlace}
          setQuickViewPlace={setQuickViewPlace}
          hasGlobalPlaceBackup={hasGlobalPlaceBackupMemo}
          canExportPlace={canExportPlaceMemo}
          exportPlaceToGlobal={exportPlaceToGlobal}
          removePlaceFromProject={removePlaceFromProject}
          setDeleteProjectPlaceConfirm={setDeleteProjectPlaceConfirm}
          // Research
          deleteResearchFile={deleteResearchFile}
          insertResearchImage={insertResearchImage}
          handleAddResearch={handleAddResearch}
          onPreviewResearch={setResearchPreviewItem}
          // Trash
          restoreFromProjectTrash={restoreFromProjectTrash}
          deleteFromProjectTrash={deleteFromProjectTrash}
          // Misc
          ipcRenderer={ipcRenderer}
        />
      )}

      {/* ===== CENTER: EDITOR AREA ===== */}
      <div className="flex-1 flex flex-col overflow-hidden bg-[#111]">
        {/* View Toolbar */}
        <div className="h-9 flex items-center justify-between px-3 border-b border-[#1a1a1a] bg-[#0a0a0a]">
          {/* Left: Toggle Binder */}
          <div className="flex items-center gap-2">
            {!isBinderOpen && (
              <button 
                onClick={() => setBinderOpen(true)}
                className="p-1.5 text-gray-600 hover:text-white rounded hover:bg-white/10 transition-colors"
                title="Show Binder"
              >
                <PanelLeft size={14}/>
              </button>
            )}
            <span className="text-[9px] text-gray-600 font-mono uppercase">
              {selectedScene 
                ? `${getManuscript()[selectedScene.chapterIdx]?.title} → ${getSelectedSceneObj()?.title}`
                : selectedChapter !== null 
                  ? getManuscript()[selectedChapter]?.title
                  : currentDoc.title
              }
            </span>
          </div>
          
          {/* Center: View Mode Tabs */}
          <div className="flex items-center gap-1 bg-[#0d0d0d] rounded-lg p-0.5 border border-white/5">
            <button 
              onClick={() => setViewMode('document')}
              className={`p-2 rounded transition-all ${viewMode === 'document' ? 'bg-indigo-600 text-white' : 'text-gray-500 hover:text-white'}`}
              title="Document"
            >
              <FileText size={14}/>
            </button>
            <button 
              onClick={() => setViewMode('outline')}
              className={`p-2 rounded transition-all ${viewMode === 'outline' ? 'bg-indigo-600 text-white' : 'text-gray-500 hover:text-white'}`}
              title="Outline"
            >
              <List size={14}/>
            </button>
            <button 
              onClick={() => setViewMode('corkboard')}
              className={`p-2 rounded transition-all ${viewMode === 'corkboard' ? 'bg-indigo-600 text-white' : 'text-gray-500 hover:text-white'}`}
              title="Corkboard"
            >
              <LayoutGrid size={14}/>
            </button>
            <button 
              onClick={() => setViewMode('timeline')}
              className={`p-2 rounded transition-all ${viewMode === 'timeline' ? 'bg-indigo-600 text-white' : 'text-gray-500 hover:text-white'}`}
              title="Timeline"
            >
              <GitCommit size={14}/>
            </button>
          </div>
          
          {/* Right: Toggle Inspector */}
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setRightSidebarOpen(!isRightSidebarOpen)}
              className={`p-1.5 rounded hover:bg-white/10 transition-colors ${isRightSidebarOpen ? 'text-indigo-400' : 'text-gray-600 hover:text-white'}`}
              title="Toggle Inspector"
            >
              <PanelRight size={14}/>
            </button>
          </div>
        </div>

        {/* Document View - Editor */}
        {viewMode === 'document' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Editor Toolbar */}
            <EditorToolbar 
              editor={editorRef?.current}
              onFormatClick={applyFormat}
              isTypewriterMode={isTypewriterMode}
              onTypewriterToggle={() => setTypewriterMode(!isTypewriterMode)}
              zoomLevel={zoomLevel}
              onZoomChange={setZoomLevel}
              showWordCounter={showWordCounter}
              onWordCounterToggle={() => setShowWordCounter(!showWordCounter)}
              focusMode={focusMode}
              onFocusModeToggle={() => setFocusMode(!focusMode)}
              onExport={handleExport}
            />
            
            {/* TipTap Editor */}
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              <TiptapEditor
                content={content}
                onChange={setContent}
                setEditorRef={setEditorRef}
                isIncognito={isIncognito}
              />
            </div>
            
            {/* Word Counter Footer */}
            {showWordCounter && (
              <div className="h-6 flex items-center justify-center border-t border-[#1a1a1a] bg-[#0a0a0a]">
                <span className="text-[9px] text-gray-600 font-mono">
                  {content.split(/\s+/).filter(Boolean).length} words
                </span>
              </div>
            )}
          </div>
        )}

        {/* Outline View */}
        {viewMode === 'outline' && (
          <OutlineView
            manuscript={getManuscript()}
            selectedScene={selectedScene}
            selectedChapter={selectedChapter}
            selectScene={selectScene}
            selectChapter={selectChapter}
            expandedOutlineChapters={expandedOutlineChapters}
            setExpandedOutlineChapters={setExpandedOutlineChapters}
          />
        )}

        {/* Corkboard View */}
        {viewMode === 'corkboard' && (
          <CorkboardView
            manuscript={getManuscript()}
            viewExpandedChapters={viewExpandedChapters}
            setViewExpandedChapters={setViewExpandedChapters}
            selectedScene={selectedScene}
            selectedChapter={selectedChapter}
            selectScene={selectScene}
            selectChapter={selectChapter}
          />
        )}

        {/* Timeline View */}
        {viewMode === 'timeline' && (
          <TimelineView
            manuscript={getManuscript()}
            timelineLayout={currentDoc?.timelineLayout}
            onLayoutChange={async (newLayout) => {
              if (currentDoc) {
                const updated = { 
                  ...currentDoc, 
                  timelineLayout: newLayout,
                  updatedAt: new Date().toISOString() 
                };
                setCurrentDoc(updated);
                
                // Debounce save
                if (window._timelineSaveTimer) {
                  clearTimeout(window._timelineSaveTimer);
                }
                window._timelineSaveTimer = setTimeout(() => {
                  ipcRenderer.invoke('vault:save', { 
                    category: 'documents', 
                    id: currentDoc.id, 
                    data: updated 
                  });
                }, 300);
              }
            }}
            onSceneClick={(chapterIdx, sceneIdx) => selectScene(chapterIdx, sceneIdx)}
            onSceneDoubleClick={(chapterIdx, sceneIdx) => {
              selectScene(chapterIdx, sceneIdx);
              setViewMode('document');
            }}
            selectedScene={selectedScene}
          />
        )}
      </div>

      {/* ===== RIGHT: INSPECTOR SIDEBAR ===== */}
      {isRightSidebarOpen && (
        <RightInspector
          rightSidebarWidth={rightSidebarWidth}
          rightSidebarResizeRef={rightSidebarResizeRef}
          isResizingRightSidebar={isResizingRightSidebar}
          setIsResizingRightSidebar={setIsResizingRightSidebar}
          toolkitTab={toolkitTab}
          setToolkitTab={setToolkitTab}
          selectedScene={selectedScene}
          getSelectedSceneObj={getSelectedSceneObj}
          getManuscript={getManuscript}
          updateSceneMetadata={updateSceneMetadata}
          content={content}
          // Vocabulary
          isRawMode={isRawMode}
          toggleRawMode={toggleRawMode}
          wordCat={wordCat}
          setWordCat={setWordCat}
          insertText={insertText}
          vocabManagerOpen={vocabManagerOpen}
          setVocabManagerOpen={setVocabManagerOpen}
          // Poses
          atlasCat={atlasCat}
          setAtlasCat={setAtlasCat}
          dbAtlas={dbAtlas}
          // Aftermath
          selectedAftermath={selectedAftermath}
          setSelectedAftermath={setSelectedAftermath}
          // Notes
          notesPanelHeight={notesPanelHeight}
          notesResizeRef={notesResizeRef}
          isResizingNotes={isResizingNotes}
          setIsResizingNotes={setIsResizingNotes}
          docNotes={docNotes}
          setDocNotes={setDocNotes}
        />
      )}

      {researchPreviewItem && (
        <MediaPreviewModal item={researchPreviewItem} onClose={() => setResearchPreviewItem(null)} />
      )}
    </div>
  );
};

// ===== SUB-COMPONENTS =====

/**
 * BinderSidebar - Left sidebar with manuscript tree
 */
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
const CorkboardView = ({
  manuscript,
  viewExpandedChapters,
  setViewExpandedChapters,
  selectedScene,
  selectedChapter,
  selectScene,
  selectChapter,
}) => {
  const isChapterExpanded = (chapterIdx) => {
    return viewExpandedChapters[chapterIdx] !== false;
  };

  return (
    <div className="flex-1 overflow-auto p-6 custom-scrollbar bg-[#080808]">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 px-2">
        <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Corkboard View</h3>
        <div className="flex gap-4 text-[9px] text-gray-600">
          <span className="flex items-center gap-1"><FolderOpen size={10}/> {manuscript.length} Chapters</span>
          <span className="flex items-center gap-1"><FileText size={10}/> {manuscript.reduce((sum, ch) => sum + (ch.scenes?.length || 0), 0)} Scenes</span>
        </div>
      </div>
      
      {/* Chapter Groups */}
      <div className="space-y-6">
        {manuscript.map((chapter, chapterIdx) => {
          const isExpanded = isChapterExpanded(chapterIdx);
          const scenes = chapter.scenes || [];
          const chapterWordCount = scenes.reduce((sum, s) => sum + (s.content?.split(/\s+/).filter(Boolean).length || 0), 0);
          
          return (
            <div key={chapter.id || chapterIdx} className="bg-[#0a0a0a] rounded-xl border border-white/5 overflow-hidden">
              {/* Chapter Header */}
              <div 
                onClick={() => selectChapter(chapterIdx)}
                className={`px-4 py-3 flex items-center justify-between cursor-pointer transition-all ${
                  selectedChapter === chapterIdx 
                    ? 'bg-amber-950/40 border-b border-amber-900/30' 
                    : 'hover:bg-white/5 border-b border-white/5'
                }`}
              >
                <div className="flex items-center gap-3">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setViewExpandedChapters(prev => ({...prev, [chapterIdx]: !isExpanded}));
                    }}
                    className="text-amber-500 hover:text-amber-400 p-1 -ml-1"
                  >
                    {isExpanded ? <ChevronDown size={16}/> : <ChevronRight size={16}/>}
                  </button>
                  <FolderOpen size={16} className="text-amber-500"/>
                  <span className="font-bold text-amber-400">{chapter.title}</span>
                  <span className="text-[10px] text-gray-600 bg-amber-950/30 px-2 py-0.5 rounded-full">
                    {scenes.length} {scenes.length === 1 ? 'scene' : 'scenes'}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {chapter.label && chapter.label !== 'none' && (
                    <div className={`w-3 h-3 rounded-full ${
                      chapter.label === 'red' ? 'bg-red-500' :
                      chapter.label === 'yellow' ? 'bg-yellow-500' :
                      chapter.label === 'green' ? 'bg-green-500' :
                      chapter.label === 'blue' ? 'bg-blue-500' :
                      'bg-purple-500'
                    }`}/>
                  )}
                  <span className="text-[10px] text-gray-500 font-mono">{chapterWordCount.toLocaleString()} words</span>
                </div>
              </div>
              
              {/* Scene Cards Grid */}
              {isExpanded && scenes.length > 0 && (
                <div className="p-4 grid grid-cols-3 gap-3">
                  {scenes.map((scene, sceneIdx) => {
                    const wordCount = scene.content?.split(/\s+/).filter(Boolean).length || 0;
                    const targetWords = scene.targetWords || 1000;
                    const progress = Math.min(100, Math.round((wordCount / targetWords) * 100));
                    const isSelected = selectedScene?.chapterIdx === chapterIdx && selectedScene?.sceneIdx === sceneIdx;
                    
                    return (
                      <div 
                        key={scene.id || sceneIdx}
                        onClick={() => selectScene(chapterIdx, sceneIdx)}
                        className={`p-4 rounded-lg cursor-pointer transition-all border relative overflow-hidden ${
                          isSelected 
                            ? 'bg-indigo-950/30 border-indigo-500/50 ring-2 ring-indigo-500' 
                            : 'bg-[#0d0d0d] border-white/10 hover:border-indigo-500/30'
                        }`}
                      >
                        {/* Label Color Bar */}
                        {scene.label && scene.label !== 'none' && (
                          <div className={`absolute top-0 left-0 right-0 h-1 ${
                            scene.label === 'red' ? 'bg-red-500' :
                            scene.label === 'yellow' ? 'bg-yellow-500' :
                            scene.label === 'green' ? 'bg-green-500' :
                            scene.label === 'blue' ? 'bg-blue-500' :
                            'bg-purple-500'
                          }`}/>
                        )}
                        
                        {/* Title & Icon */}
                        <div className="flex items-center gap-2 mb-2">
                          <FileText size={14} className="text-gray-500 flex-shrink-0"/>
                          <span className="text-sm font-bold text-white truncate">{scene.title}</span>
                        </div>
                        
                        {/* Synopsis */}
                        <p className="text-[10px] text-gray-500 line-clamp-3 mb-3 min-h-[36px]">
                          {scene.synopsis || 'No synopsis...'}
                        </p>
                        
                        {/* Progress Bar */}
                        <div className="flex items-center gap-2 mb-2">
                          <div className="flex-1 h-1.5 bg-[#1a1a1a] rounded-full overflow-hidden">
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
                        
                        {/* Footer: Status & Word Count */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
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
                          <span className="text-[9px] text-gray-600 font-mono">
                            {wordCount.toLocaleString()}/{targetWords.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              
              {/* Empty State */}
              {isExpanded && scenes.length === 0 && (
                <div className="p-8 text-center text-gray-600 text-sm">
                  No scenes in this chapter
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * RightInspector - Right sidebar with scene info, vocabulary, etc.
 */
const RightInspector = ({
  rightSidebarWidth,
  rightSidebarResizeRef,
  isResizingRightSidebar,
  setIsResizingRightSidebar,
  toolkitTab,
  setToolkitTab,
  selectedScene,
  getSelectedSceneObj,
  getManuscript,
  updateSceneMetadata,
  content,
  // Vocabulary
  isRawMode,
  toggleRawMode,
  wordCat,
  setWordCat,
  insertText,
  vocabManagerOpen,
  setVocabManagerOpen,
  // Poses
  atlasCat,
  setAtlasCat,
  dbAtlas,
  // Aftermath
  selectedAftermath,
  setSelectedAftermath,
  // Notes
  notesPanelHeight,
  notesResizeRef,
  isResizingNotes,
  setIsResizingNotes,
  docNotes,
  setDocNotes,
}) => {
  return (
    <div 
      className="bg-[#0a0a0a] border-l border-[#1a1a1a] flex flex-col h-full animate-in slide-in-from-right duration-300 relative"
      style={{ width: rightSidebarWidth }}
    >
      {/* Resize Handle (Left Edge) */}
      <div 
        className={`absolute left-0 top-0 bottom-0 w-1 cursor-col-resize z-50 transition-colors ${
          isResizingRightSidebar ? 'bg-indigo-500' : 'hover:bg-indigo-500/50'
        }`}
        onMouseDown={(e) => {
          e.preventDefault();
          rightSidebarResizeRef.current = { startX: e.clientX, startWidth: rightSidebarWidth };
          setIsResizingRightSidebar(true);
          document.body.style.cursor = 'col-resize';
          document.body.style.userSelect = 'none';
        }}
      />
      
      {/* Tab Icons Row */}
      <div className="h-9 flex items-center justify-center gap-1 px-2 border-b border-[#1a1a1a] bg-[#080808]">
        <button 
          onClick={() => setToolkitTab('scene')}
          className={`p-1.5 rounded transition-all ${toolkitTab === 'scene' ? 'bg-[#1a1a1a] text-white' : 'text-gray-600 hover:text-white'}`}
          title="Scene Info"
        >
          <Layers size={14}/>
        </button>
        <button 
          onClick={() => setToolkitTab('vocab')}
          className={`p-1.5 rounded transition-all ${toolkitTab === 'vocab' ? 'bg-[#1a1a1a] text-white' : 'text-gray-600 hover:text-white'}`}
          title="Vocabulary"
        >
          <BookIcon size={14}/>
        </button>
        <button 
          onClick={() => setToolkitTab('pose')}
          className={`p-1.5 rounded transition-all ${toolkitTab === 'pose' ? 'bg-[#1a1a1a] text-white' : 'text-gray-600 hover:text-white'}`}
          title="Poses"
        >
          <Wind size={14}/>
        </button>
        <button 
          onClick={() => setToolkitTab('aftermath')}
          className={`p-1.5 rounded transition-all ${toolkitTab === 'aftermath' ? 'bg-[#1a1a1a] text-white' : 'text-gray-600 hover:text-white'}`}
          title="Aftermath"
        >
          <Activity size={14}/>
        </button>
      </div>
      
      {/* Upper Section: Tools Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-3">
        {/* Scene Tab */}
        {toolkitTab === 'scene' && (
          <SceneInfoTab
            selectedScene={selectedScene}
            getSelectedSceneObj={getSelectedSceneObj}
            getManuscript={getManuscript}
            updateSceneMetadata={updateSceneMetadata}
            content={content}
          />
        )}
        
        {/* Vocabulary Tab */}
        {toolkitTab === 'vocab' && (
          <VocabularyTab
            isRawMode={isRawMode}
            toggleRawMode={toggleRawMode}
            wordCat={wordCat}
            setWordCat={setWordCat}
            insertText={insertText}
            setVocabManagerOpen={setVocabManagerOpen}
          />
        )}
        
        {/* Poses Tab */}
        {toolkitTab === 'pose' && (
          <PosesTab
            atlasCat={atlasCat}
            setAtlasCat={setAtlasCat}
            dbAtlas={dbAtlas}
            insertText={insertText}
          />
        )}
        
        {/* Aftermath Tab */}
        {toolkitTab === 'aftermath' && (
          <AftermathTab
            insertText={insertText}
            selectedAftermath={selectedAftermath}
            setSelectedAftermath={setSelectedAftermath}
          />
        )}
      </div>
      
      {/* Lower Section: Notes Panel */}
      <div className="border-t border-[#1a1a1a] flex flex-col" style={{ flexShrink: 0 }}>
        {/* Resize Handle / Header */}
        <div 
          className={`px-3 py-2 flex items-center justify-between bg-[#080808] cursor-ns-resize select-none transition-colors ${
            isResizingNotes ? 'bg-indigo-950/30' : 'hover:bg-[#0c0c0c]'
          }`}
          onMouseDown={(e) => {
            e.preventDefault();
            notesResizeRef.current = { startY: e.clientY, startHeight: notesPanelHeight };
            setIsResizingNotes(true);
            document.body.style.cursor = 'ns-resize';
            document.body.style.userSelect = 'none';
          }}
        >
          <div className="flex items-center gap-2">
            <div className="flex flex-col gap-0.5 opacity-40">
              <div className="w-4 h-0.5 bg-gray-500 rounded-full"></div>
              <div className="w-4 h-0.5 bg-gray-500 rounded-full"></div>
            </div>
            <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest">Notes</span>
          </div>
          <StickyNote size={12} className="text-gray-600"/>
        </div>
        <div className="bg-amber-950/10 overflow-hidden" style={{ height: notesPanelHeight }}>
          <textarea
            value={docNotes}
            onChange={(e) => setDocNotes(e.target.value)}
            placeholder="Add notes for this document..."
            className="w-full h-full bg-transparent text-[10px] text-gray-300 p-3 outline-none resize-none placeholder:text-gray-700"
          />
        </div>
      </div>
    </div>
  );
};

/**
 * SceneInfoTab - Scene metadata editing
 */
const SceneInfoTab = ({
  selectedScene,
  getSelectedSceneObj,
  getManuscript,
  updateSceneMetadata,
  content,
}) => {
  if (!selectedScene) {
    return (
      <div className="text-center py-8 text-gray-600">
        <Layers size={32} className="mx-auto mb-3 opacity-30"/>
        <p className="text-[10px]">Select a scene from the Binder</p>
      </div>
    );
  }

  const scene = getSelectedSceneObj();
  const chapter = getManuscript()[selectedScene.chapterIdx];

  return (
    <div className="space-y-4">
      {/* Scene Title */}
      <div className="text-center py-2 border-b border-white/5 mb-3">
        <p className="text-[10px] text-amber-500/70">{chapter?.title}</p>
        <p className="text-sm font-bold text-white">{scene?.title}</p>
      </div>
      
      {/* Synopsis */}
      <div>
        <h4 className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-2">Synopsis</h4>
        <textarea
          value={scene?.synopsis || ''}
          onChange={(e) => {
            updateSceneMetadata(selectedScene.chapterIdx, selectedScene.sceneIdx, { synopsis: e.target.value });
          }}
          placeholder="Write a brief summary of this scene..."
          className="w-full h-24 bg-[#111] border border-white/5 rounded-lg p-2 text-[11px] text-gray-300 outline-none resize-none placeholder:text-gray-700 focus:border-indigo-500/50 transition-colors"
        />
      </div>
      
      {/* Scene Info */}
      <div>
        <h4 className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-2">Scene Info</h4>
        <div className="space-y-2 text-[10px]">
          {/* Status */}
          <div className="flex justify-between">
            <span className="text-gray-600">Status</span>
            <select 
              value={scene?.status || 'todo'}
              onChange={(e) => {
                updateSceneMetadata(selectedScene.chapterIdx, selectedScene.sceneIdx, { status: e.target.value });
              }}
              className="bg-[#111] text-[9px] text-indigo-400 border border-white/10 rounded px-1 py-0.5 outline-none font-bold"
            >
              <option value="todo">TODO</option>
              <option value="in_progress">IN PROGRESS</option>
              <option value="first_draft">FIRST DRAFT</option>
              <option value="revised_draft">REVISED DRAFT</option>
              <option value="final_draft">FINAL DRAFT</option>
              <option value="done">DONE</option>
            </select>
          </div>
          
          {/* Label */}
          <div className="flex justify-between">
            <span className="text-gray-600">Label</span>
            <div className="flex gap-1">
              {[null, 'red', 'yellow', 'green', 'blue', 'purple'].map(color => (
                <button
                  key={color || 'none'}
                  onClick={() => {
                    updateSceneMetadata(selectedScene.chapterIdx, selectedScene.sceneIdx, { label: color });
                  }}
                  className={`w-4 h-4 rounded-full transition-all ${
                    color === null ? 'bg-gray-600' :
                    color === 'red' ? 'bg-red-500' :
                    color === 'yellow' ? 'bg-yellow-500' :
                    color === 'green' ? 'bg-green-500' :
                    color === 'blue' ? 'bg-blue-500' :
                    'bg-purple-500'
                  } ${scene?.label === color ? 'ring-2 ring-white ring-offset-1 ring-offset-[#0a0a0a]' : 'hover:scale-110'}`}
                />
              ))}
            </div>
          </div>
          
          {/* Word Count */}
          <div className="flex justify-between">
            <span className="text-gray-600">Word Count</span>
            <span className="text-white font-mono">{content.split(/\s+/).filter(Boolean).length}</span>
          </div>
          
          {/* Target */}
          <div className="flex justify-between">
            <span className="text-gray-600">Target</span>
            <input
              type="number"
              value={scene?.targetWords || 1000}
              onChange={(e) => {
                updateSceneMetadata(selectedScene.chapterIdx, selectedScene.sceneIdx, { targetWords: parseInt(e.target.value) || 1000 });
              }}
              className="w-16 bg-[#111] text-[9px] text-white border border-white/10 rounded px-1 py-0.5 outline-none text-right font-mono"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * VocabularyTab - Word palette for writing
 */
const VocabularyTab = ({
  isRawMode,
  toggleRawMode,
  wordCat,
  setWordCat,
  insertText,
  setVocabManagerOpen,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-[9px] font-black text-indigo-500 uppercase tracking-widest">Vocabulary</h4>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setVocabManagerOpen(true)}
            className="p-1 hover:bg-white/10 rounded transition-colors"
            title="Open Vocabulary Manager"
          >
            <Maximize2 size={12} className="text-gray-500 hover:text-indigo-400" />
          </button>
          <div 
            onClick={toggleRawMode} 
            className={`flex items-center gap-1 px-2 py-0.5 rounded-full cursor-pointer border text-[7px] font-black tracking-widest transition-all ${
              isRawMode ? 'bg-red-950/30 border-red-600 text-red-500' : 'bg-purple-950/30 border-purple-600 text-purple-400'
            }`}
          >
            <Flame size={8} /> {isRawMode ? 'IRON' : 'GOLD'}
          </div>
          <select 
            value={wordCat} 
            onChange={(e) => setWordCat(e.target.value)}
            className="bg-[#111] text-xs font-bold text-gray-400 border border-white/10 rounded-md px-2 py-1 outline-none hover:border-indigo-500/50 transition-colors cursor-pointer"
          >
            {Object.entries(CATEGORY_DEFINITIONS).map(([key, cat]) => (
              <option key={cat.id} value={cat.id}>{cat.icon} {cat.label.toUpperCase()}</option>
            ))}
          </select>
        </div>
      </div>
      
      <div className="flex flex-wrap gap-1.5">
        {(() => {
          const catData = VOCABULARY_DATABASE[wordCat];
          if (!catData) return <span className="text-[8px] text-gray-600">No data for this category</span>;
          
          const toneKey = isRawMode ? 'iron' : 'gold';
          let allWords = [];
          
          for (const [subType, items] of Object.entries(catData)) {
            if (!Array.isArray(items)) continue;
            
            const filtered = items.filter(item => {
              if (item.tone) {
                return item.tone === toneKey || item.tone === 'neutral';
              }
              if (subType === 'gold' || subType === 'iron') {
                return subType === toneKey;
              }
              return true;
            });
            
            allWords.push(...filtered);
          }
          
          const uniqueWords = allWords.filter((item, idx, arr) => 
            arr.findIndex(i => i.word === item.word) === idx
          );
          
          if (uniqueWords.length === 0) {
            return <span className="text-[8px] text-gray-600">No words for {toneKey.toUpperCase()} mode</span>;
          }
          
          return uniqueWords.slice(0, 24).map((item, idx) => {
            const word = typeof item === 'string' ? item : item.word;
            const intensity = typeof item === 'object' ? item.intensity : 1;
            const itemTone = item.tone || 'neutral';
            return (
              <button 
                key={word + idx}
                onClick={() => insertText(word)}
                className={`px-3 py-1.5 bg-[#151515] hover:bg-indigo-900/20 rounded-md text-xs border transition-all font-medium ${
                  intensity >= 4 
                    ? 'text-red-400 border-red-900/30 hover:border-red-500/50' 
                    : itemTone === 'iron' 
                      ? 'text-orange-400 border-white/5 hover:border-orange-500/50'
                      : 'text-gray-400 hover:text-white border-white/5 hover:border-indigo-500/50'
                }`}
                title={`Intensity: ${intensity} | Tone: ${itemTone}`}
              >
                {word}
              </button>
            );
          });
        })()}
      </div>
    </div>
  );
};

/**
 * PosesTab - Physical poses palette
 */
const PosesTab = ({
  atlasCat,
  setAtlasCat,
  dbAtlas,
  insertText,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-[9px] font-black text-purple-500 uppercase tracking-widest">Poses</h4>
        <select 
          value={atlasCat} 
          onChange={(e) => setAtlasCat(e.target.value)}
          className="bg-[#111] text-[8px] text-gray-400 border border-white/10 rounded px-1 py-0.5 outline-none"
        >
          <option value="standing">STANDING</option>
          <option value="sitting">SITTING</option>
          <option value="laying_down">LAYING</option>
        </select>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {(dbAtlas[atlasCat] || []).map(pose => (
          <button 
            key={pose.id || pose.name}
            onClick={() => insertText(`[ท่า ${pose.name}]`)}
            className="aspect-square flex flex-col items-center justify-center bg-[#151515] hover:bg-purple-900/20 border border-white/5 hover:border-purple-500/50 rounded-lg group transition-all"
            title={pose.name}
          >
            <span className="text-lg group-hover:scale-110 transition-transform">{pose.icon}</span>
          </button>
        ))}
        {(dbAtlas[atlasCat] || []).length === 0 && (
          <span className="text-[8px] text-gray-600 col-span-4 text-center py-2">No poses found</span>
        )}
      </div>
    </div>
  );
};

/**
 * AftermathTab - Aftermath tags palette
 */
const AftermathTab = ({
  insertText,
  selectedAftermath,
  setSelectedAftermath,
}) => {
  return (
    <div className="space-y-2">
      <h4 className="text-[9px] font-black text-red-500 uppercase tracking-widest mb-2">Aftermath</h4>
      {AFTERMATH_TAGS.map(tag => (
        <button 
          key={tag.label}
          onClick={() => {
            insertText(tag.value);
            setSelectedAftermath([...selectedAftermath, tag.label]);
          }}
          className="w-full text-left p-2 bg-[#111] hover:bg-red-900/10 border border-white/5 hover:border-red-900/30 rounded-lg group transition-all"
        >
          <span className="text-[9px] font-black text-gray-300 block group-hover:text-red-400">{tag.label}</span>
          <span className="text-[8px] text-gray-600 line-clamp-1 group-hover:text-gray-400">{tag.value}</span>
        </button>
      ))}
    </div>
  );
};

export default WriterPage;
