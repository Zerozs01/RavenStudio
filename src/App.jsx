import React, { useState, useEffect, useRef, useCallback } from 'react';
// === ZUSTAND STORES (Phase 2) ===
import { useSettingsStore, useUIStore, useBinderStore, useCharacterStore, usePlaceStore, useDocumentStore, useVaultStore } from './stores';
// === CUSTOM HOOKS (Phase 6) ===
import { useModifierKeys, useAutoSave, useKeyboardShortcuts, useVaultIO, useWriterSelection, useHomeFileManagerHotkeys, useCreateSubpageCommand, useManualDocumentSave, useExportDossier } from './hooks';
import AppOverlaySystem from './components/AppOverlaySystem';
import AppMainLayout from './components/AppMainLayout';
import { showAlert } from './utils/dialogs';
import { debugLog } from './utils/debug';
import { requireIpcRenderer } from './utils/electronBridge';
import db from './utils/database';

// === UTILS ===

// --- DATA ARCHITECTURE (Global Mockup Data) ---
const ipcRenderer = requireIpcRenderer();

const App = () => {
  // === ZUSTAND: UI State (Phase 2.2) ===
  const {
    activeTab, setActiveTab,
    isSidebarOpen, isRightSidebarOpen,
    setSidebarOpen, setRightSidebarOpen,
    viewMode, setViewMode,
    isIncognito, toggleIncognito,
    isRawMode, toggleRawMode,
    toolkitTab, setToolkitTab,
    wordCat, setWordCat,
    atlasCat, setAtlasCat,
    contextMenu, showContextMenu, hideContextMenu, updateContextMenuTarget,
    binderContextMenu, showBinderContextMenu, hideBinderContextMenu,
    modals, setModals, closeModals,
  } = useUIStore();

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
  } = useCharacterStore();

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
  } = usePlaceStore();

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
  } = useBinderStore();

  const {
    currentDoc,
    currentPath,
    setCurrentPath,
    tagPath,
    setTagPath,
    content,
    setContentSilent,
    hasUnsavedChanges,
    setHasUnsavedChanges,
    closeDocument,
    isEditingTitle,
    editingTitleValue,
    setEditingTitle,
    setEditingTitleValue,
  } = useDocumentStore();

  const {
    dbLibrary,
    dbAtlas,
    dbIdeas,
    dbResearch,
    dbDocuments,
    dbCanvases,
    dbTags,
    setDbTags,
  } = useVaultStore();

  const [selectedAftermath, setSelectedAftermath] = useState([]);

  // === ZUSTAND: Settings (Phase 2) ===
  // Settings are now managed by Zustand with automatic localStorage persistence
  const { 
    screenshotProtection, 
    singleClickNav, 
    setUseSQLite,
    setSqliteMigrated,
    setSqliteDocumentsEnabled,
  } = useSettingsStore();
  
  // Legacy compatibility wrapper (for gradual migration)
  const settings = { screenshotProtection, singleClickNav };

  // NEW: Writer Toolkit States
  // NOTE: toolkitTab is now managed by useUIStore
  
  // Global Search Modal State (v11 - FTS5)
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  
  // Binder States (Project-specific manuscript structure)
  // NOTE: binderContextMenu is now managed by useUIStore
  // Auto-save handled by useAutoSave hook

  const [vocabManagerOpen, setVocabManagerOpen] = useState(false); // Vocabulary Manager Modal

  const [deleteInputName, setDeleteInputName] = useState(''); // For typing name to confirm delete
  
  // === RESEARCH BROWSER MODAL (For /image slash command) ===
  const [researchBrowserModal, setResearchBrowserModal] = useState({
    isOpen: false,
    insertCallback: null,
    mode: 'insert',
  });
  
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

  // === RESEARCH BROWSER EVENT LISTENER ===
  // Listen for /image slash command to open Research Browser
  useEffect(() => {
    const handleOpenResearchBrowser = (e) => {
      const { insertCallback } = e.detail || {};
      setResearchBrowserModal({
        isOpen: true,
        insertCallback: insertCallback || null,
        mode: 'insert',
      });
    };
    
    window.addEventListener('raven:open-research-browser', handleOpenResearchBrowser);
    return () => window.removeEventListener('raven:open-research-browser', handleOpenResearchBrowser);
  }, []);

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
    content,
    selectedScene,
    getManuscript,
    setHasUnsavedChanges,
    hasUnsavedChanges,
    ipcRenderer,
  });

  useEffect(() => {
    const handleFlushBeforeQuit = async (_, payload = {}) => {
      const requestId = payload?.requestId;
      try {
        await flushPendingSave();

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
  }, [flushPendingSave]);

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
    loadVaultFast,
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
          if (selectedScene && currentDoc) {
            await saveSceneContent();
            setLastSavedContent(contentRef.current);
            setHasUnsavedChanges(false);
          } else if (currentDoc) {
            await updateDocumentById(currentDoc.id, (fullDoc) => ({
              ...fullDoc,
              content,
              updatedAt: new Date().toISOString(),
            }));
            setLastSavedContent(content);
            setHasUnsavedChanges(false);
          }
        },
      },
      {
        key: 'Delete',
        condition: () => activeTab === 'writing' && !isRenamingBinder,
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
      content,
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

  // Helper: Flatten research items (recursive tree to flat array)
  const flattenResearchItems = (items) => {
    let result = [];
    for (const item of items) {
      result.push({ ...item, _source: 'research', title: item.name });
      if (item.children && item.children.length > 0) {
        result = result.concat(flattenResearchItems(item.children));
      }
    }
    return result;
  };

  // Helper: Notify all components to refresh vault data
  const notifyVaultChange = () => {
    window.dispatchEvent(new CustomEvent('raven:refresh-vault'));
    loadVault();
  };

  // === DELETE ITEM HANDLER ===
  const handleConfirmDeleteGlobal = async () => {
    const target = modals.data;
    if (!target) return;
    await deleteGlobalItemWithCleanup({
      target,
      documents: dbDocuments,
      tags: dbTags,
      notifyVaultChange,
    });

    setModals({ active: null, data: null });
    setDeleteInputName('');
  };

  // Combined taggable items (documents + research + canvases)
  const allTaggableItems = [
      ...dbDocuments, 
      ...flattenResearchItems(dbResearch),
      ...(dbCanvases || []).map(c => ({...c, _source: 'canvas', title: c.name, type: 'canvas'}))
  ];

  const deleteModalTarget = modals.active === 'deleteItem' ? modals.data : null;
  const deleteModalUsageCount =
    deleteModalTarget?._type === 'tag'
      ? allTaggableItems.filter((item) =>
          (item.tags || []).includes(deleteModalTarget.id)
        ).length
      : 0;

  const activeGlobalCharacters = getActiveCharacters();
  const activeGlobalPlaces = getActivePlaces();

  // Navigate to file location in Research page and highlight it
  // Like Chrome's "Show in folder" functionality
  const navigateToResearchFile = (item) => {
      if (!item || item._source !== 'research') return;
      
      // Parse the path to get parent folder path
      const itemId = item.id; // e.g., "folder1/subfolder/image.jpg"
      const pathParts = itemId.split('/');
      const fileName = pathParts.pop(); // Remove filename
      const folderPath = pathParts; // Remaining is folder path
      
      // Build the path array for ResearchPage
      let pathArray = [];
      let currentPathString = '';
      for (const part of folderPath) {
          currentPathString = currentPathString ? `${currentPathString}/${part}` : part;
          pathArray.push({ id: currentPathString, name: part });
      }
      
      // Switch to Research tab and set the navigation state
      setActiveTab('research');
      
      // Use localStorage to communicate with ResearchPage (cross-component state)
      localStorage.setItem('raven-research-navigate', JSON.stringify({
          path: pathArray,
          highlightId: itemId, // Full path to highlight
          timestamp: Date.now()
      }));
  };

  // --- MAINTENANCE: Cleanup orphan tags ---
  const runOrphanTagCleanup = async () => {
    const cleanedCount = await runOrphanTagCleanupIO();
    await showAlert({
      title: 'Maintenance Complete',
      message: `Cleaned ${cleanedCount} items.`,
      type: 'info',
    });
  };

  // === INITIAL LOAD: Use Fast Pattern for Quick UI ===
  useEffect(() => {
    const bootstrapNewVaultStorageMode = async () => {
      try {
        // Respect existing persisted preference for existing users.
        const persisted = localStorage.getItem('raven-settings');
        if (persisted) return;

        const initResult = await db.init();
        if (!initResult?.success) return;

        // New-vault heuristic: if active JSON source has no data, default to SQLite.
        const preflight = await db.preflight();
        if (!preflight?.success) return;

        const totalActiveSource = (preflight.categories || []).reduce(
          (sum, item) => sum + Number(item.sourceCount || 0),
          0
        );
        if (totalActiveSource > 0) return;

        setSqliteMigrated(true);
        setUseSQLite(true);
        setSqliteDocumentsEnabled(true);
      } catch (error) {
        console.warn('SQLite bootstrap skipped:', error);
      }
    };

    bootstrapNewVaultStorageMode();
  }, [setSqliteDocumentsEnabled, setSqliteMigrated, setUseSQLite]);

  useEffect(() => {
    loadVaultFast();
  }, [loadVaultFast]);
  
  // Request delete - DIRECT delete (no confirmation for move to trash)
  const requestDelete = async (type, chapterIdx, sceneIdx = null) => {
    setDeleteConfirm({ show: false, type, chapterIdx, sceneIdx });
    await requestDeleteAction(type, chapterIdx, sceneIdx);
  };
  
  // Confirm delete - move to PROJECT-SPECIFIC Trash (inside currentDoc.trash)
  const confirmDelete = async () => {
    const { type, chapterIdx, sceneIdx } = deleteConfirm;
    await requestDeleteAction(type, chapterIdx, sceneIdx);
    setDeleteConfirm({ show: false, type: null, chapterIdx: null, sceneIdx: null });
  };
  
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
  
  // Insert research image into editor at current cursor position
  const insertResearchImage = (imageSrc, imageName) => {
    debugLog('🖼️ insertResearchImage called:', { imageSrc, imageName, editorRef: !!editorRef });
    
    if (!editorRef) {
      console.warn('Editor not available');
      return;
    }
    
    // Insert image at current cursor position using TipTap's image extension
    editorRef.chain()
      .focus()
      .setImage({ 
        src: imageSrc, 
        alt: imageName,
        title: imageName 
      })
      .run();
      
    debugLog('✅ Image inserted:', imageSrc);
  };

  
  // Legacy functions (kept for backwards compatibility)
  const deleteChapter = async (chapterIdx) => {
    requestDelete('chapter', chapterIdx);
  };
  
  const deleteScene = async (chapterIdx, sceneIdx) => {
    requestDelete('scene', chapterIdx, sceneIdx);
  };

  const {
    selectChapter,
    selectScene,
    saveSceneContent,
  } = useWriterSelection({
    selectedScene,
    content,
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
  
  // Special function for Canvas navigation - handles everything atomically
  // This bypasses the async state issue by using the loaded doc directly
  const navigateToSceneFromCanvas = async (docId, chapterIdx, sceneIdx) => {
    try {
      debugLog('🎯 Canvas navigation:', { docId, chapterIdx, sceneIdx });

      // Reuse centralized open logic so currentDoc/session state stays consistent.
      const fullDoc = await openDocument({ id: docId });

      if (!fullDoc) {
        console.error('Document not found:', docId);
        return false;
      }

      // Get scene content directly from fullDoc (not from state!)
      const scene = fullDoc.manuscript?.[chapterIdx]?.scenes?.[sceneIdx];

      if (scene) {
        setSelectedChapter(null);
        setSelectedScene({ chapterIdx, sceneIdx });
        setContentSilent(scene.content || '');
        setHasUnsavedChanges(false);
        setViewMode('document');
        debugLog('✅ Scene loaded:', scene.title, 'content length:', (scene.content || '').length);
      } else {
        console.warn('Scene not found at:', chapterIdx, sceneIdx);
      }
      
      // Switch to writing tab
      setActiveTab('writing');
      
      return true;
    } catch (err) {
      console.error('Failed to navigate:', err);
      return false;
    }
  };
  
  const handleTabSwitch = async (newTab) => {
    if (activeTab === 'writing' && newTab !== 'writing' && currentDoc) {
      await flushPendingSave();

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
        await loadVault();
        setTimeout(() => window.focus(), 100);
    }
    
    // Auto-refresh when going to Trash page to sync latest deleted items
    if (newTab === 'trash') {
        await loadVault();
        setTimeout(() => window.focus(), 100);
    }
    
    // Restore focus after any tab switch
    setTimeout(() => window.focus(), 50);
  };

  // === EXPORT DOSSIER LOGIC (Raven Dossier Protocol) ===
  
  const { executeExport, handleExport } = useExportDossier({
    selectedScene,
    content,
    getManuscript,
    dbCanvases,
    exportVaultData,
    closeModals,
    setModals,
  });

  const insertText = (text) => {
    if (editorRef) {
        editorRef.chain().focus().insertContent(" " + text).run();
    }
  };

  const { saveStatus, saveCurrentDoc } = useManualDocumentSave({
    selectedScene,
    content,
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

  const applyFormat = (type, val) => {
    if (!editorRef) return;

    switch (type) {
      case 'color': editorRef.chain().focus().setColor(val).run(); break;
      case 'bold': editorRef.chain().focus().toggleBold().run(); break;
      case 'italic': editorRef.chain().focus().toggleItalic().run(); break;
      case 'underline': editorRef.chain().focus().toggleUnderline().run(); break;
      case 'strike': editorRef.chain().focus().toggleStrike().run(); break;
      case 'h1': editorRef.chain().focus().toggleHeading({ level: 1 }).run(); break;
      case 'h2': editorRef.chain().focus().toggleHeading({ level: 2 }).run(); break;
      case 'quote': editorRef.chain().focus().toggleBlockquote().run(); break;
      case 'callout': editorRef.chain().focus().setParagraph().setMark('textStyle', { color: '#fb923c' }).insertContent("> [!CALLOUT] ").run(); break; // Simplified for now
      case 'center': editorRef.chain().focus().setTextAlign('center').run(); break;
      case 'right': editorRef.chain().focus().setTextAlign('right').run(); break;
      case 'justify': editorRef.chain().focus().setTextAlign('justify').run(); break;
      case 'left': editorRef.chain().focus().setTextAlign('left').run(); break;
      default: return;
    }
  };

  const css = `
    .custom-scrollbar::-webkit-scrollbar { width: 3px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #1a1a1a; border-radius: 10px; }
    textarea { caret-color: ${isRawMode ? '#ef4444' : '#8b5cf6'}; line-height: 1.8; }
    .alchemist-section { border-bottom: 1px solid rgba(255,255,255,0.03); padding-bottom: 1.25rem; }
    .alchemist-label { font-size: 8px; font-weight: 900; letter-spacing: 0.15em; color: #444; text-transform: uppercase; margin-bottom: 0.75rem; display: block; }
    .pulse-glow { animation: pulse-glow 2s infinite; }
    @keyframes pulse-glow { 0%, 100% { opacity: 0.3; } 50% { opacity: 0.7; } }
  `;

  return (
    <div className={`flex h-screen w-full bg-[#050505] text-gray-300 font-sans overflow-hidden transition-all duration-700 ${isRawMode ? 'border-t-2 border-red-700' : 'border-t-2 border-purple-700'}`}>
      <AppMainLayout
        css={css}
        isRawMode={isRawMode}
        isSidebarOpen={isSidebarOpen}
        setSidebarOpen={setSidebarOpen}
        activeTab={activeTab}
        handleTabSwitch={handleTabSwitch}
        currentDoc={currentDoc}
        hasUnsavedChanges={hasUnsavedChanges}
        isEditingTitle={isEditingTitle}
        editingTitleValue={editingTitleValue}
        setEditingTitleValue={setEditingTitleValue}
        setEditingTitle={setEditingTitle}
        updateDocumentById={updateDocumentById}
        toggleIncognito={toggleIncognito}
        isIncognito={isIncognito}
        selectedScene={selectedScene}
        setAlchemyModal={setAlchemyModal}
        setModals={setModals}
        saveCurrentDoc={saveCurrentDoc}
        saveStatus={saveStatus}
        dbTags={dbTags}
        setDbTags={setDbTags}
        dbDocuments={dbDocuments}
        tagPath={tagPath}
        setTagPath={setTagPath}
        settings={settings}
        saveToVault={saveToVault}
        loadVault={loadVault}
        setActiveTab={setActiveTab}
        setCurrentPath={setCurrentPath}
        openDocument={openDocument}
        showContextMenu={showContextMenu}
        dbIdeas={dbIdeas}
        dbCanvases={dbCanvases}
        saveVaultItem={saveVaultItem}
        deleteVaultItem={deleteVaultItem}
        getFullVaultItem={getFullVaultItem}
        getAllProjectsTrash={() => getAllProjectsTrash(dbDocuments)}
        restoreFromMainTrash={restoreFromMainTrash}
        restoreAllFromProject={restoreAllFromProject}
        deleteFromMainTrash={deleteFromMainTrash}
        deleteAllFromProject={deleteAllFromProject}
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
        binderContextMenu={binderContextMenu}
        hideBinderContextMenu={hideBinderContextMenu}
        addChapter={addChapter}
        addScene={addScene}
        getManuscript={getManuscript}
        setRenameValue={setRenameValue}
        setIsRenamingBinder={setIsRenamingBinder}
        deleteChapter={deleteChapter}
        selectScene={selectScene}
        deleteScene={deleteScene}
        deleteConfirm={deleteConfirm}
        setDeleteConfirm={setDeleteConfirm}
        confirmDelete={confirmDelete}
        modals={modals}
        closeModals={closeModals}
        saveToVault={saveToVault}
        setDbTags={setDbTags}
        dbTags={dbTags}
        currentDoc={currentDoc}
        updateDocumentById={updateDocumentById}
        setQuickViewPlace={setQuickViewPlace}
        openDocument={openDocument}
        currentPath={currentPath}
        applyFormat={applyFormat}
        handleExport={handleExport}
        executeExport={executeExport}
        contextMenu={contextMenu}
        hideContextMenu={hideContextMenu}
        setModals={setModals}
        updateContextMenuTarget={updateContextMenuTarget}
        setCurrentPath={setCurrentPath}
        vocabManagerOpen={vocabManagerOpen}
        setVocabManagerOpen={setVocabManagerOpen}
        insertText={insertText}
        isRawMode={isRawMode}
        editingProjectChar={editingProjectChar}
        setEditingProjectChar={setEditingProjectChar}
        exportToGlobalCharacter={exportToGlobalCharacter}
        addProjectCharacter={addProjectCharacter}
        editProjectCharacter={editProjectCharacter}
        showImportCharModal={showImportCharModal}
        activeGlobalCharacters={activeGlobalCharacters}
        importGlobalCharacter={importGlobalCharacter}
        setShowImportCharModal={setShowImportCharModal}
        showImportPlaceModal={showImportPlaceModal}
        activeGlobalPlaces={activeGlobalPlaces}
        importGlobalPlace={importGlobalPlace}
        setShowImportPlaceModal={setShowImportPlaceModal}
        deleteCharConfirm={deleteCharConfirm}
        setDeleteCharConfirm={setDeleteCharConfirm}
        deleteProjectCharacter={deleteProjectCharacter}
        deleteGlobalCharConfirm={deleteGlobalCharConfirm}
        setDeleteGlobalCharConfirm={setDeleteGlobalCharConfirm}
        deleteGlobalCharacterAction={deleteGlobalCharacterAction}
        deleteGlobalPlaceConfirm={deleteGlobalPlaceConfirm}
        setDeleteGlobalPlaceConfirm={setDeleteGlobalPlaceConfirm}
        deleteGlobalPlaceAction={deleteGlobalPlaceAction}
        deleteProjectPlaceConfirm={deleteProjectPlaceConfirm}
        setDeleteProjectPlaceConfirm={setDeleteProjectPlaceConfirm}
        removePlaceFromProject={removePlaceFromProject}
        deleteModalTarget={deleteModalTarget}
        deleteModalUsageCount={deleteModalUsageCount}
        deleteInputName={deleteInputName}
        setDeleteInputName={setDeleteInputName}
        handleConfirmDeleteGlobal={handleConfirmDeleteGlobal}
        researchBrowserModal={researchBrowserModal}
        setResearchBrowserModal={setResearchBrowserModal}
        alchemyModal={alchemyModal}
        setAlchemyModal={setAlchemyModal}
        isSearchOpen={isSearchOpen}
        setIsSearchOpen={setIsSearchOpen}
        setActiveTab={setActiveTab}
        ipcRenderer={ipcRenderer}
      />
    </div>
  );
};

export default App;

