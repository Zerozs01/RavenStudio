import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useShallow } from 'zustand/react/shallow';
// === ZUSTAND STORES (Phase 2) ===
import { useSettingsStore, useUIStore, useBinderStore, useCharacterStore, usePlaceStore, useDocumentStore, useVaultStore } from './stores';
// === CUSTOM HOOKS (Phase 6) ===
import { useModifierKeys, useAutoSave, useKeyboardShortcuts, useVaultIO, useWriterSelection, useHomeFileManagerHotkeys, useCreateSubpageCommand, useManualDocumentSave, useExportDossier } from './hooks';
import AppOverlaySystem from './components/AppOverlaySystem';
import AppMainLayout from './components/AppMainLayout';
import { requireIpcRenderer } from './utils/electronBridge';
import { useDeleteHandler } from './hooks/useDeleteHandler';
import { useCanvasNavigation } from './hooks/useCanvasNavigation';
import { useEditorCommands } from './hooks/useEditorCommands';
import { useVaultBootstrap } from './hooks/useVaultBootstrap';
import { useMaintenance } from './hooks/useMaintenance';

// === UTILS ===

// --- DATA ARCHITECTURE (Global Mockup Data) ---
const ipcRenderer = requireIpcRenderer();

const App = () => {
  // === ZUSTAND: UI State (Phase 2.2) ===
  const {
    activeTab, setActiveTab,
    isRightSidebarOpen,
    setSidebarOpen, setRightSidebarOpen,
    viewMode, setViewMode,
    isIncognito,
    isRawMode, toggleRawMode,
    toolkitTab, setToolkitTab,
    wordCat, setWordCat,
    atlasCat, setAtlasCat,
    contextMenu, showContextMenu, hideContextMenu, updateContextMenuTarget,
    binderContextMenu, showBinderContextMenu, hideBinderContextMenu,
    modals, setModals, closeModals,
    isSearchOpen, setIsSearchOpen,
    vocabManagerOpen, setVocabManagerOpen,
    researchBrowserModal, setResearchBrowserModal,
  } = useUIStore(
    useShallow((state) => ({
      activeTab: state.activeTab,
      setActiveTab: state.setActiveTab,
      isRightSidebarOpen: state.isRightSidebarOpen,
      setSidebarOpen: state.setSidebarOpen,
      setRightSidebarOpen: state.setRightSidebarOpen,
      viewMode: state.viewMode,
      setViewMode: state.setViewMode,
      isIncognito: state.isIncognito,
      isRawMode: state.isRawMode,
      toggleRawMode: state.toggleRawMode,
      toolkitTab: state.toolkitTab,
      setToolkitTab: state.setToolkitTab,
      wordCat: state.wordCat,
      setWordCat: state.setWordCat,
      atlasCat: state.atlasCat,
      setAtlasCat: state.setAtlasCat,
      contextMenu: state.contextMenu,
      showContextMenu: state.showContextMenu,
      hideContextMenu: state.hideContextMenu,
      updateContextMenuTarget: state.updateContextMenuTarget,
      binderContextMenu: state.binderContextMenu,
      showBinderContextMenu: state.showBinderContextMenu,
      hideBinderContextMenu: state.hideBinderContextMenu,
      modals: state.modals,
      setModals: state.setModals,
      closeModals: state.closeModals,
      isSearchOpen: state.isSearchOpen,
      setIsSearchOpen: state.setIsSearchOpen,
      vocabManagerOpen: state.vocabManagerOpen,
      setVocabManagerOpen: state.setVocabManagerOpen,
      researchBrowserModal: state.researchBrowserModal,
      setResearchBrowserModal: state.setResearchBrowserModal,
    }))
  );

  // === ZUSTAND: Character/Place/Binder/Document (Phase 1) ===
  const {
    editingProjectChar,
    setEditingProjectChar,
    deleteCharConfirm,
    setDeleteCharConfirm,
    deleteGlobalCharConfirm,
    setDeleteGlobalCharConfirm,
    showImportCharModal,
    setShowImportCharModal,
    addProjectCharacter,
    editProjectCharacter,
    deleteProjectCharacter,
    importGlobalCharacter,
    exportToGlobalCharacter,
    deleteGlobalCharacter: deleteGlobalCharacterAction,
    getActiveCharacters,
  } = useCharacterStore(
    useShallow((state) => ({
      editingProjectChar: state.editingProjectChar,
      setEditingProjectChar: state.setEditingProjectChar,
      deleteCharConfirm: state.deleteCharConfirm,
      setDeleteCharConfirm: state.setDeleteCharConfirm,
      deleteGlobalCharConfirm: state.deleteGlobalCharConfirm,
      setDeleteGlobalCharConfirm: state.setDeleteGlobalCharConfirm,
      showImportCharModal: state.showImportCharModal,
      setShowImportCharModal: state.setShowImportCharModal,
      addProjectCharacter: state.addProjectCharacter,
      editProjectCharacter: state.editProjectCharacter,
      deleteProjectCharacter: state.deleteProjectCharacter,
      importGlobalCharacter: state.importGlobalCharacter,
      exportToGlobalCharacter: state.exportToGlobalCharacter,
      deleteGlobalCharacter: state.deleteGlobalCharacter,
      getActiveCharacters: state.getActiveCharacters,
    }))
  );

  const {
    quickViewPlace,
    setQuickViewPlace,
    showImportPlaceModal,
    setShowImportPlaceModal,
    deleteGlobalPlaceConfirm,
    setDeleteGlobalPlaceConfirm,
    deleteProjectPlaceConfirm,
    setDeleteProjectPlaceConfirm,
    importGlobalPlace,
    removePlaceFromProject,
    deleteGlobalPlace: deleteGlobalPlaceAction,
    getActivePlaces,
  } = usePlaceStore(
    useShallow((state) => ({
      quickViewPlace: state.quickViewPlace,
      setQuickViewPlace: state.setQuickViewPlace,
      showImportPlaceModal: state.showImportPlaceModal,
      setShowImportPlaceModal: state.setShowImportPlaceModal,
      deleteGlobalPlaceConfirm: state.deleteGlobalPlaceConfirm,
      setDeleteGlobalPlaceConfirm: state.setDeleteGlobalPlaceConfirm,
      deleteProjectPlaceConfirm: state.deleteProjectPlaceConfirm,
      setDeleteProjectPlaceConfirm: state.setDeleteProjectPlaceConfirm,
      importGlobalPlace: state.importGlobalPlace,
      removePlaceFromProject: state.removePlaceFromProject,
      deleteGlobalPlace: state.deleteGlobalPlace,
      getActivePlaces: state.getActivePlaces,
    }))
  );

  const {
    selectedScene,
    setSelectedScene,
    selectedChapter,
    setSelectedChapter,
    isRenamingBinder,
    setIsRenamingBinder,
    renameValue,
    setRenameValue,
    expandedChapters,
    setExpandedChapters,
    deleteConfirm,
    setDeleteConfirm,
    alchemyModal,
    setAlchemyModal,
    getManuscript: getManuscriptAction,
    getSelectedSceneObj: getSelectedSceneObjAction,
    addChapter,
    addScene,
    requestDelete: requestDeleteAction,
    updateSceneMetadata,
  } = useBinderStore(
    useShallow((state) => ({
      selectedScene: state.selectedScene,
      setSelectedScene: state.setSelectedScene,
      selectedChapter: state.selectedChapter,
      setSelectedChapter: state.setSelectedChapter,
      isRenamingBinder: state.isRenamingBinder,
      setIsRenamingBinder: state.setIsRenamingBinder,
      renameValue: state.renameValue,
      setRenameValue: state.setRenameValue,
      expandedChapters: state.expandedChapters,
      setExpandedChapters: state.setExpandedChapters,
      deleteConfirm: state.deleteConfirm,
      setDeleteConfirm: state.setDeleteConfirm,
      alchemyModal: state.alchemyModal,
      setAlchemyModal: state.setAlchemyModal,
      getManuscript: state.getManuscript,
      getSelectedSceneObj: state.getSelectedSceneObj,
      addChapter: state.addChapter,
      addScene: state.addScene,
      requestDelete: state.requestDelete,
      updateSceneMetadata: state.updateSceneMetadata,
    }))
  );

  const {
    currentDoc,
    currentPath,
    setCurrentPath,
    tagPath,
    setTagPath,
    setContentSilent,
    hasUnsavedChanges,
    setHasUnsavedChanges,
    closeDocument,
  } = useDocumentStore(
    useShallow((state) => ({
      currentDoc: state.currentDoc,
      currentPath: state.currentPath,
      setCurrentPath: state.setCurrentPath,
      tagPath: state.tagPath,
      setTagPath: state.setTagPath,
      setContentSilent: state.setContentSilent,
      hasUnsavedChanges: state.hasUnsavedChanges,
      setHasUnsavedChanges: state.setHasUnsavedChanges,
      closeDocument: state.closeDocument,
    }))
  );

  const {
    dbLibrary,
    dbAtlas,
    dbIdeas,
    dbResearch,
    dbDocuments,
    dbCanvases,
    dbTags,
    setDbTags,
  } = useVaultStore(
    useShallow((state) => ({
      dbLibrary: state.dbLibrary,
      dbAtlas: state.dbAtlas,
      dbIdeas: state.dbIdeas,
      dbResearch: state.dbResearch,
      dbDocuments: state.dbDocuments,
      dbCanvases: state.dbCanvases,
      dbTags: state.dbTags,
      setDbTags: state.setDbTags,
    }))
  );

  const [selectedAftermath, setSelectedAftermath] = useState([]);

  // === ZUSTAND: Settings (Phase 2) ===
  // Settings are now managed by Zustand with automatic localStorage persistence
  const { 
    screenshotProtection, 
    singleClickNav, 
    setUseSQLite,
    setSqliteMigrated,
    setSqliteDocumentsEnabled,
  } = useSettingsStore(
    useShallow((state) => ({
      screenshotProtection: state.screenshotProtection,
      singleClickNav: state.singleClickNav,
      setUseSQLite: state.setUseSQLite,
      setSqliteMigrated: state.setSqliteMigrated,
      setSqliteDocumentsEnabled: state.setSqliteDocumentsEnabled,
    }))
  );
  
  // Legacy compatibility wrapper (for gradual migration)
  const settings = { screenshotProtection, singleClickNav };

  // NEW: Writer Toolkit States
  // NOTE: toolkitTab is now managed by useUIStore
  
  // Reset quickViewPlace when currentDoc changes (switching projects)
  useEffect(() => {
    setQuickViewPlace(null);
  }, [currentDoc?.id]);
  
  // Reset quickViewPlace if the viewed place no longer exists in currentDoc.places
  useEffect(() => {
    if (quickViewPlace && currentDoc?.places) {
      const stillExists = currentDoc.places.some(p => p.id === quickViewPlace.id);
      if (!stillExists) {
        setQuickViewPlace(null);
      }
    }
  }, [currentDoc?.places, quickViewPlace]);



  // Helper: Get currently selected scene object
  const getSelectedSceneObj = () => {
    return getSelectedSceneObjAction();
  };

  const getManuscript = useCallback(
    () => getManuscriptAction(),
    [getManuscriptAction]
  );

  const {
    contentRef,
    lastSavedContentRef,
    setLastSavedContent,
    flushPendingSave,
  } = useAutoSave({
    selectedScene,
    getManuscript,
    setHasUnsavedChanges,
    hasUnsavedChanges,
    ipcRenderer,
  });

  const flushPendingSaveRef = useRef(flushPendingSave);
  useEffect(() => {
    flushPendingSaveRef.current = flushPendingSave;
  }, [flushPendingSave]);

  useEffect(() => {
    const handleFlushBeforeQuit = async (_, payload = {}) => {
      const requestId = payload?.requestId;
      try {
        if (typeof flushPendingSaveRef.current === "function") {
          await flushPendingSaveRef.current();
        }

        const pendingFlushes = [];
        window.dispatchEvent(
          new CustomEvent("raven:flush-pending-saves", {
            detail: {
              registerFlush: (flushTask) => {
                if (flushTask && typeof flushTask.then === "function") {
                  pendingFlushes.push(flushTask);
                }
              },
            },
          })
        );

        if (pendingFlushes.length > 0) {
          await Promise.allSettled(pendingFlushes);
        }

        ipcRenderer.send("app:flush-pending-saves:done", {
          requestId,
          success: true,
        });
      } catch (error) {
        console.error("Flush before quit failed:", error);
        ipcRenderer.send("app:flush-pending-saves:done", {
          requestId,
          success: false,
          error: error?.message || "Unknown flush error",
        });
      }
    };

    ipcRenderer.on("app:flush-pending-saves", handleFlushBeforeQuit);
    return () => {
      ipcRenderer.removeListener("app:flush-pending-saves", handleFlushBeforeQuit);
    };
  }, [ipcRenderer]);

  // NOTE: Settings localStorage persistence is now handled by Zustand persist middleware

  // Track Ctrl/Shift key state globally (e.g., for drag-and-drop modifiers)
  const { isCtrlPressedRef, isShiftPressedRef } = useModifierKeys();

  // Cleanup renaming state when switching tabs
  useEffect(() => {
    setIsRenamingBinder(null);
  }, [activeTab]);

  // --- VAULT I/O ---
  const {
    loadVault,
    loadVaultSecondary,
    loadVaultFast,
    loadCategory,
    saveToVault,
    saveVaultItem,
    deleteVaultItem,
    getFullVaultItem,
    exportVaultData,
    openDocument,
    runOrphanTagCleanup: runOrphanTagCleanupIO,
    getAllProjectsTrash,
    restoreFromMainTrash,
    restoreAllFromProject,
    deleteFromMainTrash,
    deleteAllFromProject,
    updateDocumentById,
    deleteGlobalItemWithCleanup,
  } = useVaultIO({
    ipcRenderer,
    flushPendingSave,
    setLastSavedContent,
  });

  useKeyboardShortcuts(
    [
      {
        key: 'k',
        ctrl: true,
        handler: () => {
          setIsSearchOpen(true);
        },
      },
      {
        key: 's',
        ctrl: true,
        handler: async () => {
          const currentContent = useDocumentStore.getState().content;
          if (selectedScene && currentDoc) {
            await saveSceneContent();
            setLastSavedContent(contentRef?.current || currentContent);
            setHasUnsavedChanges(false);
          } else if (currentDoc) {
            await updateDocumentById(currentDoc.id, (fullDoc) => ({
              ...fullDoc,
              content: currentContent,
              updatedAt: new Date().toISOString(),
            }));
            setLastSavedContent(currentContent);
            setHasUnsavedChanges(false);
          }
        },
      },
      {
        key: 'Delete',
        condition: (e) => {
          if (activeTab !== 'writing' || isRenamingBinder) return false;
          const activeEl = document.activeElement;
          const target = e?.target instanceof Element ? e.target : activeEl;
          if (!target) return false;
          const isEditable =
            target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable ||
            Boolean(target.closest?.('[contenteditable="true"], .ProseMirror'));
          if (isEditable) return false;
          return Boolean(activeEl?.closest?.('[data-binder-item]'));
        },
        handler: () => {
          if (selectedScene) {
            requestDelete('scene', selectedScene.chapterIdx, selectedScene.sceneIdx);
          } else if (selectedChapter !== null) {
            requestDelete('chapter', selectedChapter);
          }
        },
      },
      {
        key: 'F2',
        condition: () => activeTab === 'writing' && !isRenamingBinder,
        handler: () => {
          const manuscript = getManuscript();
          if (selectedScene) {
            const scene = manuscript[selectedScene.chapterIdx]?.scenes?.[selectedScene.sceneIdx];
            if (scene) {
              setRenameValue(scene.title);
              setIsRenamingBinder({
                type: 'scene',
                chapterIdx: selectedScene.chapterIdx,
                sceneIdx: selectedScene.sceneIdx,
              });
            }
          } else if (selectedChapter !== null) {
            const chapter = manuscript[selectedChapter];
            if (chapter) {
              setRenameValue(chapter.title);
              setIsRenamingBinder({ type: 'chapter', chapterIdx: selectedChapter });
            }
          }
        },
      },
    ],
    [
      activeTab,
      isRenamingBinder,
      selectedScene,
      selectedChapter,
      currentDoc,
      getManuscript,
      updateDocumentById,
    ]
  );

  // Listen for vault refresh requests from other components
  useEffect(() => {
    const handleRefresh = () => {
      loadVault();
    };

    window.addEventListener('raven:refresh-vault', handleRefresh);
    return () => window.removeEventListener('raven:refresh-vault', handleRefresh);
  }, [loadVault]);



  // Helper: Notify all components to refresh vault data
  const notifyVaultChange = () => {
    window.dispatchEvent(new CustomEvent('raven:refresh-vault'));
    loadVault();
  };



  // --- MAINTENANCE: Cleanup orphan tags ---
  const { runOrphanTagCleanup } = useMaintenance({ runOrphanTagCleanupIO });

  // === INITIAL LOAD: Use Fast Pattern for Quick UI ===
  useVaultBootstrap({
    setSqliteMigrated,
    setUseSQLite,
    setSqliteDocumentsEnabled,
  });

  useEffect(() => {
    loadVaultFast();

    // Preload secondary categories in the background after 1.5 seconds to avoid blocking initial startup
    const timer = setTimeout(() => {
      loadVaultSecondary().catch((err) => {
        console.warn("Background preload of secondary categories failed:", err);
      });
    }, 1500);

    return () => clearTimeout(timer);
  }, [loadVaultFast, loadVaultSecondary]);

  // === LAZY LOAD SECONDARY CATEGORIES ON DEMAND ===
  useEffect(() => {
    if (activeTab === "canvas") {
      loadCategory("canvases");
    } else if (activeTab === "places") {
      loadCategory("places");
    } else if (activeTab === "research") {
      loadCategory("research");
      loadCategory("archive");
    } else if (activeTab === "writing") {
      loadCategory("atlas");
    } else if (activeTab === "tags") {
      loadCategory("canvases");
    } else if (activeTab === "trash") {
      loadCategory("canvases");
      loadCategory("ideas");
    }
  }, [activeTab, loadCategory]);
  
  // Delete Handlers
  const { requestDelete, confirmDelete, deleteChapter, deleteScene } = useDeleteHandler({
    requestDeleteAction,
    deleteConfirm,
    setDeleteConfirm
  });
  
  // Delete research file from project
  const deleteResearchFile = async (researchId) => {
    if (!currentDoc) return;

    await updateDocumentById(currentDoc.id, (fullDoc) => {
      const updatedResearch = (fullDoc.research || []).filter((item, idx) => {
        // Support both id-based and index-based deletion
        if (typeof researchId === 'number') {
          return idx !== researchId;
        }
        return item.id !== researchId;
      });

      return {
        ...fullDoc,
        research: updatedResearch,
        updatedAt: new Date().toISOString(),
      };
    });
  };
  


  const {
    selectChapter,
    selectScene,
    inspectScene,
    saveSceneContent,
  } = useWriterSelection({
    selectedScene,
    getManuscript,
    contentRef,
    lastSavedContentRef,
    flushPendingSave,
    setSelectedChapter,
    setSelectedScene,
    setContentSilent,
    setHasUnsavedChanges,
    setViewMode,
    updateSceneMetadata,
  });
  
  // Canvas Navigation Hook
  const { navigateToSceneFromCanvas } = useCanvasNavigation({
    openDocument, setSelectedChapter, setSelectedScene, 
    setContentSilent, setHasUnsavedChanges, setViewMode, setActiveTab
  });
  
  const handleTabSwitch = async (newTab) => {
    if (activeTab === 'writing' && newTab !== 'writing' && currentDoc) {
      try {
        await Promise.race([
          flushPendingSave(),
          new Promise((resolve) => setTimeout(resolve, 4000)),
        ]);
      } catch (err) {
        console.error('Flush before tab switch failed:', err);
      }

      // Auto-close document (Hides Writer tab)
      closeDocument();
      setSelectedScene(null);
      setSelectedChapter(null);

      // Restore expanded navigation outside writer for easier page switching.
      setSidebarOpen(true);
    }
    
    // Switch Tab AFTER Save
    setActiveTab(newTab);
    // Check specific logic for Tags tab (clear path)
    if (newTab === 'tags') setTagPath([]);
    
    // Check if going to Home -> ensure currentDoc is cleared and refresh data
    if (newTab === 'home') {
        closeDocument();
        setTimeout(() => window.focus(), 100);
    }
    
    // Auto-refresh when going to Trash page to sync latest deleted items
    if (newTab === 'trash') {
        setTimeout(() => window.focus(), 100);
    }
    
    // Restore focus after any tab switch
    setTimeout(() => window.focus(), 50);
  };

  // === EXPORT DOSSIER LOGIC (Raven Dossier Protocol) ===
  
  const { executeExport, exportToGoogleDoc, handleExport } = useExportDossier({
    selectedScene,
    getManuscript,
    dbCanvases,
    dbLibrary,
    exportVaultData,
    closeModals,
    setModals,
  });



  const { saveStatus, saveCurrentDoc } = useManualDocumentSave({
    selectedScene,
    updateDocumentById,
    setLastSavedContent,
    setHasUnsavedChanges,
  });

  // --- FILE MANAGER LOGIC ---
  useHomeFileManagerHotkeys({
    updateDocumentById,
    deleteVaultItem,
    loadVault,
    ipcRenderer,
  });

  // --- EDITOR TOOLBAR LOGIC (TIPTAP) ---
  const [editorRef, setEditorRef] = useState(null);

  useCreateSubpageCommand({
    editorRef,
    saveVaultItem,
    loadVault,
  });

  // Editor Commands
  const { insertText, insertResearchImage, applyFormat } = useEditorCommands({ editorRef });





  const isCanvasFocus = useUIStore((state) => state.isCanvasFocus);
  const canvasTheme = useUIStore((state) => state.canvasTheme);

  useEffect(() => {
    if (ipcRenderer?.invoke) {
      if (activeTab !== 'writing' && isCanvasFocus && canvasTheme === 'light') {
        ipcRenderer.invoke('system:set-titlebar-theme', {
          color: '#e2e8f0',
          symbolColor: '#1e293b',
        }).catch(() => {});
      } else {
        ipcRenderer.invoke('system:set-titlebar-theme', {
          color: activeTab === 'writing' ? '#0d0d0d' : '#141414',
          symbolColor: '#e4e4e7',
        }).catch(() => {});
      }
    }
  }, [activeTab, isCanvasFocus, canvasTheme]);

  return (
    <div className={`flex h-screen w-full bg-[#050505] text-gray-300 font-sans overflow-hidden transition-all duration-700 ${isRawMode ? 'border-t-2 border-red-700' : ''}`} data-raw-mode={isRawMode ? 'true' : undefined}>
      <AppMainLayout
        isRawMode={isRawMode}
        activeTab={activeTab}
        handleTabSwitch={handleTabSwitch}
        currentDoc={currentDoc}
        updateDocumentById={updateDocumentById}
        isIncognito={isIncognito}
        setModals={setModals}
        executeExport={executeExport}
        exportToGoogleDoc={exportToGoogleDoc}
        saveCurrentDoc={saveCurrentDoc}
        saveStatus={saveStatus}
        saveToVault={saveToVault}
        loadVault={loadVault}
        setActiveTab={setActiveTab}
        openDocument={openDocument}
        saveVaultItem={saveVaultItem}
        deleteVaultItem={deleteVaultItem}
        getFullVaultItem={getFullVaultItem}
        getAllProjectsTrash={() => getAllProjectsTrash(dbDocuments)}
        restoreFromMainTrash={restoreFromMainTrash}
        restoreAllFromProject={restoreAllFromProject}
        deleteFromMainTrash={deleteFromMainTrash}
        deleteAllFromProject={deleteAllFromProject}
        inspectScene={inspectScene}
        selectScene={selectScene}
        selectChapter={selectChapter}
        isRightSidebarOpen={isRightSidebarOpen}
        setRightSidebarOpen={setRightSidebarOpen}
        toolkitTab={toolkitTab}
        setToolkitTab={setToolkitTab}
        editorRef={editorRef}
        setEditorRef={setEditorRef}
        viewMode={viewMode}
        setViewMode={setViewMode}
        insertText={insertText}
        toggleRawMode={toggleRawMode}
        wordCat={wordCat}
        setWordCat={setWordCat}
        atlasCat={atlasCat}
        setAtlasCat={setAtlasCat}
        dbAtlas={dbAtlas}
        selectedAftermath={selectedAftermath}
        setSelectedAftermath={setSelectedAftermath}
        vocabManagerOpen={vocabManagerOpen}
        setVocabManagerOpen={setVocabManagerOpen}
        deleteResearchFile={deleteResearchFile}
        insertResearchImage={insertResearchImage}
        ipcRenderer={ipcRenderer}
        setResearchBrowserModal={setResearchBrowserModal}
        dbLibrary={dbLibrary}
        navigateToSceneFromCanvas={navigateToSceneFromCanvas}
        notifyVaultChange={notifyVaultChange}
      />

      <AppOverlaySystem
        openDocument={openDocument}
        updateDocumentById={updateDocumentById}
        applyFormat={applyFormat}
        handleExport={handleExport}
        executeExport={executeExport}
        exportToGoogleDoc={exportToGoogleDoc}
        insertText={insertText}
      />
    </div>
  );
};

export default App;

