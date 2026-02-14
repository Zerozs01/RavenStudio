import React, { useState, useEffect, useRef, useCallback, Suspense } from 'react';
// === ZUSTAND STORES (Phase 2) ===
import { useSettingsStore, useUIStore, useBinderStore, useCharacterStore, usePlaceStore, useDocumentStore, useVaultStore } from './stores';
// === CUSTOM HOOKS (Phase 6) ===
import { useModifierKeys, useAutoSave, useKeyboardShortcuts, useVaultIO, useWriterSelection, useHomeFileManagerHotkeys, useCreateSubpageCommand, useManualDocumentSave, useExportDossier } from './hooks';
// === VOCABULARY DATA (Separated for lazy loading) ===
import { getAllWordCategories, getAftermathTags, VOCABULARY_DATABASE, CATEGORY_DEFINITIONS } from './data/vocabularyData';
// === VOCABULARY MANAGER COMPONENT ===
import VocabularyManager from './components/VocabularyManager';
import CharacterProfileModal from './components/CharacterProfileModal';
import SceneAlchemyModal from './components/SceneAlchemyModal';
import AppContextMenu from './components/AppContextMenu';
import AppModalSystem from './components/AppModalSystem';
import BinderContextMenu from './components/writing/BinderContextMenu';

// === UTILS ===

// === PAGE COMPONENTS (React.lazy — Code Splitting) ===
const HomePage = React.lazy(() => import('./components/pages/HomePage'));
const WriterPage = React.lazy(() => import('./components/pages/WriterPage'));
const TagsPage = React.lazy(() => import('./components/pages/TagsPage'));
const TrashPage = React.lazy(() => import('./components/pages/TrashPage'));
const SettingsPage = React.lazy(() => import('./components/pages/SettingsPage'));
const CanvasPage = React.lazy(() => import('./components/pages/CanvasPage'));
const CharactersPage = React.lazy(() => import('./components/pages/CharactersPage'));
const PlacesPage = React.lazy(() => import('./components/pages/PlacesPage'));
const AtlasPage = React.lazy(() => import('./components/pages/AtlasPage'));
const LibraryPage = React.lazy(() => import('./components/pages/LibraryPage'));
const ResearchPage = React.lazy(() => import('./components/pages/ResearchPage'));
import ResearchBrowserModal from './components/ResearchBrowserModal';

// === UI COMPONENTS (Extracted from App.jsx) ===
import {
  NavItem,
  FormatBtn,
  GlobalSearchModal,
  ErrorBoundary,
  ImportCharacterModal,
  ImportPlaceModal,
  DeleteEntityConfirmModal,
  DeleteGlobalItemModal,
} from './components/ui';
import {
  Home, Book, Flame, Shield, Settings, Trash2, Plus, Save, Zap, Layers, Wind, FolderOpen, 
  Volume2, Maximize2, Eye, EyeOff, ChevronRight, ChevronLeft, Lock, 
  Unlock, Move, Users, User, Calendar, GitGraph, Activity, Droplets, Heart,
  Clipboard, CheckCircle2, AlertCircle, Info, ShieldCheck, Map,
  Bold, Italic, Underline, Type, Palette, AlignLeft, Quote, Minus, Edit3, UserPlus,
  Code, List, Type as TypeIcon, Strikethrough, Highlighter, Hash, GripVertical, 
  MoreHorizontal, MousePointer2, ListOrdered, AlignCenter, AlignRight,
  Search, ExternalLink, RefreshCw, Download, FileText, Share2, LayoutGrid, LayoutList,
  Target, Lightbulb, StickyNote, FileSearch, MapPin, Link2, PanelLeft, ArrowLeft,
  FilePlus, FolderPlus, Sun, Network, GanttChart, X, RotateCcw, Folder, FlaskConical
} from 'lucide-react';

// --- DATA ARCHITECTURE (Global Mockup Data) ---
const { ipcRenderer } = window.require('electron');

// === VOCABULARY DATA (Loaded from separate module) ===
const WORD_CATEGORIES = getAllWordCategories();
const AFTERMATH_TAGS = getAftermathTags();

