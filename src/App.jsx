import React, { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import TiptapEditor from './components/TiptapEditor';
import { RenameTagModal, TagInputWithAutocomplete, IdeaFormModal } from './components/TagInput';
// === ZUSTAND STORES (Phase 2) ===
import { useSettingsStore, useUIStore, useBinderStore, useCharacterStore, usePlaceStore, useDocumentStore, useVaultStore } from './stores';
// === CUSTOM HOOKS (Phase 6) ===
import { useModifierKeys, useAutoSave, useKeyboardShortcuts, useVaultIO } from './hooks';
// === VOCABULARY DATA (Separated for lazy loading) ===
import { getAllWordCategories, getAftermathTags, VOCABULARY_DATABASE, CATEGORY_DEFINITIONS } from './data/vocabularyData';
// === VOCABULARY MANAGER COMPONENT ===
import VocabularyManager from './components/VocabularyManager';
import CharacterProfileModal from './components/CharacterProfileModal';
import ExportOptionsModal from './components/ExportOptionsModal';
import PlaceProfileModal from './components/PlaceProfileModal';
import SceneAlchemyModal from './components/SceneAlchemyModal';

// === UTILS ===
import { convertHtmlToMarkdown } from './utils/markdownConverter';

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
  NewFolderModal,
  NewTagModal,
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
  Clipboard, CheckCircle2, AlertCircle, Info, ChevronDown, ShieldCheck, Map,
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
    homeViewMode, setHomeViewMode,
    gridScale, setGridScale,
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
    setDbCharacters,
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
    setDbPlaces,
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
    isEditingTitle,
    editingTitleValue,
    setEditingTitle,
    setEditingTitleValue,
  } = useDocumentStore();

  const {
    dbLibrary,
    setDbLibrary,
    dbAtlas,
    setDbAtlas,
    dbIdeas,
    setDbIdeas,
    dbResearch,
    setDbResearch,
    dbDocuments,
    setDbDocuments,
    dbCanvases,
    setDbCanvases,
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
  const [iconSubmenuOpen, setIconSubmenuOpen] = useState(false); // For Icon Picker submenu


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

  // Reset icon submenu when context menu closes
  useEffect(() => {
    if (!contextMenu.visible) {
      setIconSubmenuOpen(false);
    }
  }, [contextMenu.visible]);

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
    currentDoc,
    selectedScene,
    getManuscript,
    setCurrentDoc,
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
    setDbDocuments,
    setDbCharacters,
    setDbTags,
    setDbLibrary,
    setDbIdeas,
    setDbPlaces,
    setDbResearch,
    setDbAtlas,
    setDbCanvases,
    currentDoc,
    setCurrentDoc,
    flushPendingSave,
    setContentSilent,
    setHasUnsavedChanges,
    setLastSavedContent,
    setSelectedScene,
    setSelectedChapter,
    setActiveTab,
    closeModals,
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
  
  const selectChapter = async (chapterIdx) => {
    if (
      currentDoc &&
      selectedScene &&
      contentRef.current !== lastSavedContentRef.current
    ) {
      await flushPendingSave();
    }
    setSelectedChapter(chapterIdx);
    setSelectedScene(null);
    setViewMode('document'); // Switch to document view
  };
  
  const selectScene = async (chapterIdx, sceneIdx) => {
    if (
      currentDoc &&
      selectedScene &&
      contentRef.current !== lastSavedContentRef.current
    ) {
      await flushPendingSave();
    }
    const manuscript = getManuscript();
    const scene = manuscript[chapterIdx]?.scenes?.[sceneIdx];
    if (scene) {
      setSelectedChapter(null);
      setSelectedScene({ chapterIdx, sceneIdx });
      setContentSilent(scene.content || '');
      setHasUnsavedChanges(false);
      setViewMode('document'); // Switch to document view
    }
  };
  
  // Special function for Canvas navigation - handles everything atomically
  // This bypasses the async state issue by using the loaded doc directly
  const navigateToSceneFromCanvas = async (docId, chapterIdx, sceneIdx) => {
    try {
      console.log('🎯 Canvas navigation:', { docId, chapterIdx, sceneIdx });
      
      // Load the document from vault
      const fullDoc = await getFullVaultItem('documents', docId);
      
      if (!fullDoc) {
        console.error('Document not found:', docId);
        return false;
      }
      
      // Set the document
      setCurrentDoc(fullDoc);
      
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
  
  const updateSceneContent = (newContent) => {
    if (!selectedScene) return;
    const manuscript = [...getManuscript()];
    const { chapterIdx, sceneIdx } = selectedScene;
    if (manuscript[chapterIdx]?.scenes?.[sceneIdx]) {
      manuscript[chapterIdx].scenes[sceneIdx].content = newContent;
      // Don't await here - will be saved on explicit save
      setCurrentDoc(prev => ({ ...prev, manuscript }));
    }
  };
  
  // Save current scene content to manuscript
  const saveSceneContent = async () => {
    if (!selectedScene || !currentDoc) return;
    await updateSceneMetadata(
      selectedScene.chapterIdx,
      selectedScene.sceneIdx,
      { content }
    );
  };
  
  const updateSceneLabel = async (chapterIdx, sceneIdx, label) => {
    await updateSceneMetadata(chapterIdx, sceneIdx, { label });
  };
  
  const updateSceneStatus = async (chapterIdx, sceneIdx, status) => {
    await updateSceneMetadata(chapterIdx, sceneIdx, { status });
  };

  const handleTabSwitch = async (newTab) => {
    if (activeTab === 'writing' && newTab !== 'writing' && currentDoc) {
      await flushPendingSave();

      // Auto-close document (Hides Writer tab)
      setCurrentDoc(null);
      setSelectedScene(null);
      setSelectedChapter(null);
      setContentSilent('');
      setHasUnsavedChanges(false);
      setLastSavedContent("");
    }
    
    // Switch Tab AFTER Save
    setActiveTab(newTab);
    // Check specific logic for Tags tab (clear path)
    if (newTab === 'tags') setTagPath([]);
    
    // Check if going to Home -> ensure currentDoc is cleared and refresh data
    if (newTab === 'home') {
        setCurrentDoc(null);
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
  
  // Helper: Generate Atmosphere Dossier from Places data
  const generateAtmosphereDossier = (projectDoc) => {
    if (!projectDoc?.places || projectDoc.places.length === 0) return '';
    
    let dossier = `# 🌫️ ATMOSPHERE INJECTION\n\n`;
    
    projectDoc.places.forEach(place => {
      // Get atmosphere data (handle both flat and nested structure)
      const lighting = place.lighting || place.atmosphere?.lighting;
      const scent = place.scent || place.atmosphere?.scent;
      const sound = place.sound || place.atmosphere?.soundscape || place.atmosphere?.sound;
      const temperature = place.temperature || place.atmosphere?.temperature;
      const type = place.type;
      const layout = place.layout || place.layoutNote;
      const accessibility = place.accessibility;
      
      // Hidden features
      const privacy = place.privacy || place.hiddenFeatures?.privacyScore;
      const risk = place.risk || place.hiddenFeatures?.riskFactor;
      const props = place.props || place.hiddenFeatures?.props;
      const history = place.history || place.hiddenFeatures?.history;
      
      dossier += `## 📍 ${place.name}\n`;
      
      // Basic Info
      if (type) dossier += `- **Type:** ${type}\n`;
      if (accessibility) dossier += `- **Access:** ${accessibility}\n`;
      
      // Atmosphere Section
      dossier += `\n### Sensory Details\n`;
      if (lighting) dossier += `- **🔦 Lighting:** ${lighting}\n`;
      if (scent) dossier += `- **👃 Scent:** ${scent}\n`;
      if (sound) dossier += `- **🔊 Sound:** ${sound}\n`;
      if (temperature) dossier += `- **🌡️ Temperature:** ${temperature}\n`;
      
      // Layout
      if (layout) {
        dossier += `\n### Physical Layout\n`;
        dossier += `${layout}\n`;
      }
      
      // Hidden Features (for mature content)
      const hasHiddenFeatures = privacy || risk || (props && props.length > 0) || history;
      if (hasHiddenFeatures) {
        dossier += `\n### Hidden Features\n`;
        if (privacy) dossier += `- **Privacy Score:** ${privacy}/5\n`;
        if (risk && risk !== 'None') dossier += `- **Risk Factor:** ${risk}\n`;
        if (props && props.length > 0) {
          const propsArr = Array.isArray(props) ? props : props.split(',').map(s => s.trim());
          dossier += `- **Props Available:** ${propsArr.join(', ')}\n`;
        }
        if (history) dossier += `- **Memory/History:** ${history}\n`;
      }
      
      dossier += '\n';
    });
    
    return dossier;
  };

  // Helper: Generate Alchemy Settings for current scene (AI Prompt Engineering)
  const generateAlchemyDossier = (sceneData, projectDoc) => {
    if (!sceneData) return '';
    
    // Default values if not set
    const tone = sceneData.toneMode || 'hybrid';
    const intensity = sceneData.intensity || 3;
    const pov = sceneData.pov || 'third';
    const povCharId = sceneData.povCharacter;
    const focus = sceneData.narrativeFocus || 'sensory';
    const monologue = sceneData.internalMonologue || 'medium';
    
    // Find POV character name
    let povCharName = '';
    if (pov === 'first' && povCharId && projectDoc?.characters) {
      const char = projectDoc.characters.find(c => c.id === povCharId);
      povCharName = char?.name || 'Unknown';
    }
    
    let dossier = `# 🧪 ALCHEMY SETTINGS (AI Instructions)\n\n`;
    
    // Tone Mode
    const toneLabels = {
      gold: 'GOLD (Poetic, Romantic, Elegant)',
      iron: 'IRON (Raw, Explicit, Visceral)',
      hybrid: 'HYBRID (Balanced Mix)'
    };
    dossier += `- **Tone Mode:** ${toneLabels[tone] || tone}\n`;
    
    // Intensity
    const intensityLabels = ['', 'Mild', 'Moderate', 'Intense', 'Extreme', 'Brutal'];
    dossier += `- **Intensity:** ${intensity}/5 (${intensityLabels[intensity] || 'Moderate'})\n`;
    
    // POV
    const povLabels = {
      first: `First Person${povCharName ? ` (${povCharName}'s View)` : ''}`,
      third: 'Third Person Limited',
      omniscient: 'Third Person Omniscient'
    };
    dossier += `- **POV:** ${povLabels[pov] || pov}\n`;
    
    // Narrative Focus
    const focusLabels = {
      sensory: 'Sensory (Sight, Sound, Smell, Touch, Taste)',
      psychological: 'Psychological (Thoughts, Emotions, Internal Conflict)',
      action: 'Action (Movement, Speed, Intensity)'
    };
    dossier += `- **Focus:** ${focusLabels[focus] || focus}\n`;
    
    // Internal Monologue
    const monoLabels = {
      low: 'LOW (Minimal internal thoughts, action-focused)',
      medium: 'MEDIUM (Balanced thoughts and action)',
      high: 'HIGH (Heavy internal monologue, stream of consciousness)'
    };
    dossier += `- **Internal Voice:** ${monoLabels[monologue] || monologue}\n`;
    
    dossier += '\n';
    return dossier;
  };

  // Helper: Cleanly format character data (No ghost fields)
  const generateCharacterDossier = (projectDoc) => {
    if (!projectDoc?.characters || projectDoc.characters.length === 0) return '';

    let dossier = `# 👥 CAST DOSSIER\n`;
    
    projectDoc.characters.forEach(char => {
      dossier += `## ${char.name} ${char.aliases ? `(${char.aliases})` : ''}\n`;
      
      // Fields mapping (Label -> Key)
      const fields = [
        { label: 'Role', key: 'role' },
        { label: 'Age', key: 'age' },
        { label: 'Gender', key: 'gender' },
        { label: 'Appearance', key: 'appearance' },
        { label: 'Voice', key: 'voice' },
        { label: 'Scent', key: 'scent' },
        { label: 'Desire', key: 'desire' },
        { label: 'Wound', key: 'wound' },
        { label: 'Libido', key: 'libido' },
        { label: 'Orientation', key: 'orientation' },
        { label: 'Kinks', key: 'kinks', isArray: true },
        { label: 'Limits', key: 'limits', isArray: true },
        { label: 'Arousal Signs', key: 'arousal' },
        { label: 'Defense', key: 'defense' }
      ];

      fields.forEach(f => {
        let val = char[f.key];
        
        // Handle Array/List normalization
        if (f.isArray && Array.isArray(val)) val = val.join(', ');
        
        // Ghost Field Check: Only print if value exists and is not whitespace
        if (val && typeof val === 'string' && val.trim() !== '' && val !== 'undefined') {
          dossier += `- **${f.label}:** ${val.trim()}\n`;
        }
      });
      
      // Relationships special handling
      if (char.relationships && char.relationships.length > 0) {
         let relText = '';
         if (typeof char.relationships === 'string') {
             relText = char.relationships;
         } else {
             relText = JSON.stringify(char.relationships);
         }
         if(relText.trim() !== '' && relText !== '[]') {
           dossier += `- **Relationships:** ${relText}\n`;
         }
      }

      dossier += '\n'; // Spacer between chars
    });

    return dossier;
  };

  // Helper: Extract Start-Line Metadata (e.g. [Time: 08:00])
  const extractMetadata = (mdContent) => {
    if (!mdContent) return '';
    const firstLine = mdContent.split('\n')[0].trim();
    
    // Allow for markdown formatting (remove bold/italic markers for check)
    const checkLine = firstLine.replace(/^[\*\-\_`># ]+/, '');
    
    if (checkLine.startsWith('[') && checkLine.includes(']')) {
       return `> **Metadata:** ${checkLine}\n\n`;
    }
    return '';
  };

  // Main Execution Function
  const executeExport = async (mode) => {
    const timestamp = new Date().toISOString().split('T')[0];
    let filename = '';
    let bundle = '';
    
    // 1. HEADER & CHARACTER DATA
    if (mode === 'focus') {
       // --- MODE 1: FOCUS BEAM ---
       const sceneTitle = selectedScene 
          ? currentDoc?.manuscript?.[selectedScene.chapterIdx]?.scenes?.[selectedScene.sceneIdx]?.title 
          : 'Untitled Scene';
          
       filename = `FocusBeam_${(currentDoc?.title || 'Project').replace(/\s+/g, '_')}_${timestamp}.md`;
       
       bundle += `---\n`;
       bundle += `Project: ${currentDoc?.title || 'Unknown'}\n`;
       bundle += `Scene: ${sceneTitle}\n`;
       bundle += `Export Type: Focus Beam (Current Scene Only)\n`;
       bundle += `Date: ${timestamp}\n`;
       bundle += `---\n\n`;
       
       // Cast Dossier (Specific to this project)
       bundle += generateCharacterDossier(currentDoc);
       
       // Atmosphere Dossier (Places with sensory details)
       bundle += generateAtmosphereDossier(currentDoc);
       
       // Alchemy Settings (Scene-specific AI instructions)
       const currentSceneData = selectedScene 
         ? currentDoc?.manuscript?.[selectedScene.chapterIdx]?.scenes?.[selectedScene.sceneIdx]
         : null;
       bundle += generateAlchemyDossier(currentSceneData, currentDoc);
       
       bundle += `---\n\n`;
       
       bundle += `# 📄 SCENE CONTENT\n\n`;
       
       // Convert Content
       const mdContent = convertHtmlToMarkdown(content);
       
       // Metadata Check
       bundle += extractMetadata(mdContent);
       
       // The Content
       bundle += mdContent;

    } else {
       // --- MODE 2: GRAND NARRATIVE ---
       filename = `GrandNarrative_${(currentDoc?.title || 'Project').replace(/\s+/g, '_')}_${timestamp}.md`;
       
       bundle += `# 📚 PROJECT ARCHIVE: ${currentDoc?.title || 'Untitled'}\n`;
       bundle += `Generated by Raven Studio on ${timestamp}\n\n`;
       bundle += `---\n\n`;
       
       // Master Cast List
       bundle += generateCharacterDossier(currentDoc);
       
       // World Setting (Atmosphere from Places)
       bundle += generateAtmosphereDossier(currentDoc);
       
       bundle += `---\n\n`;
       bundle += `# 📖 STORY CONTENT\n\n`;
       
       // Loop Manuscript
       const manuscript = getManuscript();
       manuscript.forEach((chapter, cIdx) => {
          bundle += `## 📁 CHAPTER ${cIdx + 1}: ${chapter.title || 'Untitled'}\n\n`;
          
          if (chapter.scenes && chapter.scenes.length > 0) {
            chapter.scenes.forEach((scene, sIdx) => {
               bundle += `### 📝 SCENE ${cIdx + 1}.${sIdx + 1}: ${scene.title || 'Untitled'}\n`;
               
               // Markdown Conversion
               const sceneMd = convertHtmlToMarkdown(scene.content || '');
               
               // Metadata extraction from scene content
               const meta = extractMetadata(sceneMd);
               if (meta) bundle += meta;
               else if (scene.synopsis) bundle += `> **Synopsis:** ${scene.synopsis}\n\n`;
               
               bundle += `\n${sceneMd || '(No Content)'}\n\n`;
               bundle += `---\n\n`;
            });
          } else {
            bundle += `_(Empty Chapter)_\n\n`;
          }
       });
    }

    // Execute Save
    try {
        await exportVaultData(filename, bundle);
        alert(`Export Dossier Complete: ${filename}`);
        closeModals();
    } catch (err) {
        console.error("Export Failed", err);
        alert("Export Failed: " + err.message);
    }
  };

  // Open Export Modal
  const handleExport = () => {
    setModals({ active: 'exportOptions', data: null });
  };

  const insertText = (text) => {
    if (editorRef) {
        editorRef.chain().focus().insertContent(" " + text).run();
    }
  };

  // Save notification state
  const [saveStatus, setSaveStatus] = useState(null); // 'saving' | 'success' | 'error' | null

  // Save current document function
  const saveCurrentDoc = async () => {
    if (!currentDoc) return;
    setSaveStatus('saving');
    try {
      const hasSelectedScene =
        selectedScene &&
        currentDoc?.manuscript?.[selectedScene.chapterIdx]?.scenes?.[selectedScene.sceneIdx];

      if (hasSelectedScene) {
        const { chapterIdx, sceneIdx } = selectedScene;
        await updateDocumentById(currentDoc.id, (fullDoc) => {
          const manuscript = [...(fullDoc.manuscript || [])];
          if (manuscript[chapterIdx]?.scenes?.[sceneIdx]) {
            manuscript[chapterIdx].scenes[sceneIdx] = {
              ...manuscript[chapterIdx].scenes[sceneIdx],
              content,
            };
          }

          return {
            ...fullDoc,
            manuscript,
            updatedAt: new Date().toISOString(),
          };
        });
        setLastSavedContent(content);
      } else {
        await updateDocumentById(currentDoc.id, (fullDoc) => ({
          ...fullDoc,
          content,
          updatedAt: new Date().toISOString(),
        }));
        setLastSavedContent(content);
      }
      setHasUnsavedChanges(false);
      setSaveStatus('success');
      setTimeout(() => setSaveStatus(null), 2000);
    } catch (err) {
      console.error('Save failed:', err);
      setSaveStatus('error');
      setTimeout(() => setSaveStatus(null), 3000);
    }
  };

  // --- FILE MANAGER LOGIC ---

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = async (e) => {
      if (activeTab !== 'home') return;
      
      // Select All (Ctrl+A)
      if (e.ctrlKey && e.key === 'a') {
        e.preventDefault();
        const info = getVisibleDocs();
        setSelection(info.map(d => d.id));
      }

      // Cut (Ctrl+X)
      if (e.ctrlKey && e.key === 'x') {
        if (selection.length === 0) return;
        setClipboard({ op: 'cut', items: [...selection] });
      }

      // Paste (Ctrl+V)
      if (e.ctrlKey && e.key === 'v') {
        if (clipboard.items.length === 0 || !clipboard.op) return;
        const targetParentId = currentPath.length > 0 ? currentPath[currentPath.length - 1].id : null;

        for (const itemId of clipboard.items) {
          await updateDocumentById(itemId, (fullDoc) => ({
            ...fullDoc,
            parentId: targetParentId,
            updatedAt: new Date().toISOString(),
          }));
        }

        setClipboard({ op: null, items: [] });
        setSelection([]);
        await loadVault();
      }

      // Delete (Del or Shift+Del)
      if (e.key === 'Delete') {
         if (selection.length === 0) return;
         
         const isPerm = e.shiftKey;
         if (await ipcRenderer.invoke('dialog:confirm', { message: isPerm ? `Permanently delete ${selection.length} items?` : `Move ${selection.length} items to Trash?` })) {
             for (const itemId of selection) {
                 if (isPerm) {
                      await deleteVaultItem('documents', itemId);
                  } else {
                      await updateDocumentById(itemId, (fullDoc) => ({
                        ...fullDoc,
                        isTrashed: true,
                        trashedAt: new Date().toISOString(),
                        originalParentId:
                          fullDoc.originalParentId !== undefined
                            ? fullDoc.originalParentId
                            : fullDoc.parentId ?? null,
                        parentId: 'trash',
                        updatedAt: new Date().toISOString(),
                      }));
                  }
             }
             setSelection([]);
             await loadVault();
         }
         // Restore focus after native confirm dialog
         ipcRenderer.invoke('window:focus');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, selection, clipboard, currentPath, updateDocumentById, deleteVaultItem, loadVault]);

  // Helper to get visible docs based on path
  const getVisibleDocs = () => {
      const currentId = currentPath.length > 0 ? currentPath[currentPath.length - 1].id : null;
      return dbDocuments.filter(d => {
          if (d.isTrashed || d.isTrashed === 'true') return false;
          // Loose equality for null/undefined check if needed, but safe to be strict if we manage well
          return d.parentId === currentId || (!d.parentId && currentId === null);
      });
  };

  // --- EDITOR TOOLBAR LOGIC (TIPTAP) ---
  const [editorRef, setEditorRef] = useState(null);

  // Handle /page slash command - create sub-document
  useEffect(() => {
    const handleCreateSubpage = async () => {
      if (!currentDoc) return;
      
      const newPageId = crypto.randomUUID();
      const newPage = {
        id: newPageId,
        title: 'Untitled Page',
        content: '',
        type: 'document',
        parentId: currentDoc.id, // Child of current doc
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      
      await saveVaultItem('documents', newPageId, newPage);
      await loadVault();
      
      // Insert link to the new page in the editor
      if (editorRef) {
        editorRef.chain().focus().insertContent(`📄 ${newPage.title} `).run();
      }
    };
    
    window.addEventListener('raven:create-subpage', handleCreateSubpage);
    return () => window.removeEventListener('raven:create-subpage', handleCreateSubpage);
  }, [currentDoc, editorRef]);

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
                  dbDocuments={dbDocuments}
                  dbTags={dbTags}
                  currentDoc={currentDoc}
                  currentPath={currentPath}
                  setCurrentPath={setCurrentPath}
                  selection={selection}
                  setSelection={setSelection}
                  clipboard={clipboard}
                  settings={settings}
                  homeViewMode={homeViewMode}
                  setHomeViewMode={setHomeViewMode}
                  gridScale={gridScale}
                  setGridScale={setGridScale}
                  setModals={setModals}
                  showContextMenu={showContextMenu}
                  getVisibleDocs={getVisibleDocs}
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
                  currentDoc={currentDoc}
                  setCurrentDoc={setCurrentDoc}
                  loadVault={loadVault}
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
                  // Document state
                  currentDoc={currentDoc}
                  setCurrentDoc={setCurrentDoc}
                  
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
                  handleExport={handleExport}
                  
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
                  setAlchemyModal={setAlchemyModal}
                  
                // Project trash functions
                deleteResearchFile={deleteResearchFile}
                insertResearchImage={insertResearchImage}
                updateDocumentById={updateDocumentById}
                  
                  // Misc
                  ipcRenderer={ipcRenderer}
                  settings={settings}
                  setActiveTab={setActiveTab}
                  hasUnsavedChanges={hasUnsavedChanges}
                  setHasUnsavedChanges={setHasUnsavedChanges}
                  saveCurrentDoc={saveCurrentDoc}
                  saveStatus={saveStatus}
                  isIncognito={isIncognito}
                  toggleIncognito={toggleIncognito}
                  setResearchBrowserModal={setResearchBrowserModal}
                />
              )}
            
            {/* Writer Tab - No Project Selected */}
            {activeTab === 'writing' && !currentDoc && (
              <div className="max-w-2xl mx-auto py-20 text-center animate-in fade-in">
                <div className="mb-8">
                  <Layers size={80} className="mx-auto text-gray-700 mb-6"/>
                  <h2 className="text-3xl font-black text-white italic uppercase tracking-tighter mb-3">Select a Project</h2>
                  <p className="text-gray-500 text-sm">Choose a document from the Home tab to start writing.</p>
                  <p className="text-gray-600 text-xs mt-2">Each document is a separate project with its own manuscript, characters, places, and notes.</p>
                </div>
                <button 
                  onClick={() => setActiveTab('home')}
                  className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-xl text-sm uppercase tracking-wider transition-all"
                >
                  <Home size={16} className="inline mr-2"/> Go to Home
                </button>
              </div>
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

      {/* BINDER CONTEXT MENU */}
      {binderContextMenu.visible && (
        <div 
          className="fixed z-[200] bg-[#0d0d0d] border border-[#2a2a2a] rounded-xl shadow-2xl shadow-black/80 py-1 min-w-[160px] animate-in fade-in zoom-in duration-150"
          style={{ left: binderContextMenu.x, top: binderContextMenu.y }}
          onClick={() => hideBinderContextMenu()}
        >
          {binderContextMenu.type === 'manuscript' && (
            <>
              <button 
                onClick={() => addChapter()}
                className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-indigo-600 hover:text-white flex items-center gap-2 transition-colors"
              >
                <Plus size={14}/> Add Chapter
              </button>
            </>
          )}
          
          {binderContextMenu.type === 'chapter' && (
            <>
              <button 
                onClick={() => addScene(binderContextMenu.chapterIdx)}
                className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-indigo-600 hover:text-white flex items-center gap-2 transition-colors"
              >
                <Plus size={14}/> Add Scene
              </button>
              <button 
                onClick={() => {
                  const manuscript = getManuscript();
                  setRenameValue(manuscript[binderContextMenu.chapterIdx]?.title || '');
                  setIsRenamingBinder({ type: 'chapter', chapterIdx: binderContextMenu.chapterIdx });
                }}
                className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-indigo-600 hover:text-white flex items-center gap-2 transition-colors"
              >
                <Edit3 size={14}/> Rename
              </button>
              <div className="my-1 border-t border-white/10"></div>
              <button 
                onClick={() => deleteChapter(binderContextMenu.chapterIdx)}
                className="w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-red-600 hover:text-white flex items-center gap-2 transition-colors"
              >
                <Trash2 size={14}/> Delete Chapter
              </button>
            </>
          )}
          
          {binderContextMenu.type === 'scene' && (
            <>
              <button 
                onClick={() => selectScene(binderContextMenu.chapterIdx, binderContextMenu.sceneIdx)}
                className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-indigo-600 hover:text-white flex items-center gap-2 transition-colors"
              >
                <FileText size={14}/> Open Scene
              </button>
              <button 
                onClick={() => {
                  const manuscript = getManuscript();
                  setRenameValue(manuscript[binderContextMenu.chapterIdx]?.scenes?.[binderContextMenu.sceneIdx]?.title || '');
                  setIsRenamingBinder({ type: 'scene', chapterIdx: binderContextMenu.chapterIdx, sceneIdx: binderContextMenu.sceneIdx });
                }}
                className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-indigo-600 hover:text-white flex items-center gap-2 transition-colors"
              >
                <Edit3 size={14}/> Rename
              </button>
              <button 
                onClick={() => addScene(binderContextMenu.chapterIdx)}
                className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:bg-indigo-600 hover:text-white flex items-center gap-2 transition-colors"
              >
                <Plus size={14}/> Add Scene Below
              </button>
              <div className="my-1 border-t border-white/10"></div>
              <button 
                onClick={() => deleteScene(binderContextMenu.chapterIdx, binderContextMenu.sceneIdx)}
                className="w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-red-600 hover:text-white flex items-center gap-2 transition-colors"
              >
                <Trash2 size={14}/> Delete Scene
              </button>
            </>
          )}
        </div>
      )}
      
      {/* Click outside to close binder context menu */}
      {binderContextMenu.visible && (
        <div 
          className="fixed inset-0 z-[199]" 
          onClick={() => hideBinderContextMenu()}
        />
      )}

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

      {/* --- RE-USABLE MODAL SYSTEM (RE-IMPLEMENTED ALL POPUPS) --- */}
      {modals.active && (
        <div className="fixed inset-0 bg-black/98 backdrop-blur-md z-[100] flex items-center justify-center p-6 animate-in fade-in duration-500">
          <div className="bg-[#0d0d0d] border border-white/10 max-w-2xl w-full rounded-[4rem] p-12 shadow-2xl relative overflow-hidden shadow-[0_0_100px_rgba(0,0,0,1)]">
            <div className="absolute -top-40 -right-40 w-80 h-80 bg-indigo-600/10 blur-[120px] pointer-events-none"></div>
            <button onClick={closeModals} className="absolute top-12 right-12 text-gray-600 hover:text-white transition-colors z-20"><EyeOff size={32}/></button>
            <h2 className="text-5xl font-black italic mb-12 border-b border-white/5 pb-8 text-white tracking-tighter uppercase flex items-center gap-5">
               {String(modals.active).replace(/([A-Z])/g, ' $1').trim()}
            </h2>
            
            <div className="max-h-[60vh] overflow-y-auto custom-scrollbar pr-6">

              {/* editChar / addChar (Refactored to CharacterProfileModal) */}
              {(modals.active === 'editChar' || modals.active === 'addChar') && (
                <CharacterProfileModal 
                    initialData={modals.data}
                    onClose={closeModals}
                    onSave={async (data) => {
                        const saveData = {
                          // Ensure ID exists
                          id: data.id || modals.data?.id, 
                          ...data
                        };
                        await saveToVault('characters', saveData);
                        loadVault();
                        closeModals();
                    }}
                />
              )}

              {/* exportOptions (Raven Dossier Protocol) */}
              {modals.active === 'exportOptions' && (
                <ExportOptionsModal 
                  onClose={closeModals}
                  onExport={executeExport}
                />
              )}


               {/* addIdea / editIdea */}
               {(modals.active === 'addIdea' || modals.active === 'editIdea') && (
                 <IdeaFormModal
                   idea={modals.data}
                   allTags={dbTags}
                   onClose={closeModals}
                   onCreateTag={async (tagData) => {
                     // Create new tag and add to database
                     const newTag = {
                       id: 'tag_' + Date.now(),
                       ...tagData,
                       createdAt: new Date().toISOString(),
                     };
                     await saveToVault('tags', newTag);
                     setDbTags([...dbTags, newTag]);
                     return newTag;
                   }}
                   onSubmit={async (data) => {
                     await saveToVault('ideas', data);
                     loadVault();
                     closeModals();
                   }}
                 />
               )}

               {/* addPlace / editPlace */}
               {/* addPlace / editPlace */}
               {(modals.active === 'addPlace' || modals.active === 'editPlace') && (
                 <PlaceProfileModal 
                    initialData={modals.data}
                    onClose={closeModals}
                    onSave={async (data) => {
                        const projectId = modals.data?.projectId || null;
                        const isProjectPlace = !!projectId;
                        
                        const saveData = {
                          // ID logic: Use existing ID or generate new unique one
                          id: data.id || modals.data?.id || 'place_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
                          ...data,
                          projectId: projectId,
                          updatedAt: new Date().toISOString()
                        };
                        
                        if (isProjectPlace) {
                          // PROJECT-SPECIFIC PLACE: Save only to currentDoc.places (not to Global)
                          if (currentDoc && currentDoc.id === projectId) {
                            await updateDocumentById(projectId, (fullDoc) => {
                              const places = fullDoc.places || [];
                              const idx = places.findIndex((p) => p.id === saveData.id);
                              const newPlaces =
                                idx === -1
                                  ? [...places, saveData]
                                  : places.map((p, i) => (i === idx ? saveData : p));

                              return {
                                ...fullDoc,
                                places: newPlaces,
                                updatedAt: new Date().toISOString(),
                              };
                            });
                          }
                        } else {
                          // GLOBAL PLACE: Save to Global database
                          await saveToVault('places', saveData);
                        }

                        // Force a reload of the vault to see changes immediately
                        loadVault();
                        setQuickViewPlace(null); // Close any open quick view
                        closeModals();
                    }}
                 />
               )}

               {/* addResearch / editResearch */}
               {(modals.active === 'addResearch' || modals.active === 'editResearch') && (
                <form onSubmit={async (e) => {
                    e.preventDefault();
                    const fd = new FormData(e.target);
                    const data = {
                         id: modals.data?.id || 'res_' + Date.now(),
                         title: fd.get('title'),
                         link: fd.get('link'),
                         type: fd.get('type'),
                         createdAt: new Date().toISOString()
                     };
                     await saveToVault('research', data);
                     loadVault();
                     closeModals();
                 }} className="space-y-8 animate-in slide-in-from-bottom-4">
                   <div><label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Title / Topic</label><input name="title" defaultValue={modals.data?.title} className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-blue-600 shadow-inner text-lg font-black" required /></div>
                   <div className="grid grid-cols-2 gap-6">
                      <div><label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Link / Source URL</label><input name="link" defaultValue={modals.data?.link} className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-blue-600 shadow-inner text-sm font-mono" /></div>
                      <div><label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Type</label><select name="type" defaultValue={modals.data?.type || 'Article'} className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-blue-600 shadow-inner text-sm font-bold"><option>Article</option><option>Video</option><option>Image</option><option>Other</option></select></div>
                   </div>
                   <button type="submit" className="w-full bg-blue-600 text-white font-black py-5 rounded-[2.5rem] shadow-2xl uppercase tracking-widest text-lg">Save Source</button>
                 </form>
               )}

               {/* addDoc */}
               {modals.active === 'addDoc' && (
                 <form onSubmit={(e) => {
                     e.preventDefault();
                     const fd = new FormData(e.target);
                     const data = {
                         id: 'doc_' + Date.now(),
                         title: fd.get('title'),
                         desc: fd.get('desc'),
                         tags: ['General'] // Default tag for now
                     };
                     saveToVault('archive', data);
                     loadVault();
                     closeModals();
                 }} className="space-y-10 animate-in slide-in-from-bottom-4">
                   <div><label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Knowledge Document Title</label><input name="title" type="text" placeholder="Artifact Name" className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-purple-600 shadow-inner text-lg font-black" required /></div>
                   <div><label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Abstract Content</label><textarea name="desc" className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-purple-600 h-60 resize-none shadow-inner text-lg italic" /></div>
                   <button type="submit" className="w-full bg-purple-600 text-white font-black py-7 rounded-[2.5rem] shadow-2xl shadow-purple-900/40 uppercase tracking-widest text-xl">Archive Document</button>
                 </form>
               )}

              {/* editPose / addPose */}
              {(modals.active === 'editPose' || modals.active === 'addPose') && (
                <form onSubmit={(e) => {
                     e.preventDefault();
                     const fd = new FormData(e.target);
                     const data = {
                         id: modals.data?.id,
                         name: fd.get('name'),
                         target: fd.get('target'),
                         desc: fd.get('desc'),
                         icon: fd.get('icon') || '✨',
                         category: fd.get('category')
                     };
                     saveToVault('atlas', data);
                }} className="space-y-10 animate-in slide-in-from-bottom-4">
                  <div className="grid grid-cols-2 gap-10">
                    <div><label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Pose Identity</label><input name="name" type="text" defaultValue={modals.data?.name || ''} className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-lg font-black" required /></div>
                    <div><label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Target Area</label><input name="target" type="text" defaultValue={modals.data?.target || ''} className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-lg font-black" /></div>
                  </div>
                   <div className="grid grid-cols-2 gap-10">
                      <div><label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Icon (Emoji)</label><input name="icon" type="text" defaultValue={modals.data?.icon || '🧘'} className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-2xl font-black text-center" /></div>
                      <div>
                          <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Category</label>
                          <select name="category" defaultValue={modals.data?.category || 'standing'} className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-lg font-black uppercase">
                              <option value="standing">STANDING</option>
                              <option value="sitting">SITTING</option>
                              <option value="laying_down">LAYING DOWN</option>
                          </select>
                      </div>
                   </div>
                  <div><label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Mechanics & Physics</label><textarea name="desc" defaultValue={modals.data?.desc || ''} className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-indigo-600 h-52 resize-none shadow-inner text-lg italic" /></div>
                  <button type="submit" className="w-full bg-indigo-600 text-white font-black py-7 rounded-[2.5rem] shadow-2xl shadow-indigo-900/40 uppercase tracking-widest text-xl">Save Physical Artifact</button>
                </form>
              )}

              {/* timelineConfig */}
              {modals.active === 'timelineConfig' && (
                <div className="space-y-12 animate-in slide-in-from-bottom-4">
                   <div className="p-12 bg-black/50 border border-white/5 rounded-[3.5rem] relative overflow-hidden shadow-inner">
                      <div className="absolute top-0 right-0 p-8 opacity-5"><GitGraph size={150}/></div>
                      <h4 className="text-[11px] font-black mb-10 text-indigo-400 uppercase tracking-[0.4em]">Power Dynamics Graph Simulation</h4>
                      <div className="h-10 w-full bg-[#111] rounded-full overflow-hidden border border-white/10 p-2 shadow-inner">
                         <div className="h-full bg-gradient-to-r from-red-600 via-indigo-600 to-indigo-900 rounded-full shadow-[0_0_35px_indigo]" style={{width: '72%'}}></div>
                      </div>
                      <div className="flex justify-between text-[12px] mt-8 font-black uppercase text-gray-500 tracking-[0.2em] px-4"><span>SUB STATUS: MAY</span><span>DOM STATUS: BOSS</span></div>
                   </div>
                   <div className="grid grid-cols-2 gap-8">
                      <button onClick={closeModals} className="py-7 bg-[#111] border border-white/5 rounded-[3rem] text-[12px] font-black uppercase text-white hover:bg-white hover:text-black transition-all shadow-2xl">Insert Milestone</button>
                      <button onClick={closeModals} className="py-7 bg-[#111] border border-white/5 rounded-[3rem] text-[12px] font-black uppercase text-white hover:bg-white hover:text-black transition-all shadow-2xl">Link Context</button>
                   </div>
                </div>
              )}

              {/* connections */}
              {modals.active === 'connections' && (
                <div className="space-y-10 animate-in zoom-in-95">
                   <div className="p-10 bg-black rounded-[3.5rem] border border-indigo-900/30 shadow-2xl relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-6 opacity-5"><RefreshCw size={120}/></div>
                      <h4 className="text-2xl font-black text-indigo-500 mb-10 italic uppercase tracking-tighter">Impact Links for "{modals.data?.title}"</h4>
                      <div className="space-y-6">
                         <div className="flex items-center justify-between p-7 bg-white/5 rounded-[2rem] border border-white/5">
                            <span className="text-lg font-black text-white italic">Target A: May</span>
                            <span className="text-[11px] text-green-500 font-mono font-black uppercase tracking-widest bg-green-950/20 px-4 py-1.5 rounded-full">BROKEN</span>
                         </div>
                         <div className="flex items-center justify-between p-7 bg-white/5 rounded-[2rem] border border-white/5">
                            <span className="text-lg font-black text-white italic">Context Type</span>
                            <span className="text-[11px] text-gray-400 font-mono font-black uppercase tracking-widest bg-white/5 px-4 py-1.5 rounded-full">OWNER/PET</span>
                         </div>
                      </div>
                   </div>
                </div>
              )}

                            {/* newDocument */}
              {modals.active === 'newDocument' && (
                <form onSubmit={async (e) => {
                    e.preventDefault();
                    const fd = new FormData(e.target);
                    const data = {
                        id: 'doc_' + Date.now(),
                        title: fd.get('title') || 'Untitled',
                        description: fd.get('description') || '',
                        icon: fd.get('icon') || '📄',
                        cover: fd.get('cover') || '',
                        content: '',
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                        parentId: currentPath.length > 0 ? currentPath[currentPath.length - 1].id : null,
                    };
                    await saveVaultItem('documents', data.id, data);
                    const newDocs = [...dbDocuments, data];
                    setDbDocuments(newDocs); // Optimistic update
                    setCurrentDoc(data);
                    setContentSilent('');
                    setHasUnsavedChanges(false);
                    setLastSavedContent("");
                    setActiveTab('writing');
                    closeModals();
                    await loadVault(); // Sync
                }} className="space-y-10 animate-in slide-in-from-bottom-4">
                  <div className="grid grid-cols-4 gap-6">
                    <div className="col-span-1">
                      <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Icon</label>
                      <input name="icon" type="text" defaultValue="📄" className="w-full bg-black border border-white/5 rounded-2xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-3xl text-center" />
                    </div>
                    <div className="col-span-3">
                      <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Document Title</label>
                      <input name="title" type="text" placeholder="My New Document" className="w-full bg-black border border-white/5 rounded-2xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-lg font-black" required />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Description</label>
                    <textarea name="description" placeholder="Optional description..." className="w-full bg-black border border-white/5 rounded-2xl p-6 text-white outline-none focus:border-indigo-600 h-24 resize-none shadow-inner text-sm" />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Cover Image URL (Optional)</label>
                    <input name="cover" type="text" placeholder="https://..." className="w-full bg-black border border-white/5 rounded-2xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-sm font-mono" />
                  </div>
                  <button type="submit" className="w-full bg-indigo-600 text-white font-black py-6 rounded-[2rem] shadow-2xl shadow-indigo-900/40 uppercase tracking-widest text-lg hover:bg-indigo-500 transition-all">Create Document</button>
                </form>
              )}

              {/* newFolder */}
              {modals.active === 'newFolder' && (
                <NewFolderModal 
                  onClose={closeModals}
                  onSubmit={async (data) => {
                    const folder = {
                        id: 'folder_' + Date.now(),
                        ...data,
                        type: 'folder',
                        children: [],
                        parentId: currentPath.length > 0 ? currentPath[currentPath.length - 1].id : null,
                        createdAt: new Date().toISOString(),
                    };
                    await saveVaultItem('documents', folder.id, folder);
                    setDbDocuments([...dbDocuments, folder]);
                    await loadVault();
                    closeModals();
                  }}
                />
              )}

              {/* renameItem */}
              {modals.active === 'renameItem' && modals.data && (
                <form onSubmit={async (e) => {
                    e.preventDefault();
                    const fd = new FormData(e.target);
                    const newTitle = fd.get('title') || modals.data.title;
                    if (modals.data?.id) {
                      await updateDocumentById(modals.data.id, {
                        title: newTitle,
                        updatedAt: new Date().toISOString(),
                      });
                    }
                    closeModals();
                }} className="space-y-8 animate-in slide-in-from-bottom-4">
                  <div>
                    <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">New Name</label>
                    <input 
                      name="title" 
                      type="text" 
                      defaultValue={modals.data?.title} 
                      className="w-full bg-black border border-white/5 rounded-2xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-lg font-black" 
                      required 
                      autoFocus
                    />
                  </div>
                  <button type="submit" className="w-full bg-indigo-600 text-white font-black py-5 rounded-[2rem] shadow-2xl shadow-indigo-900/40 uppercase tracking-widest text-lg hover:bg-indigo-500 transition-all">Rename</button>
                </form>
              )}

              {/* newTag */}
              {modals.active === 'newTag' && (
                <NewTagModal 
                  parentId={modals.data?.parentId}
                  onClose={closeModals}
                  onSubmit={async (data) => {
                    const tag = {
                        id: 'tag_' + Date.now(),
                        ...data,
                        parentId: modals.data?.parentId || null,
                        createdAt: new Date().toISOString(),
                    };
                    await saveToVault('tags', tag);
                    setDbTags([...dbTags, tag]);
                    loadVault();
                    closeModals();
                  }}
                />
              )}

              {/* colorPicker */}
              {modals.active === 'colorPicker' && (
                <div className="space-y-12 animate-in zoom-in-95 py-10">
                   <h4 className="text-3xl font-black text-white italic uppercase tracking-tighter mb-8 text-center">Select Ink Color</h4>
                   <div className="grid grid-cols-5 gap-6 p-8">
                     {['#ffffff', '#9ca3af', '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e'].map(color => (
                        <button key={color} onClick={() => { applyFormat('color', color); closeModals(); }} className="w-full aspect-square rounded-2xl shadow-2xl hover:scale-110 transition-all border-2 border-white/10 ring-2 ring-transparent hover:ring-white" style={{backgroundColor: color}}></button>
                     ))}
                   </div>
                </div>
              )}

                            {/* renameTag */}
               {modals.active === 'renameTag' && modals.data && (
                 <RenameTagModal 
                   tag={modals.data}
                   onClose={closeModals}
                   onSubmit={async (updatedTag) => {
                     const newTags = [...dbTags];
                     const idx = newTags.findIndex(t => t.id === updatedTag.id);
                     if (idx !== -1) {
                       newTags[idx] = { ...newTags[idx], title: updatedTag.title, updatedAt: new Date().toISOString() };
                       await saveToVault('tags', newTags[idx]);
                       setDbTags(newTags);
                       loadVault();
                     }
                     closeModals();
                   }}
                 />
               )}

               {/* export */}
              {modals.active === 'export' && (
                <div className="space-y-12 animate-in zoom-in-95 py-10">
                   <div className="grid grid-cols-2 gap-10">
                      <button onClick={handleExport} className="p-12 bg-black border border-white/5 rounded-[4rem] flex flex-col items-center gap-8 hover:border-indigo-500 transition-all group shadow-2xl">
                         <div className="p-8 bg-indigo-900/20 rounded-full text-indigo-500 group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-xl"><FileText size={56}/></div>
                         <div className="text-center">
                            <span className="text-2xl font-black text-white block italic mb-2 uppercase tracking-tighter">Markdown (.md)</span>
                            <span className="text-[11px] text-gray-600 font-bold uppercase tracking-widest">Universal AI Context</span>
                         </div>
                      </button>
                      <button className="p-12 bg-black border border-white/5 rounded-[4rem] flex flex-col items-center gap-8 opacity-20 cursor-not-allowed">
                         <div className="p-8 bg-purple-900/20 rounded-full text-purple-500"><Book size={56}/></div>
                         <div className="text-center">
                            <span className="text-2xl font-black text-white block italic mb-2 uppercase tracking-tighter">Archive (.pdf)</span>
                            <span className="text-[11px] text-gray-600 font-bold uppercase tracking-widest">Portable Book</span>
                         </div>
                      </button>
                   </div>
                   <div className="p-10 bg-indigo-950/10 border border-indigo-900/30 rounded-[3rem] shadow-inner text-center">
                      <p className="text-sm text-gray-500 italic leading-relaxed">AI Transfer Protocol Active: Bundle All Character Sheets + Atlas Data</p>
                   </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- CONTEXT MENU POPUP --- */}
      {contextMenu.visible && (
        <div 
          className="fixed z-[200] animate-in zoom-in-95 duration-150"
          style={{ 
            left: Math.min(contextMenu.x, window.innerWidth - 280),
            top: Math.min(contextMenu.y, window.innerHeight - 520)
          }}
          onClick={() => hideContextMenu()}
        >
          <div 
            className="bg-[#111] border border-white/10 rounded-2xl shadow-2xl overflow-hidden min-w-[240px] max-h-[500px] overflow-y-auto custom-scrollbar"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Empty Area Menu - Create New Items */}
            {contextMenu.target?._type === 'empty_area' ? (
              <div className="p-2">
                <button 
                  onClick={() => {
                    setModals({ active: 'newFolder', data: null });
                    hideContextMenu();
                  }}
                  className="w-full px-4 py-2.5 text-left text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2 rounded-lg"
                >
                  <Plus size={12}/> New Folder
                </button>
                <button 
                  onClick={() => {
                    setModals({ active: 'newDocument', data: null });
                    hideContextMenu();
                  }}
                  className="w-full px-4 py-2.5 text-left text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2 rounded-lg"
                >
                  <Plus size={12}/> New Document
                </button>
              </div>
            ) : (
            <>
            <div className="p-3 border-b border-white/5 flex items-center gap-2">
              <span className="text-lg">{contextMenu.target?.icon || (contextMenu.target?._type === 'tag' ? '#' : '📁')}</span>
              <span className="text-xs font-black text-white truncate">{contextMenu.target?.title}</span>
            </div>
            
                        {/* Change Icon - Hover Submenu (NOT for tags) */}
            {/* Appearance - Click-to-expand Section (NOT for tags) */}
            {!contextMenu.target?._type && (
              <div className="border-b border-white/5">
                <div 
                  className="px-4 py-2.5 flex items-center justify-between text-xs text-gray-400 hover:text-white hover:bg-white/5 cursor-pointer transition-colors"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIconSubmenuOpen(!iconSubmenuOpen);
                  }}
                >
                  <span className="flex items-center gap-2">
                    <span className="text-sm">{contextMenu.target?.icon || '📁'}</span>
                    Appearance
                  </span>
                  <ChevronDown size={12} className={`transition-transform duration-200 ${iconSubmenuOpen ? 'rotate-180' : ''}`}/>
                </div>
                
                {/* Inline Collapsible Content */}
                {iconSubmenuOpen && (
                  <div className="px-3 pb-3 animate-in slide-in-from-top-2 duration-150">
                    {/* Icons Grid */}
                    <label className="text-[8px] text-gray-500 uppercase font-bold mb-2 block tracking-wider px-1">Select Icon</label>
                    <div className="grid grid-cols-6 gap-1 mb-3 bg-black/30 p-2 rounded-lg">
                      {['📁', '📂', '🗂️', '📄', '📝', '✏️', '📕', '📚', '📖', '🎯', '💡', '⭐', '🔥', '💎', '🎨', '🎭', '🎬', '📷', '🎵', '🎮', '💼', '📊', '🧪', '🔬'].map(emoji => (
                        <button 
                          key={emoji}
                          onClick={async () => {
                            if (contextMenu.target?.id) {
                              await updateDocumentById(contextMenu.target.id, {
                                icon: emoji,
                                updatedAt: new Date().toISOString(),
                              });
                            }
                            hideContextMenu();
                          }}
                          className="text-xl p-1.5 hover:bg-white/10 rounded-lg transition-all hover:scale-110"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                    
                    {/* Glow Color (For all items) */}
                    <div className="pt-2 border-t border-white/10">
                      <label className="text-[8px] text-gray-500 uppercase font-bold mb-2 block tracking-wider px-1">Glow Color</label>
                        <div className="flex gap-1.5 flex-wrap bg-black/30 p-2 rounded-lg">
                          {['#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f59e0b', '#10b981', '#3b82f6', null].map((color, i) => (
                            <button 
                              key={i}
                              onClick={async () => {
                                if (contextMenu.target?.id) {
                                  await updateDocumentById(contextMenu.target.id, {
                                    folderColor: color,
                                    updatedAt: new Date().toISOString(),
                                  });
                                }
                                hideContextMenu();
                              }}
                              className={`w-6 h-6 rounded-full border-2 hover:scale-110 transition-transform ${
                                !color ? 'bg-gradient-to-br from-gray-600 to-gray-800 border-gray-600' : 
                                contextMenu.target?.folderColor === color ? 'border-white ring-1 ring-white/50' : 'border-white/20'
                              }`}
                              style={color ? { backgroundColor: color } : {}}
                              title={color || 'None'}
                            />
                          ))}
                        </div>
                      </div>
                  </div>
                )}
              </div>
            )}

            {/* Tag Color - ONLY for tags */}
            {contextMenu.target?._type === 'tag' && (
              <div className="p-2">
                <label className="text-[8px] text-gray-600 uppercase font-bold px-2">Tag Color</label>
                <div className="flex flex-wrap gap-1 p-2">
                  {['#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#06b6d4', '#84cc16', '#f97316'].map((color, i) => (
                    <button 
                      key={i}
                      onClick={async () => {
                        const newTags = [...dbTags];
                        const idx = newTags.findIndex(t => t.id === contextMenu.target?.id);
                        if (idx !== -1) {
                          newTags[idx] = { ...newTags[idx], color: color, updatedAt: new Date().toISOString() };
                          await saveToVault('tags', newTags[idx]);
                          setDbTags(newTags);
                          loadVault();
                        }
                        hideContextMenu();
                      }}
                      className={`w-5 h-5 rounded-full border-2 hover:scale-125 transition-transform ${contextMenu.target?.color === color ? 'ring-2 ring-white ring-offset-2 ring-offset-black' : 'border-white/20'}`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Folder Glow Color - MOVED TO APPEARANCE SUBMENU */}

            {/* Set Label (For Projects/Docs) */}
            {!contextMenu.target?._type && (
               <div className="p-2 border-t border-white/5">
                 <label className="text-[8px] text-gray-600 uppercase font-bold px-2">Project Label</label>
                 <div className="flex gap-1 p-2">
                    {['red', 'yellow', 'green', 'blue', 'purple', null].map((label, i) => (
                      <button 
                        key={i}
                        onClick={async () => {
                          if (contextMenu.target?.id) {
                            await updateDocumentById(contextMenu.target.id, {
                              label: label || 'gray',
                              updatedAt: new Date().toISOString(),
                            });
                          }
                          hideContextMenu();
                        }}
                       className={`w-5 h-5 rounded-full border border-white/20 hover:scale-125 transition-transform ${
                         !label ? 'bg-gray-700' : 
                         label === 'red' ? 'bg-red-500' :
                         label === 'yellow' ? 'bg-yellow-500' :
                         label === 'green' ? 'bg-green-500' :
                         label === 'blue' ? 'bg-blue-500' :
                         'bg-purple-500'
                       }`}
                       title={label || 'None'}
                     />
                   ))}
                 </div>
               </div>
            )}

            {/* Set Status (For Projects/Docs) */}
            {!contextMenu.target?._type && (
               <div className="p-2 border-t border-white/5">
                 <label className="text-[8px] text-gray-600 uppercase font-bold px-2 mb-1 block">Project Status</label>
                 <div className="grid grid-cols-2 gap-1 px-1">
                   {[
                     { id: 'todo', label: 'TODO', color: 'text-gray-500 bg-gray-900/50' },
                     { id: 'in_progress', label: 'IN PROGRESS', color: 'text-purple-400 bg-purple-900/30' },
                     { id: 'first_draft', label: '1ST DRAFT', color: 'text-yellow-400 bg-yellow-900/30' },
                     { id: 'revised_draft', label: 'REVISED', color: 'text-blue-400 bg-blue-900/30' },
                     { id: 'final_draft', label: 'FINAL', color: 'text-emerald-400 bg-emerald-900/30' },
                     { id: 'done', label: 'DONE', color: 'text-green-400 bg-green-900/30' }
                    ].map(status => (
                      <button
                        key={status.id}
                        onClick={async () => {
                          if (contextMenu.target?.id) {
                            await updateDocumentById(contextMenu.target.id, {
                              status: status.id,
                              updatedAt: new Date().toISOString(),
                            });
                          }
                          hideContextMenu();
                        }}
                       className={`text-[9px] font-bold px-2 py-1.5 rounded text-center transition-all hover:brightness-125 border border-white/5 ${status.color} ${contextMenu.target?.status === status.id ? 'ring-1 ring-white/50' : ''}`}
                     >
                       {status.label}
                     </button>
                   ))}
                 </div>
               </div>
            )}

            {/* Tags (for both folders and docs) */}
            {!contextMenu.target?._type && (
               <div className="p-2 border-t border-white/5">
                 <label className="text-[8px] text-gray-600 uppercase font-bold px-2 mb-1 block">Tags</label>
                 <div className="max-h-32 overflow-y-auto px-1 space-y-0.5 custom-scrollbar">
                    {dbTags.map(tag => {
                       const isApplied = (contextMenu.target?.tags || []).includes(tag.id);
                       return (
                          <button
                             key={tag.id}
                              onClick={async (e) => {
                                  e.stopPropagation();
                                  const target = contextMenu.target;
                                  const currentTags = target.tags || [];
                                  const newTags = isApplied 
                                      ? currentTags.filter(t => t !== tag.id)
                                      : [...currentTags, tag.id];

                                  if (target?.id) {
                                    await updateDocumentById(target.id, {
                                      tags: newTags,
                                      updatedAt: new Date().toISOString(),
                                    });
                                  }
                                  updateContextMenuTarget({ tags: newTags }); 
                              }}
                             className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-[10px] transition-colors ${isApplied ? 'bg-indigo-900/20 text-indigo-300' : 'text-gray-400 hover:bg-white/5'}`}
                          >
                             <div className={`w-3 h-3 rounded-sm border flex items-center justify-center transition-colors ${isApplied ? 'border-indigo-500 bg-indigo-500' : 'border-gray-700'}`}>
                                {isApplied && <CheckCircle2 size={8} className="text-white"/>}
                             </div>
                             <span className="w-1.5 h-1.5 rounded-full" style={{backgroundColor: tag.color || '#444'}}></span>
                             <span className="truncate flex-1 text-left">{tag.title}</span>
                          </button>
                       );
                    })}
                    {dbTags.length === 0 && <div className="text-[9px] text-gray-600 italic px-2 py-1 text-center">No tags created</div>}
                 </div>
               </div>
            )}

            {/* Actions */}
            <div className="border-t border-white/5">
              {/* Create Subfolder - only for folders */}
              {contextMenu.target?.type === 'folder' && !contextMenu.target?._type && (
                <button 
                  onClick={() => {
                    setCurrentPath([...currentPath, {id: contextMenu.target.id, title: contextMenu.target.title}]);
                    setModals({ active: 'newFolder', data: null });
                    hideContextMenu();
                  }}
                  className="w-full px-4 py-2.5 text-left text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2"
                >
                  <Plus size={12}/> Create Subfolder
                </button>
              )}
              
              {/* Create Sub-tag - only for tags */}
              {contextMenu.target?._type === 'tag' && (
                <button 
                  onClick={() => {
                    setModals({ active: 'newTag', data: { parentId: contextMenu.target.id } });
                    hideContextMenu();
                  }}
                  className="w-full px-4 py-2.5 text-left text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2"
                >
                  <Plus size={12}/> Create Sub-tag
                </button>
              )}
              
              {/* Rename - for docs only (tags use inline) */}
              {!contextMenu.target?._type && (
                <button 
                  onClick={() => {
                    setModals({ active: 'renameItem', data: contextMenu.target });
                    hideContextMenu();
                  }}
                  className="w-full px-4 py-2.5 text-left text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2"
                >
                  <FileText size={12}/> Rename
                </button>
               )}
               
               {/* Rename Tag */}
               {contextMenu.target?._type === 'tag' && (
                 <button 
                   onClick={() => {
                     setModals({ active: 'renameTag', data: contextMenu.target });
                     hideContextMenu();
                   }}
                   className="w-full px-4 py-2.5 text-left text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2"
                 >
                   <Edit3 size={12}/> Rename Tag
                 </button>
               )}
              
              {/* Delete */}
              <button 
                onClick={() => {
                   setModals({ active: 'deleteItem', data: contextMenu.target });
                   hideContextMenu();
                }}
                className="w-full px-4 py-2.5 text-left text-xs text-red-400 hover:text-red-300 hover:bg-red-950/30 transition-colors flex items-center gap-2"
              >
              <Trash2 size={12}/> {contextMenu.target?._type === 'tag' ? 'Delete Tag' : 'Move to Trash'}
              </button>
            </div>
            </>
            )}
          </div>
        </div>
      )}

      {/* Click outside to close context menu */}
      {contextMenu.visible && (
        <div 
          className="fixed inset-0 z-[150]" 
          onClick={() => hideContextMenu()}
        />
      )}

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
        onSelectResult={(result) => {
          // Navigate to the selected item
          const cat = result._category || result._source || result.type;
          if (cat === 'documents' || result.manuscript) {
            setCurrentDoc(result);
            setActiveTab('writing');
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

// BinderSection (Scrivener-style collapsible) - kept here as it uses React.useState pattern
const BinderSection = ({ icon, label, count, isOpen, children }) => {
  const [expanded, setExpanded] = React.useState(false);
  return (
    <div className="mb-1">
      <button 
        onClick={() => setExpanded(!expanded)} 
        className="w-full flex items-center gap-2 px-2 py-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition-all group"
      >
        <span className="text-sm">{icon}</span>
        {isOpen && (
          <>
            <span className="flex-1 text-left text-[11px] font-bold uppercase tracking-wider">{label}</span>
            {count > 0 && <span className="text-[9px] bg-white/5 px-1.5 py-0.5 rounded text-gray-600">{count}</span>}
            <ChevronRight size={12} className={`text-gray-600 transition-transform ${expanded ? 'rotate-90' : ''}`}/>
          </>
        )}
      </button>
      {expanded && isOpen && children && (
        <div className="ml-2 border-l border-white/5 animate-in slide-in-from-top-2 duration-200">
          {children}
        </div>
      )}
    </div>
  );
};

// NOTE: NavItem, FormatBtn, NewFolderModal, NewTagModal have been extracted to ./components/ui/

export default App;

