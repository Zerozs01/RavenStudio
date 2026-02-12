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

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { useDocumentStore, useCharacterStore, usePlaceStore, useBinderStore, useUIStore } from '../../stores';
import { useResizablePanel } from '../../hooks';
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
import BinderSidebar, { OutlineView } from '../writing/BinderSidebar';
import RightInspector from '../writing/RightInspector';

const WriterPage = ({
  // Document state
  currentDoc,
  setCurrentDoc,
  
  selectScene,
  selectChapter,
  
  // Right sidebar state
  isRightSidebarOpen,
  setRightSidebarOpen,
  toolkitTab,
  setToolkitTab,
  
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

  // === RESIZABLE PANELS (Self-contained state + localStorage) ===
  const [rightSidebarWidth, setRightSidebarWidth] = useState(() => {
    try {
      const saved = localStorage.getItem('raven-right-sidebar-width');
      return saved ? parseInt(saved, 10) : 450;
    } catch { return 450; }
  });
  const [notesPanelHeight, setNotesPanelHeight] = useState(() => {
    try {
      const saved = localStorage.getItem('raven-notes-panel-height');
      return saved ? parseInt(saved, 10) : 150;
    } catch { return 150; }
  });

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem('raven-right-sidebar-width', String(rightSidebarWidth));
  }, [rightSidebarWidth]);
  useEffect(() => {
    localStorage.setItem('raven-notes-panel-height', String(notesPanelHeight));
  }, [notesPanelHeight]);

  const rightSidebarResize = useResizablePanel({
    axis: 'x',
    min: 200,
    max: 600,
    size: rightSidebarWidth,
    onResize: setRightSidebarWidth,
    cursor: 'col-resize',
  });

  const notesResize = useResizablePanel({
    axis: 'y',
    min: 80,
    max: 400,
    size: notesPanelHeight,
    onResize: setNotesPanelHeight,
    cursor: 'ns-resize',
  });
  
  // View mode for outline/corkboard
  const [viewExpandedChapters, setViewExpandedChapters] = useState({});
  const [expandedOutlineChapters, setExpandedOutlineChapters] = useState({});
  const [researchPreviewItem, setResearchPreviewItem] = useState(null);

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
          onRightSidebarResizeStart={rightSidebarResize.onMouseDown}
          isResizingRightSidebar={rightSidebarResize.isResizing}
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
          onNotesResizeStart={notesResize.onMouseDown}
          isResizingNotes={notesResize.isResizing}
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
export default WriterPage;