const App = () => {
  // === ZUSTAND: UI State (Phase 2.2) ===
  const {
    activeTab, setActiveTab,
    isSidebarOpen, isRightSidebarOpen, isBinderOpen,
    toggleSidebar, toggleRightSidebar, toggleBinder,
    setSidebarOpen, setRightSidebarOpen, setBinderOpen,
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
    dbCharacters,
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
    removeFromProject,
    deleteGlobalCharacter: deleteGlobalCharacterAction,
    getActiveCharacters,
  } = useCharacterStore();

  const {
    dbPlaces,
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
    exportPlaceToGlobal,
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
    renameChapter,
    renameScene,
    moveChapter,
    moveScene,
    requestDelete: requestDeleteAction,
    restoreFromProjectTrash,
    deleteFromProjectTrash,
    updateSceneMetadata,
  } = useBinderStore();

  const {
    currentDoc,
    setCurrentDoc,
    currentPath,
    setCurrentPath,
    tagPath,
    setTagPath,
    selection,
    setSelection,
    clipboard,
    setClipboard,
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
    setScreenshotProtection, 
    setSingleClickNav 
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
  // NOTE: isBinderOpen is now managed by useUIStore

  const [vocabManagerOpen, setVocabManagerOpen] = useState(false); // Vocabulary Manager Modal
  const [tagPreviewItem, setTagPreviewItem] = useState(null); // Preview item from Tags Page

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
    alert(`Maintenance complete! Cleaned ${cleanedCount} items.`);
  };

  // === INITIAL LOAD: Use Fast Pattern for Quick UI ===
  useEffect(() => {
    console.time('⚡ Vault Initial Load');
    loadVaultFast();
    console.timeEnd('⚡ Vault Initial Load');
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
    console.log('🖼️ insertResearchImage called:', { imageSrc, imageName, editorRef: !!editorRef });
    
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
      
    console.log('✅ Image inserted:', imageSrc);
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
      console.log('🎯 Canvas navigation:', { docId, chapterIdx, sceneIdx });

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
        console.log('✅ Scene loaded:', scene.title, 'content length:', (scene.content || '').length);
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

  // Logic: Context Detective (Triggered by Text Content)
  // Improved: Find all characters mentioned
  const detectedChars = dbCharacters.filter(c => content.includes(c.name));
  const detectedChar = detectedChars[0]; // Primary focus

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
      <style dangerouslySetInnerHTML={{ __html: css }} />
      
      {/* --- SIDEBAR LEFT (NAVIGATION) --- */}
      <nav className={`${isSidebarOpen ? 'w-48' : 'w-16'} bg-[#0a0a0a] border-r border-[#1a1a1a] flex flex-col transition-all duration-300 z-30 shadow-2xl`}>
        <div className={`p-4 border-b border-[#1a1a1a] flex items-center ${isSidebarOpen ? 'justify-between' : 'justify-center'} transition-all`}>
          {isSidebarOpen ? (
            <>
              <span className="font-black tracking-widest text-xs text-white italic uppercase">RAVENSTUDIO</span>
              <button onClick={() => setSidebarOpen(false)} className="bg-indigo-600 text-white p-1.5 rounded-lg hover:bg-indigo-500 shadow-[0_0_15px_rgba(79,70,229,0.5)] transition-all transform hover:scale-105">
                <ChevronLeft size={14} />
              </button>
            </>
          ) : (
             <button onClick={() => setSidebarOpen(true)} className="bg-[#111] text-indigo-500 border border-indigo-900/30 p-2 rounded-lg hover:bg-indigo-600 hover:text-white hover:border-indigo-500 shadow-lg transition-all transform hover:scale-110">
                <ChevronRight size={18} />
             </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
            <div className="py-2">
                <NavItem icon={<Home size={18}/>} label="Home" active={activeTab === 'home'} onClick={() => handleTabSwitch('home')} isOpen={isSidebarOpen} />
                <NavItem icon={<Network size={18}/>} label="Canvas" active={activeTab === 'canvas'} onClick={() => handleTabSwitch('canvas')} isOpen={isSidebarOpen} />
                <NavItem icon={<FileSearch size={18}/>} label="Research" active={activeTab === 'research'} onClick={() => handleTabSwitch('research')} isOpen={isSidebarOpen} />
                <NavItem icon={<Hash size={18}/>} label="Tags" active={activeTab === 'tags'} onClick={() => handleTabSwitch('tags')} isOpen={isSidebarOpen} />
                {currentDoc && <NavItem icon={<Layers size={18}/>} label="Writer" active={activeTab === 'writing'} onClick={() => handleTabSwitch('writing')} isOpen={isSidebarOpen} />}
                <NavItem icon={<MapPin size={18}/>} label="Places" active={activeTab === 'places'} onClick={() => handleTabSwitch('places')} isOpen={isSidebarOpen} />
                <NavItem icon={<Users size={18}/>} label="Characters" active={activeTab === 'characters'} onClick={() => handleTabSwitch('characters')} isOpen={isSidebarOpen} />
                <NavItem icon={<Book size={18}/>} label="Archive" active={activeTab === 'library'} onClick={() => handleTabSwitch('library')} isOpen={isSidebarOpen} />
                <NavItem icon={<Wind size={18}/>} label="Atlas" active={activeTab === 'atlas_page'} onClick={() => handleTabSwitch('atlas_page')} isOpen={isSidebarOpen} />
               <div className="mt-4 border-t border-[#1a1a1a] pt-4">
                   <NavItem icon={<Trash2 size={18}/>} label="Trash" active={activeTab === 'trash'} onClick={() => handleTabSwitch('trash')} isOpen={isSidebarOpen} />
                   <NavItem icon={<Settings size={18}/>} label="Settings" active={activeTab === 'settings'} onClick={() => handleTabSwitch('settings')} isOpen={isSidebarOpen} />
               </div>
            </div>
        </div>

        <div className="p-4 border-t border-[#1a1a1a] bg-[#080808]">
           <div className="flex items-center gap-2 opacity-50 justify-center">
              <ShieldCheck size={14} className="text-green-600" />
              {isSidebarOpen && <span className="text-[8px] font-mono uppercase text-green-700">AES-256 SECURED</span>}
           </div>
        </div>
      </nav>

      {/* --- MAIN AREA --- */}
      <main className="flex-1 flex flex-col bg-[#050505] relative overflow-hidden">
        {/* Header - Compact Scrivener-style */}
        {activeTab === 'writing' && (
        <header className="h-10 border-b border-[#1a1a1a] bg-[#0d0d0d] flex items-center justify-between px-4 z-20">
          {/* Left: Status Indicator & Title (double-click to rename) */}
          <div className="flex items-center gap-3">
            {/* Save Status Indicator */}
            <div 
              className={`w-2 h-2 rounded-full transition-all ${
                hasUnsavedChanges 
                  ? 'bg-yellow-500 shadow-[0_0_8px_#eab308]' 
                  : 'bg-green-500 shadow-[0_0_8px_#22c55e]'
              }`}
              title={hasUnsavedChanges ? 'Unsaved changes' : 'All changes saved'}
            ></div>
            
            {/* Editable Title */}
            {isEditingTitle ? (
              <input
                type="text"
                value={editingTitleValue}
                onChange={(e) => setEditingTitleValue(e.target.value)}
                onBlur={async () => {
                  if (editingTitleValue.trim() && currentDoc && editingTitleValue !== currentDoc.title) {
                    await updateDocumentById(currentDoc.id, {
                      title: editingTitleValue.trim(),
                      updatedAt: new Date().toISOString(),
                    });
                  }
                  setEditingTitle(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.target.blur();
                  if (e.key === 'Escape') { setEditingTitle(false, currentDoc?.title || ''); }
                }}
                autoFocus
                className="bg-transparent text-[10px] font-black text-white uppercase tracking-wider border-b border-indigo-500 outline-none px-1 py-0.5 max-w-[180px]"
              />
            ) : (
              <span 
                className="text-[10px] font-black text-white/80 uppercase tracking-wider truncate max-w-[180px] cursor-pointer hover:text-white transition-colors"
                onDoubleClick={() => {
                  if (currentDoc) {
                    setEditingTitle(true, currentDoc.title);
                  }
                }}
                title="Double-click to rename"
              >
                {currentDoc?.title || 'RAVENVAULT V9.0'}
              </span>
            )}
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
             <button onClick={() => toggleIncognito()} className={`p-1.5 rounded transition-all ${isIncognito ? 'bg-indigo-600 text-white shadow-[0_0_15px_rgba(79,70,229,0.5)]' : 'text-gray-600 hover:text-white'}`} title="Incognito Mode"><EyeOff size={14}/></button>
             {/* Scene Alchemy Settings */}
             <button 
               onClick={() => {
                 if (selectedScene && currentDoc?.manuscript?.[selectedScene.chapterIdx]?.scenes?.[selectedScene.sceneIdx]) {
                   const scene = currentDoc.manuscript[selectedScene.chapterIdx].scenes[selectedScene.sceneIdx];
                   setAlchemyModal({ 
                     visible: true, 
                     scene, 
                     chapterIdx: selectedScene.chapterIdx, 
                     sceneIdx: selectedScene.sceneIdx 
                   });
                 }
               }}
               disabled={!selectedScene}
               className={`p-1.5 rounded transition-all ${selectedScene ? 'text-indigo-400 hover:text-indigo-300 hover:bg-indigo-900/30' : 'text-gray-700 cursor-not-allowed'}`} 
               title={selectedScene ? "Scene Alchemy Settings" : "Select a scene first"}
             >
               <FlaskConical size={14}/>
             </button>
             <button onClick={() => setModals({active: 'export', data: null})} className="p-1.5 text-gray-600 hover:text-white transition-all" title="Export"><Download size={14}/></button>
             <button 
               onClick={saveCurrentDoc} 
               disabled={saveStatus === 'saving'}
               className={`px-4 py-1 rounded-lg text-[9px] font-black transition-all flex items-center gap-1.5 ${
                 saveStatus === 'saving' ? 'bg-gray-600 text-white cursor-wait' :
                 saveStatus === 'success' ? 'bg-green-600 text-white' :
                 saveStatus === 'error' ? 'bg-red-600 text-white' :
                 'bg-white text-black hover:bg-gray-200'
               }`}
             >
               {saveStatus === 'saving' && <RefreshCw size={10} className="animate-spin"/>}
               {saveStatus === 'success' && <CheckCircle2 size={10}/>}
               {saveStatus === 'error' && <AlertCircle size={10}/>}
               {saveStatus === 'saving' ? 'SAVING' : saveStatus === 'success' ? 'SAVED' : saveStatus === 'error' ? 'ERROR' : 'SAVE'}
             </button>
          </div>
        </header>
        )}

        <div className="flex-1 flex overflow-hidden">
          {/* CONTENT AREA */}
          <div className={`flex-1 overflow-y-auto custom-scrollbar bg-[#18181b] ${activeTab === 'writing' || activeTab === 'research' || activeTab === 'canvas' ? 'p-0' : 'p-12'}`}>
            <ErrorBoundary resetKey={activeTab}>
            <Suspense fallback={
              <div className="flex items-center justify-center h-full min-h-[50vh]">
                <div className="text-center space-y-4 animate-pulse">
                  <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs text-gray-500 font-mono uppercase tracking-widest">Loading Module...</p>
                </div>
              </div>
            }>
              {/* --- HOME PAGE --- */}
              {activeTab === 'home' && (
                <HomePage
                  openDocument={openDocument}
                  updateDocumentById={updateDocumentById}
                />
              )}

              {/* ====================== TAGS PAGE ====================== */}
              {activeTab === 'tags' && (
                <TagsPage
                  dbTags={dbTags}
                  setDbTags={setDbTags}
                  dbDocuments={dbDocuments}
                  tagPath={tagPath}
                  setTagPath={setTagPath}
                  settings={settings}
                  saveToVault={saveToVault}
                  loadVault={loadVault}
                  setModals={setModals}
                  setActiveTab={setActiveTab}
                  setCurrentPath={setCurrentPath}
                  openDocument={openDocument}
                  showContextMenu={showContextMenu}
                />
              )}

              {/* ====================== SETTINGS PAGE ====================== */}
              {/* === PHASE 4: Extracted to separate component === */}
              {activeTab === 'settings' && <SettingsPage />}

              {/* ====================== TRASH PAGE ====================== */}
              {activeTab === 'trash' && (
                <TrashPage
                  dbDocuments={dbDocuments}
                  dbIdeas={dbIdeas}
                  dbTags={dbTags}
                  dbCanvases={dbCanvases}
                  loadVault={loadVault}
                  saveVaultItem={saveVaultItem}
                  deleteVaultItem={deleteVaultItem}
                  getFullVaultItem={getFullVaultItem}
                  getAllProjectsTrash={() => getAllProjectsTrash(dbDocuments)}
                  restoreFromMainTrash={restoreFromMainTrash}
                  restoreAllFromProject={restoreAllFromProject}
                  deleteFromMainTrash={deleteFromMainTrash}
                  deleteAllFromProject={deleteAllFromProject}
                />
              )}

              {/* === WRITER PAGE (Extracted Component) === */}
              {activeTab === 'writing' && (
                <WriterPage
                // Binder functions (selection keeps flush/save safety)
                selectScene={selectScene}
                selectChapter={selectChapter}
                  
                  // Right sidebar state
                  isRightSidebarOpen={isRightSidebarOpen}
                  setRightSidebarOpen={setRightSidebarOpen}
                  toolkitTab={toolkitTab}
                  setToolkitTab={setToolkitTab}
                  
                  // Editor state
                  editorRef={editorRef}
                  setEditorRef={setEditorRef}
                  viewMode={viewMode}
                  setViewMode={setViewMode}
                  
                  // Editor functions
                  insertText={insertText}
                  
                  // Vocabulary state
                  isRawMode={isRawMode}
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
                  
                  // Modals
                  setModals={setModals}
                  
                // Project trash functions
                deleteResearchFile={deleteResearchFile}
                insertResearchImage={insertResearchImage}
                updateDocumentById={updateDocumentById}
                  
                  // Misc
                  ipcRenderer={ipcRenderer}
                  isIncognito={isIncognito}
                  setResearchBrowserModal={setResearchBrowserModal}
                />
              )}
            
            {activeTab === 'library' && (
              <LibraryPage 
                dbLibrary={dbLibrary}
                setModals={setModals}
              />
            )}

            {activeTab === 'atlas_page' && (
              <AtlasPage 
                dbAtlas={dbAtlas}
                setModals={setModals}
                insertText={insertText}
              />
            )}

            {activeTab === 'characters' && (
              <CharactersPage 
                setModals={setModals}
              />
            )}

            {activeTab === 'places' && (
              <PlacesPage 
                setModals={setModals}
              />
            )}

            {activeTab === 'research' && <ResearchPage />}

            {/* NOTE: Settings page is now rendered earlier via SettingsPage component */}

            {/* CANVAS PAGE - The Plotting Canvas */}
            {activeTab === 'canvas' && (
              <CanvasPage 
                currentDoc={currentDoc}
                loadVault={loadVault}
                navigateToSceneFromCanvas={navigateToSceneFromCanvas}
                notifyVaultChange={notifyVaultChange}
                dbTags={dbTags}
              />
            )}

            </Suspense>
            </ErrorBoundary>
          </div>
        </div>
      </main>

      <BinderContextMenu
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
      />

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirm.show && (
        <>
          <div 
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[250]" 
            onClick={() => setDeleteConfirm({ show: false, type: null, chapterIdx: null, sceneIdx: null })}
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[251] bg-[#0d0d0d] border border-[#2a2a2a] rounded-2xl shadow-2xl shadow-black/80 p-8 min-w-[400px] animate-in zoom-in fade-in duration-200">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-red-900/30 rounded-xl">
                <Trash2 size={24} className="text-red-500"/>
              </div>
              <div>
                <h3 className="text-lg font-black text-white">Move to Trash?</h3>
                <p className="text-sm text-gray-500">
                  {deleteConfirm.type === 'chapter' 
                    ? `Chapter "${getManuscript()[deleteConfirm.chapterIdx]?.title}" and all its scenes`
                    : `Scene "${getManuscript()[deleteConfirm.chapterIdx]?.scenes?.[deleteConfirm.sceneIdx]?.title}"`
                  }
                </p>
              </div>
            </div>
            
            <p className="text-xs text-gray-600 mb-6 bg-yellow-900/10 border border-yellow-800/30 rounded-lg p-3">
              💡 This item will be moved to Project Trash. You can restore it later.
            </p>
            
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setDeleteConfirm({ show: false, type: null, chapterIdx: null, sceneIdx: null })}
                className="px-5 py-2.5 text-sm font-bold text-gray-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={confirmDelete}
                className="px-5 py-2.5 text-sm font-bold bg-red-600 hover:bg-red-500 text-white rounded-lg transition-colors flex items-center gap-2"
              >
                <Trash2 size={14}/> Move to Trash
              </button>
            </div>
          </div>
        </>
      )}

      <AppModalSystem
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
      />

      <AppContextMenu
        contextMenu={contextMenu}
        hideContextMenu={hideContextMenu}
        setModals={setModals}
        updateDocumentById={updateDocumentById}
        dbTags={dbTags}
        saveToVault={saveToVault}
        updateContextMenuTarget={updateContextMenuTarget}
        currentPath={currentPath}
        setCurrentPath={setCurrentPath}
      />

      {/* Vocabulary Manager Modal */}
      <VocabularyManager
        isOpen={vocabManagerOpen}
        onClose={() => setVocabManagerOpen(false)}
        onInsertWord={(word) => {
          insertText(word);
          setVocabManagerOpen(false);
        }}
        initialTone={isRawMode ? 'iron' : 'gold'}
      />

      {/* Project Character Edit Modal */}
      {editingProjectChar && (
        <>
          <div 
            className="fixed inset-0 bg-black/95 backdrop-blur-md z-[300]" 
            onClick={() => { setEditingProjectChar(null); setTimeout(() => window.focus(), 100); }}
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[301] bg-[#0d0d0d] border border-white/10 max-w-2xl w-full rounded-3xl p-8 shadow-2xl max-h-[85vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-black text-white uppercase tracking-wider">
                {editingProjectChar.isNew ? '➕ สร้างตัวละครใหม่' : `✏️ แก้ไข: ${editingProjectChar.name}`}
              </h2>
              <div className="flex items-center gap-2">
                {!editingProjectChar.isNew && (
                  <button 
                    onClick={async () => {
                      const exported = await exportToGlobalCharacter(editingProjectChar);
                      if (exported) {
                        console.log('Export success:', exported.name);
                        // Close modal and restore focus - NO ALERT (causes focus loss)
                        setEditingProjectChar(null);
                      }
                    }}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold rounded-lg flex items-center gap-1"
                    title="Export ไปยัง Global Database"
                  >
                    <Share2 size={12}/> Export
                  </button>
                )}
                <button onClick={() => { setEditingProjectChar(null); setTimeout(() => window.focus(), 100); }} className="text-gray-600 hover:text-white">
                  <EyeOff size={20}/>
                </button>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto">
              <CharacterProfileModal 
                initialData={editingProjectChar.isNew ? {} : editingProjectChar}
                onClose={() => { setEditingProjectChar(null); setTimeout(() => window.focus(), 100); }}
                onSave={async (data) => {
                  if (editingProjectChar.isNew) {
                    await addProjectCharacter(data);
                  } else {
                    await editProjectCharacter(editingProjectChar.id, data);
                  }
                  setEditingProjectChar(null);
                  setTimeout(() => window.focus(), 100);
                }}
              />
            </div>
          </div>
        </>
      )}

      <ImportCharacterModal
        isOpen={showImportCharModal}
        characters={activeGlobalCharacters}
        currentDoc={currentDoc}
        onImport={importGlobalCharacter}
        onClose={() => setShowImportCharModal(false)}
      />

      <ImportPlaceModal
        isOpen={showImportPlaceModal}
        places={activeGlobalPlaces}
        currentDoc={currentDoc}
        onImport={importGlobalPlace}
        onClose={() => setShowImportPlaceModal(false)}
      />
      <DeleteEntityConfirmModal
        isOpen={!!deleteCharConfirm}
        title="ยืนยันการลบตัวละคร"
        subtitle="การกระทำนี้ไม่สามารถย้อนกลับได้"
        entityName={deleteCharConfirm?.char?.name || ""}
        entityMeta={deleteCharConfirm?.char?.role || "ไม่ระบุบทบาท"}
        imageSrc={deleteCharConfirm?.char?.avatar}
        fallbackIcon={<User size={20} className="text-red-400" />}
        inputValue={deleteCharConfirm?.inputValue || ""}
        onInputChange={(value) =>
          setDeleteCharConfirm((prev) => ({ ...(prev || {}), inputValue: value }))
        }
        promptLabel={`พิมพ์ "${deleteCharConfirm?.char?.name || ""}" เพื่อยืนยัน`}
        placeholder="พิมพ์ชื่อตัวละครที่นี่..."
        onCancel={() => setDeleteCharConfirm(null)}
        onConfirm={async () => {
          if (!deleteCharConfirm?.char?.id) return;
          await deleteProjectCharacter(deleteCharConfirm.char.id);
          setDeleteCharConfirm(null);
        }}
      />

      <DeleteEntityConfirmModal
        isOpen={!!deleteGlobalCharConfirm}
        title="ลบตัวละครจาก Global"
        warningText="⚠️ การกระทำนี้จะลบถาวรจากทุกโปรเจค!"
        subtitle="ตัวละครจะถูกลบออกจากฐานข้อมูลหลัก"
        entityName={deleteGlobalCharConfirm?.char?.name || ""}
        entityMeta={deleteGlobalCharConfirm?.char?.role || "ไม่ระบุบทบาท"}
        imageSrc={deleteGlobalCharConfirm?.char?.avatar}
        fallbackIcon={<User size={20} className="text-red-400" />}
        inputValue={deleteGlobalCharConfirm?.inputValue || ""}
        onInputChange={(value) =>
          setDeleteGlobalCharConfirm((prev) => ({ ...(prev || {}), inputValue: value }))
        }
        promptLabel={`พิมพ์ "${deleteGlobalCharConfirm?.char?.name || ""}" เพื่อยืนยัน`}
        placeholder="พิมพ์ชื่อตัวละครที่นี่..."
        onCancel={() => setDeleteGlobalCharConfirm(null)}
        onConfirm={async () => {
          if (!deleteGlobalCharConfirm?.char?.id) return;
          await deleteGlobalCharacterAction(deleteGlobalCharConfirm.char.id);
          setDeleteGlobalCharConfirm(null);
        }}
      />

      <DeleteEntityConfirmModal
        isOpen={!!deleteGlobalPlaceConfirm}
        title="ลบสถานที่จาก Global"
        warningText="⚠️ การกระทำนี้จะลบถาวรจากทุกโปรเจค!"
        subtitle="สถานที่จะถูกลบออกจากฐานข้อมูลหลัก"
        entityName={deleteGlobalPlaceConfirm?.place?.name || ""}
        entityMeta={deleteGlobalPlaceConfirm?.place?.type || "ไม่ระบุประเภท"}
        imageSrc={deleteGlobalPlaceConfirm?.place?.cover}
        fallbackIcon={<MapPin size={20} className="text-red-400" />}
        inputValue={deleteGlobalPlaceConfirm?.inputValue || ""}
        onInputChange={(value) =>
          setDeleteGlobalPlaceConfirm((prev) => ({ ...(prev || {}), inputValue: value }))
        }
        promptLabel="พิมพ์ชื่อสถานที่เพื่อยืนยัน:"
        onCancel={() => setDeleteGlobalPlaceConfirm(null)}
        onConfirm={async () => {
          if (!deleteGlobalPlaceConfirm?.place?.id) return;
          await deleteGlobalPlaceAction(deleteGlobalPlaceConfirm.place.id);
          setDeleteGlobalPlaceConfirm(null);
        }}
      />

      <DeleteEntityConfirmModal
        isOpen={!!deleteProjectPlaceConfirm}
        title="ลบสถานที่จากโปรเจค"
        warningText="⚠️ ไม่มีสำเนาใน Global - จะลบถาวร!"
        subtitle="การกระทำนี้ไม่สามารถย้อนกลับได้"
        entityName={deleteProjectPlaceConfirm?.place?.name || ""}
        entityMeta={deleteProjectPlaceConfirm?.place?.type || "ไม่ระบุประเภท"}
        imageSrc={deleteProjectPlaceConfirm?.place?.cover}
        fallbackIcon={<MapPin size={20} className="text-red-400" />}
        inputValue={deleteProjectPlaceConfirm?.inputValue || ""}
        onInputChange={(value) =>
          setDeleteProjectPlaceConfirm((prev) => ({ ...(prev || {}), inputValue: value }))
        }
        promptLabel="พิมพ์ชื่อสถานที่เพื่อยืนยัน:"
        onCancel={() => setDeleteProjectPlaceConfirm(null)}
        onConfirm={async () => {
          if (!deleteProjectPlaceConfirm?.place?.id) return;
          await removePlaceFromProject(deleteProjectPlaceConfirm.place.id);
          setDeleteProjectPlaceConfirm(null);
        }}
      />


      {/* GLOBAL DELETE ITEM MODAL */}
      <DeleteGlobalItemModal
        isOpen={modals.active === 'deleteItem' && !!deleteModalTarget}
        target={deleteModalTarget}
        usageCount={deleteModalUsageCount}
        inputValue={deleteInputName}
        onInputChange={setDeleteInputName}
        onCancel={() => {
          setModals({ active: null, data: null });
          setDeleteInputName('');
        }}
        onConfirm={handleConfirmDeleteGlobal}
      />
      
      {/* === RESEARCH BROWSER MODAL (For /image slash command) === */}
      <ResearchBrowserModal
        isOpen={researchBrowserModal.isOpen}
        mode={researchBrowserModal.mode}
        onClose={() => setResearchBrowserModal({ isOpen: false, insertCallback: null, mode: 'insert' })}
        onSelectImage={(imagePayload, imageName, item) => {
          if (researchBrowserModal.insertCallback) {
            researchBrowserModal.insertCallback(imagePayload, imageName, item);
          }
          setResearchBrowserModal({ isOpen: false, insertCallback: null, mode: 'insert' });
        }}
      />
      
      {/* === SCENE ALCHEMY MODAL === */}
      <SceneAlchemyModal
        isOpen={alchemyModal.visible}
        onClose={() => setAlchemyModal({ visible: false, scene: null, chapterIdx: null, sceneIdx: null })}
        sceneData={alchemyModal.scene}
        characters={currentDoc?.characters || []}
        onSave={async (alchemySettings) => {
          // Save alchemy settings back to the scene
          if (currentDoc && alchemyModal.chapterIdx !== null && alchemyModal.sceneIdx !== null) {
            await updateDocumentById(currentDoc.id, (fullDoc) => {
              const updatedManuscript = [...(fullDoc.manuscript || [])];
              const chapter = updatedManuscript[alchemyModal.chapterIdx];
              if (!chapter?.scenes?.[alchemyModal.sceneIdx]) return fullDoc;

              chapter.scenes[alchemyModal.sceneIdx] = {
                ...chapter.scenes[alchemyModal.sceneIdx],
                ...alchemySettings,
              };

              return {
                ...fullDoc,
                manuscript: updatedManuscript,
                updatedAt: new Date().toISOString(),
              };
            });
          }
        }}
      />
      
      {/* === GLOBAL SEARCH MODAL (v11 - FTS5) === */}
      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectResult={async (result) => {
          // Navigate to the selected item
          const cat = result._category || result._source || result.type;
          if (cat === 'documents' || result.manuscript) {
            await openDocument(result);
          } else if (cat === 'characters') {
            setActiveTab('characters');
            setModals({ active: 'editChar', data: result });
          } else if (cat === 'places') {
            setActiveTab('places');
            setModals({ active: 'editPlace', data: result });
          } else if (cat === 'research') {
            setActiveTab('research');
            if (result.path) {
              ipcRenderer.invoke('shell:open', result.path);
            }
          }
        }}
      />
    </div>
  );
};

// NOTE: NavItem, FormatBtn, NewFolderModal, NewTagModal have been extracted to ./components/ui/

export default App;

