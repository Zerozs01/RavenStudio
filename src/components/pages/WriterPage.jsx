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

import React, { useState, useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useDocumentStore, useCharacterStore, usePlaceStore, useBinderStore, useUIStore } from '../../stores';
import { useWriterPanelLayout, useWriterBinderActions } from '../../hooks';

import MediaPreviewModal from '../MediaPreviewModal';
import BinderSidebar from '../writing/BinderSidebar';
import RightInspector from '../writing/RightInspector';
import WriterCenterPane from '../writing/WriterCenterPane';
import WriterEmptyState from '../writing/WriterEmptyState';

const WriterPage = ({
  inspectScene,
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
  
  // Editor functions
  insertText,
  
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
  
  // Incognito mode
  isIncognito,
  
  // Research Browser
  setResearchBrowserModal,
  deleteResearchFile,
  insertResearchImage,
  updateDocumentById,
  
  // Misc
  ipcRenderer,
  }) => {
  const { currentDoc, content, setContent, docNotes, setDocNotes } = useDocumentStore(
    useShallow((state) => ({
      currentDoc: state.currentDoc,
      content: state.content,
      setContent: state.setContent,
      docNotes: state.docNotes,
      setDocNotes: state.setDocNotes,
    }))
  );
  const {
    setEditingProjectChar,
    setShowImportCharModal,
    setDeleteCharConfirm,
    removeFromProject: removeFromProjectAction,
    hasGlobalBackup,
  } = useCharacterStore(
    useShallow((state) => ({
      setEditingProjectChar: state.setEditingProjectChar,
      setShowImportCharModal: state.setShowImportCharModal,
      setDeleteCharConfirm: state.setDeleteCharConfirm,
      removeFromProject: state.removeFromProject,
      hasGlobalBackup: state.hasGlobalBackup,
    }))
  );
  const {
    quickViewPlace,
    setQuickViewPlace,
    setShowImportPlaceModal,
    setDeleteProjectPlaceConfirm,
    removePlaceFromProject: removePlaceFromProjectAction,
    exportPlaceToGlobal: exportPlaceToGlobalAction,
    hasGlobalPlaceBackup,
    canExportPlace,
  } = usePlaceStore(
    useShallow((state) => ({
      quickViewPlace: state.quickViewPlace,
      setQuickViewPlace: state.setQuickViewPlace,
      setShowImportPlaceModal: state.setShowImportPlaceModal,
      setDeleteProjectPlaceConfirm: state.setDeleteProjectPlaceConfirm,
      removePlaceFromProject: state.removePlaceFromProject,
      exportPlaceToGlobal: state.exportPlaceToGlobal,
      hasGlobalPlaceBackup: state.hasGlobalPlaceBackup,
      canExportPlace: state.canExportPlace,
    }))
  );
  const { isBinderOpen, setBinderOpen, showBinderContextMenu } = useUIStore(
    useShallow((state) => ({
      isBinderOpen: state.isBinderOpen,
      setBinderOpen: state.setBinderOpen,
      showBinderContextMenu: state.showBinderContextMenu,
    }))
  );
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
    restoreFromProjectTrash: restoreFromProjectTrashAction,
    deleteFromProjectTrash: deleteFromProjectTrashAction,
    updateSceneMetadata: updateSceneMetadataAction,
  } = useBinderStore(
    useShallow((state) => ({
      selectedScene: state.selectedScene,
      selectedChapter: state.selectedChapter,
      expandedChapters: state.expandedChapters,
      setExpandedChapters: state.setExpandedChapters,
      isRenamingBinder: state.isRenamingBinder,
      setIsRenamingBinder: state.setIsRenamingBinder,
      renameValue: state.renameValue,
      setRenameValue: state.setRenameValue,
      getManuscript: state.getManuscript,
      getSelectedSceneObj: state.getSelectedSceneObj,
      addChapter: state.addChapter,
      addScene: state.addScene,
      renameChapter: state.renameChapter,
      renameScene: state.renameScene,
      moveChapter: state.moveChapter,
      moveScene: state.moveScene,
      restoreFromProjectTrash: state.restoreFromProjectTrash,
      deleteFromProjectTrash: state.deleteFromProjectTrash,
      updateSceneMetadata: state.updateSceneMetadata,
    }))
  );

  const {
    getManuscript,
    getSelectedSceneObj,
    addChapter,
    addScene,
    renameChapter,
    renameScene,
    moveChapter,
    moveScene,
    restoreFromProjectTrash,
    deleteFromProjectTrash,
    updateSceneMetadata,
    removeFromProject,
    removePlaceFromProject,
    exportPlaceToGlobal,
    hasGlobalBackupMemo,
    hasGlobalPlaceBackupMemo,
    canExportPlaceMemo,
    handleAddResearch,
  } = useWriterBinderActions({
    getManuscriptAction,
    getSelectedSceneObjAction,
    addChapterAction,
    addSceneAction,
    renameChapterAction,
    renameSceneAction,
    moveChapterAction,
    moveSceneAction,
    restoreFromProjectTrashAction,
    deleteFromProjectTrashAction,
    updateSceneMetadataAction,
    removeFromProjectAction,
    removePlaceFromProjectAction,
    exportPlaceToGlobalAction,
    hasGlobalBackup,
    hasGlobalPlaceBackup,
    canExportPlace,
    currentDoc,
    setResearchBrowserModal,
    updateDocumentById,
  });

  const {
    rightSidebarWidth,
    notesPanelHeight,
    rightSidebarResize,
    notesResize,
  } = useWriterPanelLayout();
  const [researchPreviewItem, setResearchPreviewItem] = useState(null);

  // Auto-collapse / auto-expand BinderSidebar on window resize
  const prevWidthRef = React.useRef(typeof window !== "undefined" ? window.innerWidth : 1200);
  const isInitialMount = React.useRef(true);

  useEffect(() => {
    // Initial mount check
    if (isInitialMount.current) {
      if (window.innerWidth < 900) {
        setBinderOpen(false);
      } else {
        setBinderOpen(true);
      }
      isInitialMount.current = false;
    }

    const handleResize = () => {
      const currentWidth = window.innerWidth;
      const prevWidth = prevWidthRef.current;
      
      // If crossing from >= 900 to < 900, auto-collapse
      if (prevWidth >= 900 && currentWidth < 900) {
        setBinderOpen(false);
      }
      // If crossing from < 900 to >= 900, auto-expand
      else if (prevWidth < 900 && currentWidth >= 900) {
        setBinderOpen(true);
      }
      
      prevWidthRef.current = currentWidth;
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [setBinderOpen]);

  const isZenMode = useUIStore((state) => state.isZenMode);
  const toggleZenMode = useUIStore((state) => state.toggleZenMode);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "z") {
        e.preventDefault();
        toggleZenMode();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleZenMode]);

  // Show "Select Project" if no currentDoc
  if (!currentDoc) {
    return <WriterEmptyState />;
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

      <WriterCenterPane
        isBinderOpen={isBinderOpen}
        setBinderOpen={setBinderOpen}
        selectedScene={selectedScene}
        selectedChapter={selectedChapter}
        getManuscript={getManuscript}
        getSelectedSceneObj={getSelectedSceneObj}
        currentDoc={currentDoc}
        viewMode={viewMode}
        setViewMode={setViewMode}
        setToolkitTab={setToolkitTab}
        isRightSidebarOpen={isRightSidebarOpen}
        setRightSidebarOpen={setRightSidebarOpen}
        editorRef={editorRef}
        setEditorRef={setEditorRef}
        content={content}
        setContent={setContent}
        isIncognito={isIncognito}
        inspectScene={inspectScene}
        selectScene={selectScene}
        selectChapter={selectChapter}
        updateDocumentById={updateDocumentById}
      />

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
          setModals={setModals}
        />
      )}

      {researchPreviewItem && (
        <MediaPreviewModal item={researchPreviewItem} onClose={() => setResearchPreviewItem(null)} />
      )}

      {isZenMode && (
        <div
          data-testid="zen-quick-bar"
          className="fixed bottom-4 right-4 z-50 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#161616]/90 border border-white/15 shadow-xl backdrop-blur-md text-[11px]"
        >
          {[
            { id: "scene", label: "Scene" },
            { id: "poses", label: "Poses" },
            { id: "words", label: "Vocab" },
            { id: "symbols", label: "Symbols" },
          ].map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => {
                setToolkitTab?.(tool.id);
                setRightSidebarOpen?.(true);
              }}
              className="px-2 py-1 rounded-full text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              {tool.label}
            </button>
          ))}
          <div className="w-[1px] h-3.5 bg-white/15 mx-0.5" />
          <button
            type="button"
            onClick={() => toggleZenMode()}
            className="px-2.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition-colors"
          >
            Exit Zen
          </button>
        </div>
      )}
    </div>
  );
};

export default WriterPage;

