import React, { useState, useEffect, useRef } from 'react';
import TiptapEditor from './components/TiptapEditor';
import { RenameTagModal, TagInputWithAutocomplete, IdeaFormModal } from './components/TagInput';
// === ZUSTAND STORES (Phase 2) ===
import { useSettingsStore, useUIStore } from './stores';
// === VOCABULARY DATA (Separated for lazy loading) ===
import { getAllWordCategories, getAftermathTags, VOCABULARY_DATABASE, CATEGORY_DEFINITIONS } from './data/vocabularyData';
// === VOCABULARY MANAGER COMPONENT ===
import VocabularyManager from './components/VocabularyManager';
import CharacterProfileModal from './components/CharacterProfileModal'; // New Import
import ExportOptionsModal from './components/ExportOptionsModal'; // New Import
import PlaceProfileModal from './components/PlaceProfileModal'; // New Import
import SceneAlchemyModal from './components/SceneAlchemyModal'; // Scene AI Settings

// === UTILS ===
import { convertHtmlToMarkdown } from './utils/markdownConverter';

// === PAGE COMPONENTS (Phase 4) ===
import { SettingsPage } from './components/pages';
import CanvasPage from './components/pages/CanvasPage';
import TimelineView from './components/writing/TimelineView';
import ResearchPage from './components/pages/ResearchPage'; // Phase 4.3: The Alchemist's Library
import ResearchBrowserModal from './components/ResearchBrowserModal'; // Research Browser for Writer

// === UI COMPONENTS (Extracted from App.jsx) ===
import { NavItem, FormatBtn, NewFolderModal, NewTagModal } from './components/ui';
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
  const [content, setContent] = useState("");
  const contentRef = useRef("");
  useEffect(() => { contentRef.current = content; }, [content]);
  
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
  } = useUIStore();
  
  const [selectedAftermath, setSelectedAftermath] = useState([]);
  
  // Real Database State
  const [dbCharacters, setDbCharacters] = useState([]);
  const [dbLibrary, setDbLibrary] = useState([]);
  const [dbAtlas, setDbAtlas] = useState({ standing: [], sitting: [], laying_down: [] });
  const [dbIdeas, setDbIdeas] = useState([]);
  const [dbPlaces, setDbPlaces] = useState([]);
  const [dbResearch, setDbResearch] = useState([]);
  const [dbDocuments, setDbDocuments] = useState([]);
  const [dbCanvases, setDbCanvases] = useState([]);
  const [currentDoc, setCurrentDoc] = useState(null);
  
  // Tags System State
  const [dbTags, setDbTags] = useState([]); // { id, title, color, parentId }
  const [tagPath, setTagPath] = useState([]); // Breadcrumb for tags navigation

  // Advanced Modal State
  const [modals, setModals] = useState({ active: null, data: null });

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
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  // NOTE: toolkitTab is now managed by useUIStore
  const [docNotes, setDocNotes] = useState('');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editingTitleValue, setEditingTitleValue] = useState('');
  
  // Binder States (Project-specific manuscript structure)
  const [selectedScene, setSelectedScene] = useState(null); // { chapterIdx, sceneIdx }
  const [selectedChapter, setSelectedChapter] = useState(null); // chapterIdx only (when no scene selected)
  // NOTE: binderContextMenu is now managed by useUIStore
  const [isRenamingBinder, setIsRenamingBinder] = useState(null); // { type: 'chapter'|'scene', chapterIdx, sceneIdx }
  const [renameValue, setRenameValue] = useState('');
  const [expandedChapters, setExpandedChapters] = useState({}); // { [chapterIdx]: boolean } - for Binder
  const [viewExpandedChapters, setViewExpandedChapters] = useState({}); // { [chapterIdx]: boolean } - for Corkboard/Outliner (default: expanded)
  const isDeletingRef = useRef(false);
  const autoSaveTimerRef = useRef(null); // For debounced auto-save
  const lastSavedContentRef = useRef(""); // Track last saved content to avoid duplicate saves
  const lastSnapshotTimeRef = useRef(0); // Phase 3: Track last snapshot time (ms)
  const SNAPSHOT_INTERVAL = 10 * 60 * 1000; // 10 minutes between snapshots
  // NOTE: isBinderOpen is now managed by useUIStore
  const [deleteConfirm, setDeleteConfirm] = useState({ show: false, type: null, chapterIdx: null, sceneIdx: null });
  const [iconSubmenuOpen, setIconSubmenuOpen] = useState(false); // For Icon Picker submenu
  const [alchemyModal, setAlchemyModal] = useState({ visible: false, scene: null, chapterIdx: null, sceneIdx: null }); // Scene Alchemy Settings


  // === RESIZABLE NOTES PANEL (Clip Studio Paint-style) ===
  const [notesPanelHeight, setNotesPanelHeight] = useState(() => {
    try {
      const saved = localStorage.getItem('raven-notes-panel-height');
      return saved ? parseInt(saved, 10) : 150;
    } catch {
      return 150;
    }
  });
  const [isResizingNotes, setIsResizingNotes] = useState(false);
  const notesResizeRef = useRef({ startY: 0, startHeight: 0 });
  const [vocabManagerOpen, setVocabManagerOpen] = useState(false); // Vocabulary Manager Modal
  const [tagPreviewItem, setTagPreviewItem] = useState(null); // Preview item from Tags Page

  // === RESIZABLE RIGHT SIDEBAR (Toolkit) ===
  const [rightSidebarWidth, setRightSidebarWidth] = useState(() => {
     try {
       const saved = localStorage.getItem('raven-right-sidebar-width');
       return saved ? parseInt(saved, 10) : 450;
     } catch { return 450; }
  });
  const [isResizingRightSidebar, setIsResizingRightSidebar] = useState(false);
  const rightSidebarResizeRef = useRef({ startX: 0, startWidth: 0 });
  const [quickViewPlace, setQuickViewPlace] = useState(null); // Quick View for Places Sidebar
  const [deleteInputName, setDeleteInputName] = useState(''); // For typing name to confirm delete
  
  // === RESEARCH BROWSER MODAL (For /image slash command) ===
  const [researchBrowserModal, setResearchBrowserModal] = useState({
    isOpen: false,
    insertCallback: null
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

  // Save right sidebar width
  useEffect(() => {
    localStorage.setItem('raven-right-sidebar-width', String(rightSidebarWidth));
  }, [rightSidebarWidth]);

  // Save notes panel height to localStorage
  useEffect(() => {
    localStorage.setItem('raven-notes-panel-height', String(notesPanelHeight));
  }, [notesPanelHeight]);

  // Mouse move/up handlers for Notes panel resize
  useEffect(() => {
    if (!isResizingNotes) return;

    const handleMouseMove = (e) => {
      const delta = notesResizeRef.current.startY - e.clientY;
      const newHeight = Math.max(60, Math.min(400, notesResizeRef.current.startHeight + delta));
      setNotesPanelHeight(newHeight);
    };

    const handleMouseUp = () => {
      setIsResizingNotes(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizingNotes]);

  // Mouse move/up handlers for Right Sidebar resize
  useEffect(() => {
    if (!isResizingRightSidebar) return;

    const handleMouseMove = (e) => {
      // Sidebar is on the right, so dragging left (decreasing X) increases width
      const delta = rightSidebarResizeRef.current.startX - e.clientX; 
      const newWidth = Math.max(240, Math.min(800, rightSidebarResizeRef.current.startWidth + delta));
      setRightSidebarWidth(newWidth);
    };

    const handleMouseUp = () => {
      setIsResizingRightSidebar(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizingRightSidebar]);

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
        insertCallback: insertCallback || null
      });
    };
    
    window.addEventListener('raven:open-research-browser', handleOpenResearchBrowser);
    return () => window.removeEventListener('raven:open-research-browser', handleOpenResearchBrowser);
  }, []);

  // Helper: Get currently selected scene object
  const getSelectedSceneObj = () => {
    if (!selectedScene) return null;
    const manuscript = getManuscript();
    return manuscript[selectedScene.chapterIdx]?.scenes?.[selectedScene.sceneIdx] || null;
  };

  // NOTE: Settings localStorage persistence is now handled by Zustand persist middleware

  // === DEBOUNCED AUTO-SAVE (Phase 1.1) ===
  // Automatically saves 2 seconds after user stops typing
  // This prevents data loss if app crashes or power goes out
  useEffect(() => {
    // Only auto-save when we have a selected scene and content has changed
    if (!selectedScene || !currentDoc) return;
    if (content === lastSavedContentRef.current) return; // No changes
    
    // Clear previous timer
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }
    
    // Set hasUnsavedChanges immediately
    setHasUnsavedChanges(true);
    
    // Set new timer (2 seconds after stop typing)
    autoSaveTimerRef.current = setTimeout(async () => {
      try {
        const manuscript = [...getManuscript()];
        const { chapterIdx, sceneIdx } = selectedScene;
        
        if (manuscript[chapterIdx]?.scenes?.[sceneIdx]) {
          manuscript[chapterIdx].scenes[sceneIdx].content = content;
          
          const updatedDoc = {
            ...currentDoc,
            manuscript: manuscript,
            updatedAt: new Date().toISOString()
          };
          
          await ipcRenderer.invoke('vault:save', { 
            category: 'documents', 
            id: currentDoc.id, 
            data: updatedDoc 
          });
          
          // === PHASE 3: Create snapshot every 10 minutes ===
          const now = Date.now();
          if (now - lastSnapshotTimeRef.current > SNAPSHOT_INTERVAL) {
            await ipcRenderer.invoke('vault:createSnapshot', {
              docId: currentDoc.id,
              data: updatedDoc
            });
            lastSnapshotTimeRef.current = now;
            console.log('📸 Snapshot created at', new Date().toLocaleTimeString());
          }
          
          // Update refs and state
          lastSavedContentRef.current = content;
          setCurrentDoc(updatedDoc);
          setHasUnsavedChanges(false);
          
          console.log('✅ Auto-saved at', new Date().toLocaleTimeString());
        }
      } catch (err) {
        console.error('❌ Auto-save failed:', err);
      }
    }, 2000); // 2 second debounce
    
    // Cleanup on unmount
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [content, selectedScene, currentDoc]);

  // Keyboard shortcuts for saving (Ctrl+S)
  useEffect(() => {
    const handleKeyDown = async (e) => {
      // Ctrl+S - Save
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (selectedScene && currentDoc) {
          await saveSceneContent();
          setHasUnsavedChanges(false);
        } else if (currentDoc) {
          const updated = { ...currentDoc, content, updatedAt: new Date().toISOString() };
          await ipcRenderer.invoke('vault:save', { category: 'documents', id: currentDoc.id, data: updated });
          setHasUnsavedChanges(false);
        }
      }
      
      // Delete key - request delete for selected scene/chapter
      if (e.key === 'Delete' && activeTab === 'writing' && !isRenamingBinder) {
        e.preventDefault();
        if (selectedScene) {
          requestDelete('scene', selectedScene.chapterIdx, selectedScene.sceneIdx);
        } else if (selectedChapter !== null) {
          requestDelete('chapter', selectedChapter);
        }
      }
      
      // F2 - Rename selected scene/chapter
      if (e.key === 'F2' && activeTab === 'writing' && !isRenamingBinder) {
        e.preventDefault();
        const manuscript = getManuscript();
        if (selectedScene) {
          const scene = manuscript[selectedScene.chapterIdx]?.scenes?.[selectedScene.sceneIdx];
          if (scene) {
            setRenameValue(scene.title);
            setIsRenamingBinder({ type: 'scene', chapterIdx: selectedScene.chapterIdx, sceneIdx: selectedScene.sceneIdx });
          }
        } else if (selectedChapter !== null) {
          const chapter = manuscript[selectedChapter];
          if (chapter) {
            setRenameValue(chapter.title);
            setIsRenamingBinder({ type: 'chapter', chapterIdx: selectedChapter });
          }
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedScene, selectedChapter, currentDoc, content, activeTab, isRenamingBinder]);

  // Ref for tracking Ctrl/Shift key state globally (e.g., for drag-and-drop modifiers)
  const isCtrlPressedRef = useRef(false);
  const isShiftPressedRef = useRef(false);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Control') isCtrlPressedRef.current = true;
      if (e.key === 'Shift') isShiftPressedRef.current = true;
    };
    const handleUp = (e) => {
      if (e.key === 'Control') isCtrlPressedRef.current = false;
      if (e.key === 'Shift') isShiftPressedRef.current = false;
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('keyup', handleUp);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('keyup', handleUp);
    };
  }, []);

  // Cleanup renaming state when switching tabs
  useEffect(() => {
    setIsRenamingBinder(null);
  }, [activeTab]);

  // --- VAULT LINK ---
  // --- VAULT LINK ---
  const loadVault = async () => {
    const chars = await ipcRenderer.invoke('vault:list', { category: 'characters' });
    const library = await ipcRenderer.invoke('vault:list', { category: 'archive' });
    const atlasItems = await ipcRenderer.invoke('vault:list', { category: 'atlas' });
    const ideas = await ipcRenderer.invoke('vault:list', { category: 'ideas' });
    const places = await ipcRenderer.invoke('vault:list', { category: 'places' });
    const research = await ipcRenderer.invoke('vault:list', { category: 'research' });
    const docs = await ipcRenderer.invoke('vault:list', { category: 'documents' });
    const tags = await ipcRenderer.invoke('vault:list', { category: 'tags' });
    const canvases = await ipcRenderer.invoke('vault:list', { category: 'canvases' });
    
    // Process Atlas into categories
    const processedAtlas = { standing: [], sitting: [], laying_down: [] };
    atlasItems.forEach(item => {
        if(processedAtlas[item.category]) processedAtlas[item.category].push(item);
    });

    setDbCharacters(chars);
    setDbLibrary(library);
    setDbIdeas(ideas || []);
    setDbPlaces(places || []);
    setDbResearch(research || []);
    setDbAtlas(processedAtlas);
    setDbDocuments(docs);
    setDbTags(tags || []);
    setDbCanvases(canvases || []);
  };

  // Listen for vault refresh requests from other components
  useEffect(() => {
    const handleRefresh = (e) => {
        // Optional: Check if specific category needs update (e.detail?.category)
        // For now, reload all to be safe and simple
        loadVault();
    };
    
    window.addEventListener('raven:refresh-vault', handleRefresh);
    return () => window.removeEventListener('raven:refresh-vault', handleRefresh);
  }, []);

  // Helper: Flatten research items (recursive tree to flat array)
  const flattenResearchItems = (items) => {
    let result = [];
    for (const item of items) {
      // Add research identifier for Tags Page to distinguish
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
      loadVault(); // Also trigger local reload immediately
  };

  // === DELETE ITEM HANDLER ===
  const handleConfirmDeleteGlobal = async () => {
    const target = modals.data;
    if (!target) return;

    const isTag = target._type === 'tag';
    const isCanvas = target.type === 'canvas'; 

    try {
        if (isTag) {
            const deletedTagId = target.id;
                      
            // Delete the tag itself
            await ipcRenderer.invoke('vault:delete', { category: 'tags', id: deletedTagId });
                      
            // Also remove this tag from all documents that have it
            const docsWithTag = dbDocuments.filter(d => (d.tags || []).includes(deletedTagId));
            for (const doc of docsWithTag) {
                const updatedDoc = {
                    ...doc,
                    tags: (doc.tags || []).filter(t => t !== deletedTagId),
                    updatedAt: new Date().toISOString()
                };
                await ipcRenderer.invoke('vault:save', { category: 'documents', id: doc.id, data: updatedDoc });
            }
                      
            // Also delete child tags recursively
            const childTags = dbTags.filter(t => t.parentId === deletedTagId);
            for (const child of childTags) {
                await ipcRenderer.invoke('vault:delete', { category: 'tags', id: child.id });
            }
                      
            setDbTags(dbTags.filter(t => t.id !== deletedTagId && t.parentId !== deletedTagId));
        } else if (isCanvas) {
             // Soft Delete Canvas - Move to Trash
             const trashedCanvas = {
                 ...target,
                 isTrashed: true,
                 trashedAt: new Date().toISOString()
             };
             await ipcRenderer.invoke('vault:save', { category: 'canvases', id: target.id, data: trashedCanvas });
             window.dispatchEvent(new CustomEvent('raven:refresh-vault'));
        } else if (target._type === 'place') {
             // Soft Delete Place - Move to Trash
             const trashedPlace = {
                 ...target,
                 isTrashed: true,
                 trashedAt: new Date().toISOString()
             };
             await ipcRenderer.invoke('vault:save', { category: 'places', id: target.id, data: trashedPlace });
             setDbPlaces(prev => prev.map(p => p.id === target.id ? trashedPlace : p));
        } else if (target._type === 'character') {
             // Soft Delete Character - Move to Trash
             const trashedChar = {
                 ...target,
                 isTrashed: true,
                 trashedAt: new Date().toISOString()
             };
             await ipcRenderer.invoke('vault:save', { category: 'characters', id: target.id, data: trashedChar });
             setDbCharacters(prev => prev.map(c => c.id === target.id ? trashedChar : c));
        } else {
            // Move doc to trash - PRESERVE original parentId for restore
            const newDocs = [...dbDocuments];
            const idx = newDocs.findIndex(d => d.id === target.id);
            if (idx !== -1) {
                newDocs[idx] = { 
                    ...newDocs[idx], 
                    isTrashed: true, 
                    trashedAt: new Date().toISOString(),
                    originalParentId: newDocs[idx].parentId // Save original location
                };
                await saveToVault('documents', newDocs[idx]);
                setDbDocuments(newDocs);
            }
        }
        
        loadVault();
        if (notifyVaultChange) notifyVaultChange();

    } catch (err) {
        console.error("Delete failed:", err);
    }

    setModals({ active: null, data: null });
    setDeleteInputName('');
  };

  // Combined taggable items (documents + research + canvases)
  const allTaggableItems = [
      ...dbDocuments, 
      ...flattenResearchItems(dbResearch),
      ...(dbCanvases || []).map(c => ({...c, _source: 'canvas', title: c.name, type: 'canvas'}))
  ];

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
    const docs = await ipcRenderer.invoke('vault:list', { category: 'documents' });
    const ideas = await ipcRenderer.invoke('vault:list', { category: 'ideas' });
    let tags = await ipcRenderer.invoke('vault:list', { category: 'tags' });
    
    let cleanedCount = 0;

    // STEP 1: Cleanup orphan sub-tags (tags whose parent no longer exists)
    let hasOrphanSubTags = true;
    while (hasOrphanSubTags) {
      hasOrphanSubTags = false;
      const validTagIds = (tags || []).map(t => t.id);
      
      for (const tag of (tags || [])) {
        // If tag has a parentId but parent doesn't exist, it's an orphan sub-tag
        if (tag.parentId && !validTagIds.includes(tag.parentId)) {
          await ipcRenderer.invoke('vault:delete', { category: 'tags', id: tag.id });
          tags = tags.filter(t => t.id !== tag.id);
          cleanedCount++;
          hasOrphanSubTags = true; // Check again in case there are nested orphans
          break;
        }
      }
    }

    // STEP 2: Cleanup orphan tag references from documents
    const validTagIds = (tags || []).map(t => t.id);
    for (const doc of (docs || [])) {
      if (doc.tags && doc.tags.length > 0) {
        const filteredTags = doc.tags.filter(tagId => validTagIds.includes(tagId));
        if (filteredTags.length !== doc.tags.length) {
          // CRITICAL: Load FULL content before saving, otherwise content is lost!
          const fullDoc = await ipcRenderer.invoke('vault:getFullItem', { category: 'documents', id: doc.id });
          if (fullDoc) {
            const cleanedDoc = { ...fullDoc, tags: filteredTags };
            await ipcRenderer.invoke('vault:save', { category: 'documents', id: doc.id, data: cleanedDoc });
            cleanedCount++;
          }
        }
      }
    }

    // STEP 3: Cleanup orphan tag references from ideas
    for (const idea of (ideas || [])) {
      if (idea.tags && idea.tags.length > 0) {
        const filteredTags = idea.tags.filter(tagId => validTagIds.includes(tagId));
        if (filteredTags.length !== idea.tags.length) {
          // CRITICAL: Load FULL content before saving!
          const fullIdea = await ipcRenderer.invoke('vault:getFullItem', { category: 'ideas', id: idea.id });
          if (fullIdea) {
             const cleanedIdea = { ...fullIdea, tags: filteredTags };
             await ipcRenderer.invoke('vault:save', { category: 'ideas', id: idea.id, data: cleanedIdea });
             cleanedCount++;
          }
        }
      }
    }

    // Reload vault to reflect changes
    await loadVault();
    alert(`Maintenance complete! Cleaned ${cleanedCount} items.`);
  };

  useEffect(() => {
    loadVault();
  }, []);


  const saveToVault = async (category, data) => {
    // Generate ID if new
    const id = data.id || `raven_${Date.now()}`;
    await ipcRenderer.invoke('vault:save', { category, id, data: { ...data, id } });
    await loadVault(); // Refresh
    closeModals();
  };
  
  // === OPEN DOCUMENT (Phase 1.2) ===
  // Use this when opening a document for editing
  // Loads FULL content from vault (not cached metadata)
  const openDocument = async (doc) => {
    if (!doc) return;
    
    // Load full document with content from vault
    const fullDoc = await ipcRenderer.invoke('vault:getFullItem', { 
      category: 'documents', 
      id: doc.id 
    });
    
    if (fullDoc) {
      setCurrentDoc(fullDoc);
      setContent('');
      setSelectedScene(null);
      setSelectedChapter(null);
      lastSavedContentRef.current = "";
      setActiveTab('writing');
    } else {
      // Fallback to cached doc if full load fails
      setCurrentDoc(doc);
      setContent('');
      setSelectedScene(null);
      setSelectedChapter(null);
      setActiveTab('writing');
    }
  };
  
  // Manuscript Helper Functions (Project-specific)
  const getManuscript = () => {
    if (!currentDoc) return [];
    return currentDoc.manuscript || [{ id: 'chapter_1', title: 'Chapter 1', scenes: [{ id: 'scene_1', title: 'Untitled', content: '' }] }];
  };
  
  const updateManuscript = async (newManuscript) => {
    if (!currentDoc) return;
    const updated = { ...currentDoc, manuscript: newManuscript, updatedAt: new Date().toISOString() };
    setCurrentDoc(updated);
    await ipcRenderer.invoke('vault:save', { category: 'documents', id: currentDoc.id, data: updated });
  };
  
  const addChapter = async () => {
    const manuscript = getManuscript();
    const newChapter = {
      id: 'chapter_' + Date.now(),
      title: 'New Chapter',
      scenes: [{ id: 'scene_' + Date.now(), title: 'Untitled', content: '' }]
    };
    await updateManuscript([...manuscript, newChapter]);
  };
  
  const addScene = async (chapterIdx) => {
    const manuscript = [...getManuscript()];
    if (manuscript[chapterIdx]) {
      const newScene = { id: 'scene_' + Date.now(), title: 'Untitled', content: '' };
      manuscript[chapterIdx].scenes = [...(manuscript[chapterIdx].scenes || []), newScene];
      await updateManuscript(manuscript);
    }
  };
  
  const renameChapter = async (chapterIdx, newTitle) => {
    const manuscript = [...getManuscript()];
    if (manuscript[chapterIdx]) {
      manuscript[chapterIdx].title = newTitle;
      await updateManuscript(manuscript);
    }
  };
  
  const renameScene = async (chapterIdx, sceneIdx, newTitle) => {
    const manuscript = [...getManuscript()];
    if (manuscript[chapterIdx]?.scenes?.[sceneIdx]) {
      manuscript[chapterIdx].scenes[sceneIdx].title = newTitle;
      await updateManuscript(manuscript);
    }
  };
  
  // Request delete - DIRECT delete (no confirmation for move to trash)
  const requestDelete = (type, chapterIdx, sceneIdx = null) => {
    // Set state and immediately call confirmDelete
    setDeleteConfirm({ show: false, type, chapterIdx, sceneIdx });
    // Need to use setTimeout to ensure state is updated first
    setTimeout(() => {
      confirmDeleteDirect(type, chapterIdx, sceneIdx);
    }, 0);
  };
  
  // Direct delete without confirmation popup
  const confirmDeleteDirect = async (type, chapterIdx, sceneIdx) => {
    isDeletingRef.current = true;
    const manuscript = [...getManuscript()];
    const projectTrash = currentDoc?.trash ? [...currentDoc.trash] : [];
    
    // Deselect immediately
    if (type === 'scene' && selectedScene?.chapterIdx === chapterIdx && selectedScene?.sceneIdx === sceneIdx) {
      setSelectedScene(null);
    }
    if (type === 'chapter') {
      if (selectedChapter === chapterIdx) setSelectedChapter(null);
      if (selectedScene?.chapterIdx === chapterIdx) setSelectedScene(null);
    }
    
    if (type === 'chapter' && manuscript[chapterIdx]) {
      const trashedItem = {
        id: crypto.randomUUID(),
        type: 'chapter',
        data: manuscript[chapterIdx],
        trashedAt: new Date().toISOString(),
        originalIndex: chapterIdx
      };
      projectTrash.unshift(trashedItem);
      manuscript.splice(chapterIdx, 1);
      
    } else if (type === 'scene' && manuscript[chapterIdx]?.scenes?.[sceneIdx]) {
      const scene = manuscript[chapterIdx].scenes[sceneIdx];
      const trashedItem = {
        id: crypto.randomUUID(),
        type: 'scene',
        data: scene,
        trashedAt: new Date().toISOString(),
        originalChapterIdx: chapterIdx,
        originalChapterTitle: manuscript[chapterIdx].title
      };
      projectTrash.unshift(trashedItem);
      manuscript[chapterIdx].scenes.splice(sceneIdx, 1);
    }
    
    const updatedDoc = {
      ...currentDoc,
      manuscript: manuscript,
      trash: projectTrash,
      updatedAt: new Date().toISOString()
    };
    
    setCurrentDoc(updatedDoc);
    await ipcRenderer.invoke('vault:save', { category: 'documents', id: currentDoc.id, data: updatedDoc });
    
    setTimeout(() => {
        isDeletingRef.current = false;
        window.focus();
    }, 100);
  };
  
  // Confirm delete - move to PROJECT-SPECIFIC Trash (inside currentDoc.trash)
  const confirmDelete = async () => {
    isDeletingRef.current = true;
    const { type, chapterIdx, sceneIdx } = deleteConfirm;
    const manuscript = [...getManuscript()];
    const projectTrash = currentDoc?.trash ? [...currentDoc.trash] : [];
    
    // 1. Deselect immediately
    if (type === 'scene' && selectedScene?.chapterIdx === chapterIdx && selectedScene?.sceneIdx === sceneIdx) {
      setSelectedScene(null);
    }
    if (type === 'chapter') {
      if (selectedChapter === chapterIdx) setSelectedChapter(null);
      if (selectedScene?.chapterIdx === chapterIdx) setSelectedScene(null);
    }
    
    if (type === 'chapter' && manuscript[chapterIdx]) {
      // Move chapter to project trash
      const trashedItem = {
        id: crypto.randomUUID(),
        type: 'chapter',
        data: manuscript[chapterIdx], // Full chapter with scenes
        trashedAt: new Date().toISOString(),
        originalIndex: chapterIdx
      };
      projectTrash.unshift(trashedItem);
      manuscript.splice(chapterIdx, 1);
      
    } else if (type === 'scene' && manuscript[chapterIdx]?.scenes?.[sceneIdx]) {
      // Move scene to project trash
      const scene = manuscript[chapterIdx].scenes[sceneIdx];
      const trashedItem = {
        id: crypto.randomUUID(),
        type: 'scene',
        data: scene,
        trashedAt: new Date().toISOString(),
        originalChapterIdx: chapterIdx,
        originalChapterTitle: manuscript[chapterIdx].title
      };
      projectTrash.unshift(trashedItem);
      manuscript[chapterIdx].scenes.splice(sceneIdx, 1);
    }
    
    // Save updated project with new manuscript and trash
    const updatedDoc = {
      ...currentDoc,
      manuscript: manuscript, // Use manuscript property (not content JSON string)
      trash: projectTrash,
      updatedAt: new Date().toISOString()
    };
    
    setCurrentDoc(updatedDoc);
    await ipcRenderer.invoke('vault:save', { category: 'documents', id: currentDoc.id, data: updatedDoc });
    
    setDeleteConfirm({ show: false, type: null, chapterIdx: null, sceneIdx: null });
    
    // Fix lost focus
    setTimeout(() => {
        isDeletingRef.current = false;
        window.focus();
    }, 100);
  };
  
  // Restore from project trash
  const restoreFromProjectTrash = async (trashItem) => {
    if (!currentDoc) return;
    
    const manuscript = [...getManuscript()];
    const projectTrash = currentDoc.trash ? [...currentDoc.trash] : [];
    const trashIdx = projectTrash.findIndex(t => t.id === trashItem.id);
    
    if (trashIdx === -1) return;
    
    if (trashItem.type === 'chapter') {
      // Restore chapter (append to end or original position)
      const insertIdx = trashItem.originalIndex !== undefined && trashItem.originalIndex <= manuscript.length 
        ? trashItem.originalIndex 
        : manuscript.length;
      manuscript.splice(insertIdx, 0, trashItem.data);
      
    } else if (trashItem.type === 'scene') {
      // Find chapter by title or use first chapter
      let chapterIdx = manuscript.findIndex(c => c.title === trashItem.originalChapterTitle);
      if (chapterIdx === -1 && manuscript.length > 0) chapterIdx = 0;
      
      if (chapterIdx !== -1) {
        if (!manuscript[chapterIdx].scenes) manuscript[chapterIdx].scenes = [];
        manuscript[chapterIdx].scenes.push(trashItem.data);
      } else {
        // No chapters exist, create a recovery chapter
        manuscript.push({
          id: crypto.randomUUID(),
          title: 'Restored Items',
          scenes: [trashItem.data]
        });
      }
    }
    
    // Remove from trash
    projectTrash.splice(trashIdx, 1);
    
    // Save
    const updatedDoc = {
      ...currentDoc,
      manuscript: manuscript, // Use manuscript property
      trash: projectTrash,
      updatedAt: new Date().toISOString()
    };
    
    setCurrentDoc(updatedDoc);
    await ipcRenderer.invoke('vault:save', { category: 'documents', id: currentDoc.id, data: updatedDoc });
  };
  
  // Permanently delete from project trash
  const deleteFromProjectTrash = async (trashItem) => {
    if (!currentDoc) return;
    
    const projectTrash = currentDoc.trash ? [...currentDoc.trash] : [];
    const trashIdx = projectTrash.findIndex(t => t.id === trashItem.id);
    
    if (trashIdx === -1) return;
    
    projectTrash.splice(trashIdx, 1);
    
    const updatedDoc = {
      ...currentDoc,
      trash: projectTrash,
      updatedAt: new Date().toISOString()
    };
    
    setCurrentDoc(updatedDoc);
    await ipcRenderer.invoke('vault:save', { category: 'documents', id: currentDoc.id, data: updatedDoc });
  };
  
  // === MAIN TRASH PAGE FUNCTIONS ===
  
  // Get all trash items from all projects (for Main Trash Page)
  const getAllProjectsTrash = () => {
    const result = [];
    dbDocuments.forEach(doc => {
      if (doc.trash && doc.trash.length > 0 && !doc.isTrashed) {
        result.push({
          projectId: doc.id,
          projectTitle: doc.title,
          projectIcon: doc.icon || '📄',
          trashItems: doc.trash
        });
      }
    });
    return result;
  };
  
  // Restore item from Main Trash Page (works on any project)
  const restoreFromMainTrash = async (projectId, trashItemId) => {
    // CRITICAL: Must fetch FULL document from vault, not cached metadata from dbDocuments
    // dbDocuments only contains metadata, not the full content/manuscript
    const fullProject = await ipcRenderer.invoke('vault:getFullItem', { category: 'documents', id: projectId });
    if (!fullProject) return;
    
    const manuscript = fullProject.manuscript ? [...fullProject.manuscript] : [];
    const projectTrash = fullProject.trash ? [...fullProject.trash] : [];
    const trashIdx = projectTrash.findIndex(t => t.id === trashItemId);
    
    if (trashIdx === -1) return;
    
    const trashItem = projectTrash[trashIdx];
    
    if (trashItem.type === 'chapter') {
      // Restore chapter
      const insertIdx = trashItem.originalIndex !== undefined && trashItem.originalIndex <= manuscript.length 
        ? trashItem.originalIndex 
        : manuscript.length;
      manuscript.splice(insertIdx, 0, trashItem.data);
      
    } else if (trashItem.type === 'scene') {
      // Find chapter by title or use first chapter
      let chapterIdx = manuscript.findIndex(c => c.title === trashItem.originalChapterTitle);
      if (chapterIdx === -1 && manuscript.length > 0) chapterIdx = 0;
      
      if (chapterIdx !== -1) {
        if (!manuscript[chapterIdx].scenes) manuscript[chapterIdx].scenes = [];
        manuscript[chapterIdx].scenes.push(trashItem.data);
      } else {
        // Create recovery chapter
        manuscript.push({
          id: crypto.randomUUID(),
          title: 'Restored Items',
          scenes: [trashItem.data]
        });
      }
    }
    
    // Remove from trash
    projectTrash.splice(trashIdx, 1);
    
    // Save
    const updatedDoc = {
      ...fullProject,
      manuscript: manuscript,
      trash: projectTrash,
      updatedAt: new Date().toISOString()
    };
    
    await ipcRenderer.invoke('vault:save', { category: 'documents', id: projectId, data: updatedDoc });
    
    // Update currentDoc if same project
    if (currentDoc?.id === projectId) {
      setCurrentDoc(updatedDoc);
    }
    
    loadVault();
  };
  
  // Restore ALL items from a project's trash in SINGLE operation (prevents data loss from stale loops)
  const restoreAllFromProject = async (projectId) => {
    // CRITICAL: Must fetch FULL document from vault
    const fullProject = await ipcRenderer.invoke('vault:getFullItem', { category: 'documents', id: projectId });
    if (!fullProject) return;
    
    const manuscript = fullProject.manuscript ? [...fullProject.manuscript] : [];
    const projectTrash = fullProject.trash ? [...fullProject.trash] : [];
    
    if (projectTrash.length === 0) return;
    
    // Restore ALL items at once
    for (const trashItem of projectTrash) {
      if (trashItem.type === 'chapter') {
        const insertIdx = trashItem.originalIndex !== undefined && trashItem.originalIndex <= manuscript.length 
          ? trashItem.originalIndex 
          : manuscript.length;
        manuscript.splice(insertIdx, 0, trashItem.data);
        
      } else if (trashItem.type === 'scene') {
        let chapterIdx = manuscript.findIndex(c => c.title === trashItem.originalChapterTitle);
        if (chapterIdx === -1 && manuscript.length > 0) chapterIdx = 0;
        
        if (chapterIdx !== -1) {
          if (!manuscript[chapterIdx].scenes) manuscript[chapterIdx].scenes = [];
          manuscript[chapterIdx].scenes.push(trashItem.data);
        } else {
          manuscript.push({
            id: crypto.randomUUID(),
            title: 'Restored Items',
            scenes: [trashItem.data]
          });
        }
      }
    }
    
    // Clear trash completely
    const updatedDoc = {
      ...fullProject,
      manuscript: manuscript,
      trash: [],
      updatedAt: new Date().toISOString()
    };
    
    await ipcRenderer.invoke('vault:save', { category: 'documents', id: projectId, data: updatedDoc });
    
    if (currentDoc?.id === projectId) {
      setCurrentDoc(updatedDoc);
    }
    
    loadVault();
  };
  
  // Delete item permanently from Main Trash Page
  const deleteFromMainTrash = async (projectId, trashItemId) => {
    // CRITICAL: Must fetch FULL document from vault, not cached metadata from dbDocuments
    // dbDocuments only contains metadata, not the full content/manuscript
    const fullProject = await ipcRenderer.invoke('vault:getFullItem', { category: 'documents', id: projectId });
    if (!fullProject) return;
    
    const projectTrash = fullProject.trash ? [...fullProject.trash] : [];
    const trashIdx = projectTrash.findIndex(t => t.id === trashItemId);
    
    if (trashIdx === -1) return;
    
    projectTrash.splice(trashIdx, 1);
    
    const updatedDoc = {
      ...fullProject,
      trash: projectTrash,
      updatedAt: new Date().toISOString()
    };
    
    await ipcRenderer.invoke('vault:save', { category: 'documents', id: projectId, data: updatedDoc });
    
    // Update currentDoc if same project
    if (currentDoc?.id === projectId) {
      setCurrentDoc(updatedDoc);
    }
    
    loadVault();
  };

  // Delete ALL items from a project's trash in SINGLE operation (prevents data loss from stale loops)
  const deleteAllFromProject = async (projectId) => {
    // CRITICAL: Must fetch FULL document from vault
    const fullProject = await ipcRenderer.invoke('vault:getFullItem', { category: 'documents', id: projectId });
    if (!fullProject) return;
    
    // Clear trash completely
    const updatedDoc = {
      ...fullProject,
      trash: [],
      updatedAt: new Date().toISOString()
    };
    
    await ipcRenderer.invoke('vault:save', { category: 'documents', id: projectId, data: updatedDoc });
    
    if (currentDoc?.id === projectId) {
      setCurrentDoc(updatedDoc);
    }
    
    loadVault();
  };

  
  // Legacy functions (kept for backwards compatibility)
  const deleteChapter = async (chapterIdx) => {
    requestDelete('chapter', chapterIdx);
  };
  
  const deleteScene = async (chapterIdx, sceneIdx) => {
    requestDelete('scene', chapterIdx, sceneIdx);
  };
  
  const selectChapter = (chapterIdx) => {
    setSelectedChapter(chapterIdx);
    setSelectedScene(null);
    setViewMode('document'); // Switch to document view
  };
  
  const selectScene = (chapterIdx, sceneIdx) => {
    const manuscript = getManuscript();
    const scene = manuscript[chapterIdx]?.scenes?.[sceneIdx];
    if (scene) {
      setSelectedChapter(null);
      setSelectedScene({ chapterIdx, sceneIdx });
      setContent(scene.content || '');
      setViewMode('document'); // Switch to document view
    }
  };
  
  // Special function for Canvas navigation - handles everything atomically
  // This bypasses the async state issue by using the loaded doc directly
  const navigateToSceneFromCanvas = async (docId, chapterIdx, sceneIdx) => {
    try {
      console.log('🎯 Canvas navigation:', { docId, chapterIdx, sceneIdx });
      
      // Load the document from vault
      const fullDoc = await ipcRenderer.invoke('vault:getFullItem', {
        category: 'documents',
        id: docId
      });
      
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
        setContent(scene.content || '');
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
  
  // Drag and Drop for chapters
  const moveChapter = async (fromIdx, toIdx) => {
    if (fromIdx === toIdx) return;
    const manuscript = [...getManuscript()];
    const [moved] = manuscript.splice(fromIdx, 1);
    manuscript.splice(toIdx, 0, moved);
    await updateManuscript(manuscript);
  };
  
  // Drag and Drop for scenes
  const moveScene = async (fromChapterIdx, fromSceneIdx, toChapterIdx, toSceneIdx) => {
    const manuscript = [...getManuscript()];
    const [movedScene] = manuscript[fromChapterIdx].scenes.splice(fromSceneIdx, 1);
    manuscript[toChapterIdx].scenes.splice(toSceneIdx, 0, movedScene);
    await updateManuscript(manuscript);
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
    const manuscript = [...getManuscript()];
    const { chapterIdx, sceneIdx } = selectedScene;
    if (manuscript[chapterIdx]?.scenes?.[sceneIdx]) {
      manuscript[chapterIdx].scenes[sceneIdx].content = content;
      await updateManuscript(manuscript);
    }
  };
  
  // Update scene metadata (label, status, synopsis, etc.)
  const updateSceneMetadata = async (chapterIdx, sceneIdx, updates) => {
    const manuscript = [...getManuscript()];
    if (manuscript[chapterIdx]?.scenes?.[sceneIdx]) {
      manuscript[chapterIdx].scenes[sceneIdx] = {
        ...manuscript[chapterIdx].scenes[sceneIdx],
        ...updates
      };
      await updateManuscript(manuscript);
    }
  };
  
  const updateSceneLabel = async (chapterIdx, sceneIdx, label) => {
    await updateSceneMetadata(chapterIdx, sceneIdx, { label });
  };
  
  const updateSceneStatus = async (chapterIdx, sceneIdx, status) => {
    await updateSceneMetadata(chapterIdx, sceneIdx, { status });
  };

  // ========== PROJECT CHARACTER MANAGEMENT ==========
  
  // Add new character to current project
  const addProjectCharacter = async (charData) => {
    if (!currentDoc) return;
    const newId = 'proj_char_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    console.log('addProjectCharacter: Creating new char with ID:', newId);
    const newChar = {
      id: newId,
      ...charData,
      createdAt: new Date().toISOString(),
      isLocal: true // Mark as project-local
    };
    const updatedDoc = {
      ...currentDoc,
      characters: [...(currentDoc.characters || []), newChar],
      updatedAt: new Date().toISOString()
    };
    setCurrentDoc(updatedDoc);
    await ipcRenderer.invoke('vault:save', { category: 'documents', id: currentDoc.id, data: updatedDoc });
  };

  // Edit existing project character
  const editProjectCharacter = async (charId, charData) => {
    if (!currentDoc) return;
    const updatedChars = (currentDoc.characters || []).map(c => 
      c.id === charId ? { ...c, ...charData, updatedAt: new Date().toISOString() } : c
    );
    const updatedDoc = {
      ...currentDoc,
      characters: updatedChars,
      updatedAt: new Date().toISOString()
    };
    setCurrentDoc(updatedDoc);
    await ipcRenderer.invoke('vault:save', { category: 'documents', id: currentDoc.id, data: updatedDoc });
  };

  // Delete project character (for locally created chars only - requires confirmation)
  const deleteProjectCharacter = async (charId) => {
    if (!currentDoc) return;
    if (!charId) {
      console.error('deleteProjectCharacter: charId is missing!');
      return;
    }
    
    console.log('deleteProjectCharacter: Deleting char with ID:', charId);
    console.log('deleteProjectCharacter: Before delete, chars:', currentDoc.characters?.map(c => ({ id: c.id, name: c.name })));
    
    const updatedChars = (currentDoc.characters || []).filter(c => c.id !== charId);
    
    console.log('deleteProjectCharacter: After filter, chars count:', updatedChars.length);
    
    const updatedDoc = {
      ...currentDoc,
      characters: updatedChars,
      updatedAt: new Date().toISOString()
    };
    setCurrentDoc(updatedDoc);
    await ipcRenderer.invoke('vault:save', { category: 'documents', id: currentDoc.id, data: updatedDoc });
  };

  // Remove imported character from project (no confirmation - just removes from project, doesn't delete from Global)
  const removeFromProject = async (charId) => {
    if (!currentDoc) return;
    const updatedChars = (currentDoc.characters || []).filter(c => c.id !== charId);
    const updatedDoc = {
      ...currentDoc,
      characters: updatedChars,
      updatedAt: new Date().toISOString()
    };
    setCurrentDoc(updatedDoc);
    await ipcRenderer.invoke('vault:save', { category: 'documents', id: currentDoc.id, data: updatedDoc });
    // Restore focus to app window
    setTimeout(() => window.focus(), 100);
  };

  const importGlobalCharacter = async (globalChar) => {
    if (!currentDoc) return;
    // Clone the global character with new ID
    const importedChar = {
      ...globalChar,
      id: 'proj_char_' + Date.now(),
      sourceGlobalId: globalChar.id, // Track origin
      isLocal: true,
      importedAt: new Date().toISOString()
    };
    const updatedDoc = {
      ...currentDoc,
      characters: [...(currentDoc.characters || []), importedChar],
      updatedAt: new Date().toISOString()
    };
    setCurrentDoc(updatedDoc);
    await ipcRenderer.invoke('vault:save', { category: 'documents', id: currentDoc.id, data: updatedDoc });
  };

  // Export project character to Global database
  const exportToGlobalCharacter = async (projChar) => {
    if (!currentDoc) return null;
    if (!projChar?.id) {
      console.error('exportToGlobalCharacter: projChar.id is missing!', projChar);
      return null;
    }
    
    console.log('exportToGlobalCharacter: Starting export for', projChar.id, projChar.name);
    
    // Create a clean copy for global storage
    const globalChar = {
      ...projChar,
      id: 'char_' + Date.now(), // New global ID
      sourceProjectId: currentDoc?.id,
      sourceProjectTitle: currentDoc?.title,
      isLocal: false,
      exportedAt: new Date().toISOString()
    };
    // Remove project-specific markers
    delete globalChar.sourceGlobalId;
    delete globalChar.wasExported;
    delete globalChar.exportedGlobalId;
    delete globalChar.isNew;
    
    // Save to Global database directly (not using saveToVault to avoid closeModals)
    await ipcRenderer.invoke('vault:save', { category: 'characters', id: globalChar.id, data: globalChar });
    
    // Update dbCharacters state immediately
    setDbCharacters(prev => [...prev, globalChar]);
    
    // Mark ONLY the specific project character as exported (by ID match)
    const updatedChars = (currentDoc.characters || []).map(c => {
      if (c.id === projChar.id) {
        console.log('exportToGlobalCharacter: Marking as exported:', c.id, c.name);
        return { ...c, wasExported: true, exportedGlobalId: globalChar.id, exportedAt: new Date().toISOString() };
      }
      return c;
    });
    
    console.log('exportToGlobalCharacter: Updated chars count:', updatedChars.length);
    
    const updatedDoc = {
      ...currentDoc,
      characters: updatedChars,
      updatedAt: new Date().toISOString()
    };
    setCurrentDoc(updatedDoc);
    await ipcRenderer.invoke('vault:save', { category: 'documents', id: currentDoc.id, data: updatedDoc });
    
    return globalChar;
  };

  // State for import modal
  const [showImportCharModal, setShowImportCharModal] = useState(false);
  // State for project character editing
  const [editingProjectChar, setEditingProjectChar] = useState(null);
  // State for delete confirmation (requires typing name) - Project chars
  const [deleteCharConfirm, setDeleteCharConfirm] = useState(null); // { char, inputValue }
  
  // State for import Place modal
  const [showImportPlaceModal, setShowImportPlaceModal] = useState(false);
  
  // Import Global Place to Project
  const importGlobalPlace = async (globalPlace) => {
    if (!currentDoc) return;
    // Clone the global place with new ID
    const importedPlace = {
      ...globalPlace,
      id: 'proj_place_' + Date.now(),
      sourceGlobalId: globalPlace.id, // Track origin
      isLocal: true,
      importedAt: new Date().toISOString()
    };
    const updatedDoc = {
      ...currentDoc,
      places: [...(currentDoc.places || []), importedPlace],
      updatedAt: new Date().toISOString()
    };
    setCurrentDoc(updatedDoc);
    await ipcRenderer.invoke('vault:save', { category: 'documents', id: currentDoc.id, data: updatedDoc });
  };
  
  // Remove Place from Project (keeps Global copy if exists)
  const removePlaceFromProject = async (placeId) => {
    if (!currentDoc) return;
    const updatedDoc = {
      ...currentDoc,
      places: (currentDoc.places || []).filter(p => p.id !== placeId),
      updatedAt: new Date().toISOString()
    };
    setCurrentDoc(updatedDoc);
    await ipcRenderer.invoke('vault:save', { category: 'documents', id: currentDoc.id, data: updatedDoc });
  };
  
  // Helper: Check if place has Global backup (imported or exported)
  const hasGlobalPlaceBackup = (place) => {
    if (place.sourceGlobalId) {
      return dbPlaces.some(g => g.id === place.sourceGlobalId);
    }
    if (place.exportedGlobalId) {
      return dbPlaces.some(g => g.id === place.exportedGlobalId);
    }
    return false;
  };
  
  // Helper: Check if exported Place still exists in Global DB
  // Returns: true if Global copy still exists, false if it was deleted
  const isExportedPlaceStillExists = (place) => {
    if (!place.wasExported || !place.exportedGlobalId) return false;
    return dbPlaces.some(g => g.id === place.exportedGlobalId);
  };
  
  // Helper: Check if place can be exported (not imported and either never exported or Global copy was deleted)
  const canExportPlace = (place) => {
    // If it's imported from Global, can't export
    if (place.sourceGlobalId) return false;
    // If never exported, can export
    if (!place.wasExported) return true;
    // If was exported but Global copy was deleted, can re-export
    if (place.wasExported && !isExportedPlaceStillExists(place)) return true;
    return false;
  };
  
  // Export project Place to Global database
  const exportPlaceToGlobal = async (projPlace) => {
    if (!currentDoc) return null;
    if (!projPlace?.id && !projPlace?.name) {
      console.error('exportPlaceToGlobal: projPlace is missing id/name!', projPlace);
      return null;
    }
    
    console.log('exportPlaceToGlobal: Starting export for', projPlace.id || projPlace.name);
    
    // Create a clean copy for global storage
    const globalPlace = {
      ...projPlace,
      id: 'place_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9), // New global ID
      sourceProjectId: currentDoc?.id,
      sourceProjectTitle: currentDoc?.title,
      isLocal: false,
      exportedAt: new Date().toISOString()
    };
    // Remove project-specific markers
    delete globalPlace.sourceGlobalId;
    delete globalPlace.wasExported;
    delete globalPlace.exportedGlobalId;
    delete globalPlace.projectId;
    
    // Save to Global database
    await ipcRenderer.invoke('vault:save', { category: 'places', id: globalPlace.id, data: globalPlace });
    
    // Update dbPlaces state immediately
    setDbPlaces(prev => [...prev, globalPlace]);
    
    // Mark the project place as exported
    const updatedPlaces = (currentDoc.places || []).map(p => {
      // Match by ID or by name (for places without proper ID)
      if (p.id === projPlace.id || (p.name === projPlace.name && !p.id)) {
        return { ...p, wasExported: true, exportedGlobalId: globalPlace.id, exportedAt: new Date().toISOString() };
      }
      return p;
    });
    
    const updatedDoc = {
      ...currentDoc,
      places: updatedPlaces,
      updatedAt: new Date().toISOString()
    };
    setCurrentDoc(updatedDoc);
    await ipcRenderer.invoke('vault:save', { category: 'documents', id: currentDoc.id, data: updatedDoc });
    
    return globalPlace;
  };
  
  const [deleteGlobalCharConfirm, setDeleteGlobalCharConfirm] = useState(null); // { char, inputValue }

  // Delete global character from Character Page (Soft Delete - Move to Trash)
  const deleteGlobalCharacter = async (charId) => {
    try {
      const char = dbCharacters.find(c => c.id === charId);
      if (!char) return;
      
      const trashedChar = {
        ...char,
        isTrashed: true,
        trashedAt: new Date().toISOString()
      };
      await ipcRenderer.invoke('vault:save', { category: 'characters', id: charId, data: trashedChar });
      setDbCharacters(prev => prev.map(c => c.id === charId ? trashedChar : c));
      await loadVault();
    } catch (err) {
      console.error('Failed to move character to trash:', err);
    }
  };
  
  // State for delete Global Place confirmation  
  const [deleteGlobalPlaceConfirm, setDeleteGlobalPlaceConfirm] = useState(null); // { place, inputValue }
  
  // State for delete Project Place confirmation (in Writer mode sidebar)
  const [deleteProjectPlaceConfirm, setDeleteProjectPlaceConfirm] = useState(null); // { place, inputValue }
  
  // Delete global place from Places Page (Soft Delete - Move to Trash)
  const deleteGlobalPlace = async (placeId) => {
    try {
      const place = dbPlaces.find(p => p.id === placeId);
      if (!place) return;
      
      const trashedPlace = {
        ...place,
        isTrashed: true,
        trashedAt: new Date().toISOString()
      };
      await ipcRenderer.invoke('vault:save', { category: 'places', id: placeId, data: trashedPlace });
      setDbPlaces(prev => prev.map(p => p.id === placeId ? trashedPlace : p));
      await loadVault();
    } catch (err) {
      console.error('Failed to move place to trash:', err);
    }
  };

  // Helper: Check if project character still has a backup in Global database
  // Returns true if Global backup exists, false if it was deleted or never exported
  // IMPORTANT: Check exportedGlobalId FIRST because it's the most recent export
  const hasGlobalBackup = (char) => {
    // Case 1: Has been exported - check by exportedGlobalId (most recent)
    if (char.exportedGlobalId) {
      return dbCharacters.some(g => g.id === char.exportedGlobalId);
    }
    // Case 2: Originally imported from Global - check by sourceGlobalId
    if (char.sourceGlobalId) {
      return dbCharacters.some(g => g.id === char.sourceGlobalId);
    }
    // Case 3: Never exported and not imported - no backup
    return false;
  };

  const handleTabSwitch = async (newTab) => {
    if (activeTab === 'writing' && newTab !== 'writing' && currentDoc) {
      
      // Auto-save current scene content if applicable
      if (selectedScene) {
         try {
             // Use DEEP COPY to ensure we work with fresh data structure
             const manuscript = JSON.parse(JSON.stringify(getManuscript()));
             const { chapterIdx, sceneIdx } = selectedScene;
             
             if (manuscript[chapterIdx]?.scenes?.[sceneIdx]) {
               // USE REF FOR LATEST CONTENT
               manuscript[chapterIdx].scenes[sceneIdx].content = contentRef.current;
               
               // We use direct IPC here to ensure it saves before state clears
               // Also update 'content' (JSON string) of the doc
               const updatedDoc = { 
                   ...currentDoc, 
                   content: JSON.stringify(manuscript), // Ensure content is stringified JSON manuscript
                   updatedAt: new Date().toISOString() 
               };
               await ipcRenderer.invoke('vault:save', { category: 'documents', id: currentDoc.id, data: updatedDoc });
               await loadVault(); 
             }
         } catch (err) {
             console.error("Auto-save failed on tab switch:", err);
         }
      }
      
      // Auto-close document (Hides Writer tab)
      setCurrentDoc(null);
      setSelectedScene(null);
      setSelectedChapter(null);
      setContent('');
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
        await ipcRenderer.invoke('vault:export', { filename, content: bundle });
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
  const closeModals = () => setModals({ active: null, data: null });

  // Save notification state
  const [saveStatus, setSaveStatus] = useState(null); // 'saving' | 'success' | 'error' | null

  // Save current document function
  const saveCurrentDoc = async () => {
    if (!currentDoc) return;
    setSaveStatus('saving');
    try {
      const updatedDoc = { 
        ...currentDoc, 
        content: content, 
        updatedAt: new Date().toISOString() 
      };
      await ipcRenderer.invoke('vault:save', { 
        category: 'documents', 
        id: currentDoc.id, 
        data: updatedDoc 
      });
      setCurrentDoc(updatedDoc);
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
  const [currentPath, setCurrentPath] = useState([]); // Array of folder objects
  const [selection, setSelection] = useState([]); // Array of IDs
  const [clipboard, setClipboard] = useState({ op: null, items: [] }); // { op: 'cut'|'copy', items: [] }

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
        
        // Process move
        const newDocs = [...dbDocuments];
        for (const itemId of clipboard.items) {
             const docIndex = newDocs.findIndex(d => d.id === itemId);
             if (docIndex !== -1) {
                 newDocs[docIndex] = { ...newDocs[docIndex], parentId: targetParentId, updatedAt: new Date().toISOString() };
                 await saveToVault('documents', newDocs[docIndex]);
             }
        }
        setDbDocuments(newDocs);
        setClipboard({ op: null, items: [] });
        setSelection([]);
        loadVault();
      }

      // Delete (Del or Shift+Del)
      if (e.key === 'Delete') {
         if (selection.length === 0) return;
         
         const isPerm = e.shiftKey;
         if (await ipcRenderer.invoke('dialog:confirm', { message: isPerm ? `Permanently delete ${selection.length} items?` : `Move ${selection.length} items to Trash?` })) {
             const newDocs = [...dbDocuments];
             for (const itemId of selection) {
                 if (isPerm) {
                     // In real app, call delete api
                     await ipcRenderer.invoke('vault:delete', { category: 'documents', id: itemId });
                     const idx = newDocs.findIndex(d => d.id === itemId);
                     if (idx !== -1) newDocs.splice(idx, 1);
                 } else {
                     // Soft delete
                     const docIndex = newDocs.findIndex(d => d.id === itemId);
                     if (docIndex !== -1) {
                         newDocs[docIndex] = { ...newDocs[docIndex], isTrashed: true, parentId: 'trash' };
                         await saveToVault('documents', newDocs[docIndex]);
                     }
                 }
             }
             setDbDocuments(newDocs);
             setSelection([]);
             loadVault();
         }
         // Restore focus after native confirm dialog
         ipcRenderer.invoke('window:focus');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, selection, clipboard, currentPath, dbDocuments]);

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
      
      await saveToVault('documents', newPage);
      loadVault();
      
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
                    const updatedDoc = { ...currentDoc, title: editingTitleValue.trim(), updatedAt: new Date().toISOString() };
                    await saveToVault('documents', updatedDoc);
                    setCurrentDoc(updatedDoc);
                    loadVault();
                  }
                  setIsEditingTitle(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.target.blur();
                  if (e.key === 'Escape') { setIsEditingTitle(false); setEditingTitleValue(currentDoc?.title || ''); }
                }}
                autoFocus
                className="bg-transparent text-[10px] font-black text-white uppercase tracking-wider border-b border-indigo-500 outline-none px-1 py-0.5 max-w-[180px]"
              />
            ) : (
              <span 
                className="text-[10px] font-black text-white/80 uppercase tracking-wider truncate max-w-[180px] cursor-pointer hover:text-white transition-colors"
                onDoubleClick={() => {
                  if (currentDoc) {
                    setEditingTitleValue(currentDoc.title);
                    setIsEditingTitle(true);
                  }
                }}
                title="Double-click to rename"
              >
                {currentDoc?.title || 'RAVENVAULT V9.0'}
              </span>
            )}
          </div>

          {/* Center: View Mode Switcher (Scrivener-style) */}
          <div className="absolute left-1/2 -translate-x-1/2 flex items-center">
            <div className="flex bg-black/50 border border-white/10 rounded-lg p-0.5">
              <button 
                onClick={() => setViewMode('document')} 
                className={`p-1.5 px-3 rounded transition-all flex items-center gap-1.5 ${viewMode === 'document' ? 'bg-[#1a1a1a] text-white' : 'text-gray-600 hover:text-white'}`}
                title="Document View"
              >
                <FileText size={12}/>
              </button>
              <button 
                onClick={() => setViewMode('corkboard')} 
                className={`p-1.5 px-3 rounded transition-all flex items-center gap-1.5 ${viewMode === 'corkboard' ? 'bg-[#1a1a1a] text-white' : 'text-gray-600 hover:text-white'}`}
                title="Corkboard View"
              >
                <LayoutGrid size={12}/>
              </button>
              <button 
                onClick={() => setViewMode('outliner')} 
                className={`p-1.5 px-3 rounded transition-all flex items-center gap-1.5 ${viewMode === 'outliner' ? 'bg-[#1a1a1a] text-white' : 'text-gray-600 hover:text-white'}`}
                title="Outliner View"
              >
                <LayoutList size={12}/>
              </button>
              <button 
                onClick={() => setViewMode('timeline')} 
                className={`p-1.5 px-3 rounded transition-all flex items-center gap-1.5 ${viewMode === 'timeline' ? 'bg-amber-600 text-white' : 'text-gray-600 hover:text-amber-400'}`}
                title="Timeline View (Scrivener-style)"
              >
                <GanttChart size={12}/>
              </button>
            </div>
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
             
             {/* Toggle Right Sidebar */}
             <button 
               onClick={() => toggleRightSidebar()} 
               className={`p-1.5 rounded transition-all ${isRightSidebarOpen ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:text-white'}`} 
               title="Toggle Inspector"
             >
               <Info size={14}/>
             </button>
          </div>
        </header>
        )}

        <div className="flex-1 flex overflow-hidden">
          {/* CONTENT AREA */}
          <div className={`flex-1 overflow-y-auto custom-scrollbar bg-[#18181b] ${activeTab === 'writing' || activeTab === 'research' || activeTab === 'canvas' ? 'p-0' : 'p-12'}`}>
                        {/* --- HOME PAGE --- */}
            {activeTab === 'home' && (
              <div className="max-w-5xl mx-auto pb-40 animate-in fade-in duration-500">
                {/* Banner Area */}
                <div className="relative h-48 mb-8 rounded-[2.5rem] overflow-hidden bg-gradient-to-br from-indigo-900/30 via-purple-900/20 to-black border border-white/5 shadow-2xl group">
                  <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1200')] bg-cover bg-center opacity-30 group-hover:opacity-40 transition-opacity"></div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent"></div>
                  <div className="absolute bottom-6 left-8 z-10">
                    <h1 className="text-5xl font-black italic text-white tracking-tighter mb-2">{currentDoc?.title || 'RavenStudio'}</h1>
                    <span className="text-sm text-gray-400 uppercase tracking-widest font-bold">Local Private Workspace</span>
                  </div>
                  <button 
                    onClick={() => setModals({active: 'changeCover', data: null})}
                    className="absolute top-4 right-4 px-4 py-2 bg-black/50 text-white/70 text-[10px] uppercase font-black rounded-full border border-white/10 opacity-0 group-hover:opacity-100 transition-all hover:bg-white hover:text-black"
                  >
                    Change Cover
                  </button>
                </div>

                {/* Breadcrumbs - Compact */}
                <div className="flex items-center gap-2 mb-2 text-sm">
                  <div
                    onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('text-indigo-400'); }}
                    onDragLeave={(e) => { e.currentTarget.classList.remove('text-indigo-400'); }}
                    onDrop={async (e) => {
                         e.preventDefault();
                         e.currentTarget.classList.remove('text-indigo-400');
                         const draggedId = e.dataTransfer.getData("application/raven-doc");
                         if (!draggedId) return;
                         // Move to Root (null parent)
                         const newDocs = [...dbDocuments];
                         const docIndex = newDocs.findIndex(d => d.id === draggedId);
                         if (docIndex !== -1 && newDocs[docIndex].parentId !== null) {
                             newDocs[docIndex] = { ...newDocs[docIndex], parentId: null, updatedAt: new Date().toISOString() };
                             await saveToVault('documents', newDocs[docIndex]);
                             setDbDocuments(newDocs);
                             loadVault();
                         }
                    }}
                  >
                    <button 
                        onClick={() => { setCurrentPath([]); setSelection([]); }}
                        className={`flex items-center gap-1 font-black uppercase tracking-wider transition-colors ${currentPath.length === 0 ? 'text-white' : 'text-gray-500 hover:text-white'}`}
                    >
                        <Home size={14}/> Home
                    </button>
                  </div>
                  {currentPath.map((folder, index) => (
                    <React.Fragment key={folder.id}>
                      <ChevronRight size={12} className="text-gray-700"/>
                      <div
                        onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('text-indigo-400'); }}
                        onDragLeave={(e) => { e.currentTarget.classList.remove('text-indigo-400'); }}
                        onDrop={async (e) => {
                             e.preventDefault();
                             e.currentTarget.classList.remove('text-indigo-400');
                             const draggedId = e.dataTransfer.getData("application/raven-doc");
                             if (!draggedId) return;
                             // Move to this folder ID
                             const targetId = folder.id;
                             const newDocs = [...dbDocuments];
                             const docIndex = newDocs.findIndex(d => d.id === draggedId);
                             if (docIndex !== -1 && newDocs[docIndex].parentId !== targetId) {
                                 newDocs[docIndex] = { ...newDocs[docIndex], parentId: targetId, updatedAt: new Date().toISOString() };
                                 await saveToVault('documents', newDocs[docIndex]);
                                 setDbDocuments(newDocs);
                                 loadVault();
                             }
                        }}
                      >
                        <button 
                            onClick={() => { setCurrentPath(currentPath.slice(0, index + 1)); setSelection([]); }}
                            className={`font-black uppercase tracking-wider transition-colors ${index === currentPath.length - 1 ? 'text-white' : 'text-gray-500 hover:text-white'}`}
                        >
                            {folder.title}
                        </button>
                      </div>
                    </React.Fragment>
                  ))}
                </div>

                {/* Documents Grid */}
                <div 
                    className="mb-8 min-h-[50vh]"
                    onContextMenu={(e) => {
                        e.preventDefault();
                        showContextMenu(e.clientX, e.clientY, { _type: 'empty_area' });
                    }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xs font-black text-gray-500 uppercase tracking-[0.3em]">
                      {currentPath.length > 0 ? currentPath[currentPath.length-1].title : 'All Documents'} ({getVisibleDocs().length})
                    </h3>
                    <div className="flex items-center gap-2">
                       {/* Quick Add Icons */}
                       <div className="flex gap-1">
                         <button 
                           onClick={() => setModals({active: 'newDocument', data: null})}
                           className="p-2 text-indigo-400 hover:text-white hover:bg-indigo-600 rounded-lg transition-all"
                           title="New Document"
                         >
                           <FilePlus size={16}/>
                         </button>
                         <button 
                           onClick={() => setModals({active: 'newFolder', data: null})}
                           className="p-2 text-amber-400 hover:text-white hover:bg-amber-600 rounded-lg transition-all"
                           title="New Folder"
                         >
                           <FolderPlus size={16}/>
                         </button>
                       </div>
                       
                       <div className="w-px h-5 bg-white/10"></div>
                       
                       {/* View Toggles */}
                       {/* View Toggles - Segmented Control */}
                       <div className="flex bg-[#0d0d0d] p-0.5 rounded-lg border border-white/10">
                         <button 
                           onClick={() => setHomeViewMode('grid')} 
                           className={`p-1.5 rounded-md transition-all ${homeViewMode === 'grid' ? 'bg-[#222] text-white shadow-sm' : 'text-gray-600 hover:text-gray-400'}`}
                           title="Grid View"
                         >
                           <LayoutGrid size={14}/>
                         </button>
                         <button 
                           onClick={() => setHomeViewMode('corkboard')} 
                           className={`p-1.5 rounded-md transition-all ${homeViewMode === 'corkboard' ? 'bg-[#222] text-white shadow-sm' : 'text-gray-600 hover:text-gray-400'}`}
                           title="Corkboard View"
                         >
                           <Layers size={14}/>
                         </button>
                         <button 
                           onClick={() => setHomeViewMode('list')} 
                           className={`p-1.5 rounded-md transition-all ${homeViewMode === 'list' ? 'bg-[#222] text-white shadow-sm' : 'text-gray-600 hover:text-gray-400'}`}
                           title="Outliner View"
                         >
                            <List size={14}/>
                         </button>
                       </div>
                  </div>
                </div>

                {getVisibleDocs().length === 0 ? (
                  <div className="border-2 border-dashed border-[#222] rounded-[2rem] p-16 text-center shadow-inner hover:border-indigo-900/30 transition-colors"
                       onDragOver={(e) => e.preventDefault()}
                       onContextMenu={(e) => {
                         e.preventDefault();
                         showContextMenu(e.clientX, e.clientY, { _type: 'empty_area' });
                       }}
                       onDrop={async (e) => {
                         e.preventDefault();
                         const data = e.dataTransfer.getData("application/raven-doc");
                           if (!data) return;
                           const draggedId = data;
                           const currentId = currentPath.length > 0 ? currentPath[currentPath.length - 1].id : null;
                           const newDocs = [...dbDocuments];
                           const docIndex = newDocs.findIndex(d => d.id === draggedId);
                           if (docIndex !== -1 && newDocs[docIndex].parentId !== currentId) {
                               newDocs[docIndex] = { ...newDocs[docIndex], parentId: currentId, updatedAt: new Date().toISOString() };
                               await saveToVault('documents', newDocs[docIndex]);
                               setDbDocuments(newDocs);
                               loadVault();
                           }
                         }}
                    >
                      <FileText size={48} className="mx-auto text-gray-800 mb-4"/>
                      <p className="text-gray-600 text-sm mb-6">Folder นี้ว่างเปล่า</p>
                    </div>
                  ) : homeViewMode === 'grid' ? (
                    /* --- GRID VIEW --- */
                    <div 
                        className="grid gap-4 transition-all duration-200"
                        style={{ gridTemplateColumns: `repeat(${gridScale}, minmax(0, 1fr))` }}
                        onWheel={(e) => {
                            if (e.ctrlKey) {
                                e.preventDefault();
                                if (e.deltaY < 0) {
                                    setGridScale(prev => Math.max(2, prev - 1));
                                } else {
                                    setGridScale(prev => Math.min(6, prev + 1));
                                }
                            }
                        }}
                    >
                      {getVisibleDocs().map(doc => {
                        const isCut = clipboard.op === 'cut' && clipboard.items.includes(doc.id);
                        return (
                        <div 
                          key={doc.id}
                          draggable
                          onDragStart={(e) => {
                              e.dataTransfer.setData("application/raven-doc", doc.id);
                              e.dataTransfer.effectAllowed = "move";
                              if (!selection.includes(doc.id)) {
                                  setSelection([doc.id]);
                              }
                          }}
                          onDragOver={(e) => {
                              if (doc.type === 'folder') {
                                  e.preventDefault(); 
                                  e.currentTarget.classList.add('border-indigo-500', 'bg-indigo-900/20');
                              }
                          }}
                          onDragLeave={(e) => {
                              if (doc.type === 'folder') {
                                  e.currentTarget.classList.remove('border-indigo-500', 'bg-indigo-900/20');
                              }
                          }}
                          onDrop={async (e) => {
                              e.preventDefault();
                              e.currentTarget.classList.remove('border-indigo-500', 'bg-indigo-900/20');
                              const draggedId = e.dataTransfer.getData("application/raven-doc");
                              if (!draggedId || draggedId === doc.id) return;
                              
                              if (doc.type === 'folder') {
                                  const newDocs = [...dbDocuments];
                                  const docIndex = newDocs.findIndex(d => d.id === draggedId);
                                  if (docIndex !== -1) {
                                       newDocs[docIndex] = { ...newDocs[docIndex], parentId: doc.id, updatedAt: new Date().toISOString() };
                                       await saveToVault('documents', newDocs[docIndex]);
                                       setDbDocuments(newDocs);
                                       loadVault();
                                  }
                              }
                          }}
                          onClick={(e) => {
                              if (e.ctrlKey) {
                                  setSelection(prev => prev.includes(doc.id) ? prev.filter(id => id !== doc.id) : [...prev, doc.id]);
                              } else if (settings.singleClickNav) {
                                  if (doc.type === 'folder') {
                                      setCurrentPath([...currentPath, {id: doc.id, title: doc.title}]);
                                      setSelection([]);
                                  } else {
                                      openDocument(doc);
                                  }
                              } else {
                                  setSelection([doc.id]);
                              }
                          }}
                          onDoubleClick={() => {
                              if (!settings.singleClickNav) {
                                  if (doc.type === 'folder') {
                                      setCurrentPath([...currentPath, {id: doc.id, title: doc.title}]);
                                      setSelection([]);
                                  } else {
                                      openDocument(doc);
                                  }
                              }
                          }}
                          onContextMenu={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              showContextMenu(e.clientX, e.clientY, doc);
                          }}
                          className={`bg-[#0d0d0d] border rounded-2xl relative group cursor-pointer transition-all shadow-lg hover:shadow-indigo-900/10 flex flex-col h-auto min-h-[140px] overflow-hidden
                            ${selection.includes(doc.id) ? 'border-indigo-500 ring-1 ring-indigo-500/50 bg-[#15151b]' : 'border-[#1a1a1a] hover:border-indigo-500/50'}
                            ${isCut ? 'opacity-40 grayscale border-dashed border-gray-600' : ''}
                          `}
                        >
                          {/* Label Color Indicator (Top Bar) */}
                           <div className={`h-1.5 w-full ${
                             doc.label === 'red' ? 'bg-red-500' : 
                             doc.label === 'yellow' ? 'bg-yellow-500' : 
                             doc.label === 'green' ? 'bg-green-500' : 
                             doc.label === 'blue' ? 'bg-blue-500' : 
                             doc.label === 'purple' ? 'bg-purple-500' : 
                             'bg-transparent'
                           }`}></div>

                          {/* Content Area */}
                          <div className="flex-1 flex flex-col items-center justify-center p-4">
                            <span className="text-3xl mb-3 drop-shadow-lg transition-transform group-hover:scale-110 duration-300" style={doc.folderColor ? {filter: `drop-shadow(0 0 12px ${doc.folderColor})`} : {}}>{doc.icon || (doc.type === 'folder' ? '📁' : '📄')}</span>
                            <h4 className="text-xs font-black text-white truncate w-full text-center px-2 pointer-events-none mb-2">{doc.title}</h4>
                            
                            {/* Meta Info */}
                            <div className="flex flex-col items-center gap-1.5 w-full">
                                {doc.type === 'folder' ? (
                                  <>
                                    <span className="text-[9px] font-mono text-gray-500 uppercase pointer-events-none tracking-widest">{dbDocuments.filter(d => d.parentId === doc.id).length} ITEMS</span>
                                    {/* Status Pill for Folders */}
                                    <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full border border-white/5 uppercase tracking-wider ${
                                      doc.status === 'done' ? 'bg-green-900/20 text-green-400' :
                                      doc.status === 'final_draft' ? 'bg-emerald-900/20 text-emerald-400' :
                                      doc.status === 'revised_draft' ? 'bg-blue-900/20 text-blue-400' :
                                      doc.status === 'first_draft' ? 'bg-yellow-900/20 text-yellow-400' :
                                      doc.status === 'in_progress' ? 'bg-purple-900/20 text-purple-400' :
                                      'bg-gray-800/50 text-gray-500'
                                    }`}>
                                      {doc.status?.replace('_', ' ') || 'TODO'}
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    {/* Status Pill */}
                                    <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full border border-white/5 uppercase tracking-wider ${
                                      doc.status === 'done' ? 'bg-green-900/20 text-green-400' :
                                      doc.status === 'final_draft' ? 'bg-emerald-900/20 text-emerald-400' :
                                      doc.status === 'revised_draft' ? 'bg-blue-900/20 text-blue-400' :
                                      doc.status === 'first_draft' ? 'bg-yellow-900/20 text-yellow-400' :
                                      doc.status === 'in_progress' ? 'bg-purple-900/20 text-purple-400' :
                                      'bg-gray-800/50 text-gray-500'
                                    }`}>
                                      {doc.status?.replace('_', ' ') || 'TODO'}
                                    </span>
                                    
                                     {/* Word Count */}
                                    <span className="text-[8px] text-gray-600 font-mono">
                                       {(doc.content?.split(/\s+/).filter(Boolean).length || 0)} words
                                    </span>
                                  </>
                                )}
                            </div>
                          </div>
                          
                          {/* Tags Footer (Minimal) */}
                          {(() => {
                            const validTags = (doc.tags || []).filter(tagId => dbTags.some(t => t.id === tagId));
                            if (validTags.length === 0) return null;
                            return (
                              <div className="px-3 pb-3 pt-0 flex flex-wrap justify-center gap-1 pointer-events-none">
                                {validTags.slice(0, 3).map(tagId => {
                                  const tag = dbTags.find(t => t.id === tagId);
                                  return (
                                    <span 
                                      key={tagId}
                                      className="px-1.5 py-0.5 rounded-[4px] text-[7px] font-bold truncate max-w-[60px]"
                                      style={{ 
                                        backgroundColor: (tag?.color || '#666') + '20', 
                                        color: tag?.color || '#888',
                                      }}
                                    >
                                      {tag?.title}
                                    </span>
                                  );
                                })}
                                {validTags.length > 3 && (
                                  <span className="text-[7px] text-gray-600 self-center">+{validTags.length - 3}</span>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      )})}
                    </div>
                  ) : homeViewMode === 'corkboard' ? (
                    /* --- CORKBOARD VIEW (Cards with Synopsis) --- */
                    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {getVisibleDocs().map(doc => {
                        const isCut = clipboard.op === 'cut' && clipboard.items.includes(doc.id);
                        const wordCount = doc.content?.split(/\s+/).filter(Boolean).length || 0;
                        return (
                          <div 
                            key={doc.id}
                            draggable
                            onDragStart={(e) => {
                                e.dataTransfer.setData("application/raven-doc", doc.id);
                                e.dataTransfer.effectAllowed = "move";
                            }}
                            onClick={(e) => {
                                if (settings.singleClickNav && !e.ctrlKey) {
                                    if (doc.type === 'folder') {
                                        setCurrentPath([...currentPath, {id: doc.id, title: doc.title}]);
                                    } else {
                                        openDocument(doc);
                                    }
                                } else if (e.ctrlKey) {
                                    setSelection(prev => prev.includes(doc.id) ? prev.filter(id => id !== doc.id) : [...prev, doc.id]);
                                } else {
                                    setSelection([doc.id]);
                                }
                            }}
                            onDoubleClick={() => {
                                if (!settings.singleClickNav) {
                                    if (doc.type === 'folder') {
                                        setCurrentPath([...currentPath, {id: doc.id, title: doc.title}]);
                                    } else {
                                        openDocument(doc);
                                    }
                                }
                            }}
                            onContextMenu={(e) => {
                                e.preventDefault();
                                showContextMenu(e.clientX, e.clientY, doc);
                            }}
                            className={`bg-[#1a1a1a] border rounded-xl overflow-hidden cursor-pointer group transition-all hover:shadow-lg hover:shadow-indigo-900/10
                              ${selection.includes(doc.id) ? 'border-indigo-500 ring-1 ring-indigo-500/50' : 'border-white/5 hover:border-indigo-500/50'}
                              ${isCut ? 'opacity-40 grayscale' : ''}
                            `}
                          >
                            {/* Label Color Bar */}
                            <div className={`h-1.5 w-full ${
                              doc.label === 'red' ? 'bg-red-500' : 
                              doc.label === 'yellow' ? 'bg-yellow-500' : 
                              doc.label === 'green' ? 'bg-green-500' : 
                              doc.label === 'blue' ? 'bg-blue-500' : 
                              doc.label === 'purple' ? 'bg-purple-500' : 
                              'bg-gray-700'
                            }`}></div>
                            
                            {/* Card Content */}
                            <div className="p-4">
                              {/* Title */}
                              <h4 className="text-sm font-bold text-white mb-2 group-hover:text-indigo-300 transition-colors line-clamp-1 flex items-center gap-2">
                                <span className="text-lg">{doc.icon || (doc.type === 'folder' ? '📁' : '📄')}</span>
                                {doc.title}
                              </h4>
                              
                              {/* Synopsis Preview */}
                              <p className="text-[10px] text-gray-500 leading-relaxed line-clamp-4 mb-3 min-h-[3.5em]">
                                {doc.synopsis || (() => {
                                  if (doc.content?.trim().startsWith('[')) {
                                    try {
                                      const p = JSON.parse(doc.content);
                                      const sCount = p.reduce((acc, ch) => acc + (ch.scenes?.length || 0), 0);
                                      return `${p.length} Chapters • ${sCount} Scenes`;
                                    } catch {
                                      return 'Project Data'; 
                                    }
                                  }
                                  return doc.content?.replace(/<[^>]*>/g, '').substring(0, 150) || 'No content yet...';
                                })()}
                              </p>

                              {/* Tags (Corkboard) */}
                              {(() => {
                                const validTags = (doc.tags || []).filter(tagId => dbTags.some(t => t.id === tagId));
                                if (validTags.length === 0) return null;
                                return (
                                  <div className="flex flex-wrap gap-1 mb-3 pointer-events-none">
                                    {validTags.slice(0, 4).map(tagId => {
                                      const tag = dbTags.find(t => t.id === tagId);
                                      return (
                                        <span 
                                          key={tagId}
                                          className="px-1.5 py-0.5 rounded-[3px] text-[7px] font-bold truncate max-w-[80px]"
                                          style={{ 
                                            backgroundColor: (tag?.color || '#666') + '20', 
                                            color: tag?.color || '#888',
                                          }}
                                        >
                                          {tag?.title}
                                        </span>
                                      );
                                    })}
                                    {validTags.length > 4 && <span className="text-[7px] text-gray-600 self-center">...</span>}
                                  </div>
                                );
                              })()}
                              
                              {/* Footer Meta */}
                              <div className="flex items-center justify-between pt-2 border-t border-white/5">
                                <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full ${
                                  doc.status === 'done' ? 'bg-green-900/30 text-green-400' :
                                  doc.status === 'first_draft' ? 'bg-yellow-900/30 text-yellow-400' :
                                  doc.status === 'revised_draft' ? 'bg-blue-900/30 text-blue-400' :
                                  doc.status === 'in_progress' ? 'bg-purple-900/30 text-purple-400' :
                                  'bg-gray-800 text-gray-500'
                                }`}>
                                  {doc.status?.replace('_', ' ')?.toUpperCase() || 'TODO'}
                                </span>
                                <span className="text-[9px] text-gray-600 font-mono">
                                  {wordCount} words
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* --- OUTLINER VIEW (Scrivener-style Table) --- */
                    <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl overflow-hidden">
                      {/* Table Header */}
                      <div className="sticky top-0 z-10 bg-[#0d0d0d] border-b border-[#1a1a1a] grid grid-cols-12 gap-2 px-4 py-2.5 text-[9px] font-black text-gray-500 uppercase tracking-wider">
                        <div className="col-span-4">Title & Synopsis</div>
                        <div className="col-span-1">Label</div>
                        <div className="col-span-2">Status</div>
                        <div className="col-span-2">Section Type</div>
                        <div className="col-span-1 text-right">Target</div>
                        <div className="col-span-2 text-right">Progress</div>
                      </div>
                      
                      {/* Table Body */}
                      <div className="divide-y divide-[#1a1a1a]">
                        {getVisibleDocs().map(doc => {
                          const isCut = clipboard.op === 'cut' && clipboard.items.includes(doc.id);
                          const wordCount = doc.content?.split(/\s+/).filter(Boolean).length || 0;
                          const targetWords = doc.targetWords || 1000;
                          const progress = Math.min(100, Math.round((wordCount / targetWords) * 100));
                          
                          return (
                            <div 
                              key={doc.id}
                              draggable
                              onDragStart={(e) => {
                                  e.dataTransfer.setData("application/raven-doc", doc.id);
                                  e.dataTransfer.effectAllowed = "move";
                                  if (!selection.includes(doc.id)) {
                                      setSelection([doc.id]);
                                  }
                              }}
                              onDragOver={(e) => {
                                  if (doc.type === 'folder') {
                                      e.preventDefault(); 
                                      e.currentTarget.classList.add('bg-indigo-900/20');
                                  }
                              }}
                              onDragLeave={(e) => {
                                  if (doc.type === 'folder') {
                                      e.currentTarget.classList.remove('bg-indigo-900/20');
                                  }
                              }}
                              onDrop={async (e) => {
                                  if (doc.type === 'folder') {
                                      e.preventDefault();
                                      e.currentTarget.classList.remove('bg-indigo-900/20');
                                      const data = e.dataTransfer.getData("application/raven-doc");
                                      if (!data || data === doc.id) return;
                                      const newDocs = [...dbDocuments];
                                      const index = newDocs.findIndex(d => d.id === data);
                                      if (index !== -1) {
                                          newDocs[index] = { ...newDocs[index], parentId: doc.id, updatedAt: new Date().toISOString() };
                                          await saveToVault('documents', newDocs[index]);
                                          setDbDocuments(newDocs);
                                          loadVault();
                                      }
                                  }
                              }}
                              onClick={(e) => {
                                  if (settings.singleClickNav && !e.ctrlKey && !e.shiftKey) {
                                      if (doc.type === 'folder') {
                                          setCurrentPath([...currentPath, {id: doc.id, title: doc.title}]);
                                          setSelection([]);
                                      } else {
                                          openDocument(doc);
                                      }
                                      return;
                                  }
                                  if (e.ctrlKey) {
                                      if (selection.includes(doc.id)) {
                                          setSelection(selection.filter(id => id !== doc.id));
                                      } else {
                                          setSelection([...selection, doc.id]);
                                      }
                                  } else {
                                      setSelection([doc.id]);
                                  }
                              }}
                              onDoubleClick={() => {
                                  if (!settings.singleClickNav) {
                                      if (doc.type === 'folder') {
                                          setCurrentPath([...currentPath, {id: doc.id, title: doc.title}]);
                                          setSelection([]);
                                      } else {
                                          openDocument(doc);
                                      }
                                  }
                              }}
                              onContextMenu={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  showContextMenu(e.clientX, e.clientY, doc);
                              }}
                              className={`grid grid-cols-12 gap-2 px-4 py-3 cursor-pointer transition-colors
                                ${selection.includes(doc.id) ? 'bg-indigo-900/20' : 'hover:bg-white/5'}
                                ${doc.type === 'folder' ? 'bg-amber-950/5' : ''}
                                ${isCut ? 'opacity-40 grayscale' : ''}
                              `}
                            >
                              {/* Title & Synopsis */}
                              <div className="col-span-4 flex items-start gap-2">
                                <span className="text-lg mt-0.5" style={doc.folderColor ? {filter: `drop-shadow(0 0 6px ${doc.folderColor})`} : {}}>
                                  {doc.icon || (doc.type === 'folder' ? '📁' : '📄')}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-[11px] font-bold text-white truncate">{doc.title}</p>
                                  <p className="text-[9px] text-gray-600 truncate">{doc.synopsis || doc.description || 'No synopsis'}</p>
                                </div>
                              </div>
                              
                              {/* Label */}
                              <div className="col-span-1 flex items-center">
                                <div className={`w-3 h-3 rounded-full ${
                                  doc.label === 'red' ? 'bg-red-500' :
                                  doc.label === 'yellow' ? 'bg-yellow-500' :
                                  doc.label === 'green' ? 'bg-green-500' :
                                  doc.label === 'blue' ? 'bg-blue-500' :
                                  doc.label === 'purple' ? 'bg-purple-500' :
                                  'bg-gray-700 border border-gray-600'
                                }`}></div>
                              </div>
                              
                              {/* Status */}
                              <div className="col-span-2 flex items-center">
                                <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full ${
                                  doc.status === 'done' ? 'bg-green-900/30 text-green-400' :
                                  doc.status === 'final_draft' ? 'bg-emerald-900/30 text-emerald-400' :
                                  doc.status === 'revised_draft' ? 'bg-blue-900/30 text-blue-400' :
                                  doc.status === 'first_draft' ? 'bg-yellow-900/30 text-yellow-400' :
                                  doc.status === 'in_progress' ? 'bg-purple-900/30 text-purple-400' :
                                  'bg-gray-800 text-gray-500'
                                }`}>
                                  {doc.status?.replace('_', ' ')?.toUpperCase() || 'TODO'}
                                </span>
                              </div>
                              
                              {/* Section Type */}
                              <div className="col-span-2 flex items-center">
                                <span className="text-[9px] text-gray-500">
                                  {doc.type === 'folder' ? 'Chapter Header' : 'Scene'}
                                </span>
                              </div>
                              
                              {/* Target */}
                              <div className="col-span-1 flex items-center justify-end">
                                <span className="text-[9px] text-gray-600 font-mono">{targetWords}</span>
                              </div>
                              
                              {/* Progress */}
                              <div className="col-span-2 flex items-center gap-2">
                                <div className="flex-1 h-1.5 bg-[#1a1a1a] rounded-full overflow-hidden">
                                  <div 
                                    className={`h-full rounded-full transition-all ${
                                      progress >= 100 ? 'bg-green-500' :
                                      progress >= 75 ? 'bg-blue-500' :
                                      progress >= 50 ? 'bg-yellow-500' :
                                      'bg-gray-600'
                                    }`}
                                    style={{ width: `${progress}%` }}
                                  ></div>
                                </div>
                                <span className="text-[9px] text-gray-500 font-mono w-10 text-right">
                                  {wordCount}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ====================== TAGS PAGE ====================== */}
            {activeTab === 'tags' && (
              <div className="max-w-6xl mx-auto animate-in fade-in duration-500 py-8 px-4">
                {/* Breadcrumbs */}
                <div className="flex items-center gap-2 mb-6 text-sm">
                  <div 
                    onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('text-purple-400'); }}
                    onDragLeave={(e) => { e.currentTarget.classList.remove('text-purple-400'); }}
                    onDrop={async (e) => {
                         e.preventDefault();
                         e.currentTarget.classList.remove('text-purple-400');
                         const draggedId = e.dataTransfer.getData("application/raven-tag");
                         if (!draggedId) return;
                         const newTags = [...dbTags];
                         const idx = newTags.findIndex(t => t.id === draggedId);
                         if (idx !== -1 && newTags[idx].parentId !== null) {
                             newTags[idx] = { ...newTags[idx], parentId: null, updatedAt: new Date().toISOString() };
                             await saveToVault('tags', newTags[idx]);
                             setDbTags(newTags);
                             loadVault();
                         }
                    }}
                  >
                    <button 
                        onClick={() => setTagPath([])}
                        className={`flex items-center gap-1 font-black uppercase tracking-wider transition-colors ${tagPath.length === 0 ? 'text-white' : 'text-gray-500 hover:text-white'}`}
                    >
                        <Hash size={14}/> Tags
                    </button>
                  </div>
                  {tagPath.map((tag, index) => (
                    <React.Fragment key={tag.id}>
                      <ChevronRight size={12} className="text-gray-700"/>
                      <div
                        onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('text-purple-400'); }}
                        onDragLeave={(e) => { e.currentTarget.classList.remove('text-purple-400'); }}
                        onDrop={async (e) => {
                             e.preventDefault();
                             e.currentTarget.classList.remove('text-purple-400');
                             const draggedId = e.dataTransfer.getData("application/raven-tag");
                             if (!draggedId) return;
                             const targetId = tag.id;
                             const newTags = [...dbTags];
                             const idx = newTags.findIndex(t => t.id === draggedId);
                             if (idx !== -1 && newTags[idx].parentId !== targetId && draggedId !== targetId) {
                                 newTags[idx] = { ...newTags[idx], parentId: targetId, updatedAt: new Date().toISOString() };
                                 await saveToVault('tags', newTags[idx]);
                                 setDbTags(newTags);
                                 loadVault();
                             }
                        }}
                      >
                        <button 
                            onClick={() => setTagPath(tagPath.slice(0, index + 1))}
                            className={`font-black uppercase tracking-wider transition-colors ${index === tagPath.length - 1 ? 'text-white' : 'text-gray-500 hover:text-white'}`}
                        >
                            {tag.title}
                        </button>
                      </div>
                    </React.Fragment>
                  ))}
                </div>

                {/* Section Title */}
                <h3 className="text-xs font-black text-gray-500 uppercase tracking-[0.3em] mb-6">
                  Tags ({dbTags.filter(t => tagPath.length === 0 ? !t.parentId : t.parentId === tagPath[tagPath.length - 1]?.id).length})
                </h3>

                {/* Tags Grid */}
                <div className="grid grid-cols-4 gap-4">
                  {dbTags
                    .filter(t => tagPath.length === 0 ? !t.parentId : t.parentId === tagPath[tagPath.length - 1]?.id)
                    .map(tag => {
                      const childCount = dbTags.filter(t => t.parentId === tag.id).length;
                      return (
                        <div 
                          key={tag.id}
                          draggable
                          onDragStart={(e) => {
                              e.dataTransfer.setData("application/raven-tag", tag.id);
                              e.dataTransfer.effectAllowed = "move";
                          }}
                          onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('border-purple-500', 'bg-purple-900/20'); }}
                          onDragLeave={(e) => { e.currentTarget.classList.remove('border-purple-500', 'bg-purple-900/20'); }}
                          onDrop={async (e) => {
                              e.preventDefault();
                              e.currentTarget.classList.remove('border-purple-500', 'bg-purple-900/20');
                              const draggedId = e.dataTransfer.getData("application/raven-tag");
                              if (!draggedId || draggedId === tag.id) return;
                              const newTags = [...dbTags];
                              const idx = newTags.findIndex(t => t.id === draggedId);
                              if (idx !== -1) {
                                   newTags[idx] = { ...newTags[idx], parentId: tag.id, updatedAt: new Date().toISOString() };
                                   await saveToVault('tags', newTags[idx]);
                                   setDbTags(newTags);
                                   loadVault();
                              }
                          }}
                          onClick={() => {
                              if (settings.singleClickNav) {
                                  setTagPath([...tagPath, { id: tag.id, title: tag.title }]);
                              }
                          }}
                          onDoubleClick={() => {
                            if (!settings.singleClickNav) {
                                setTagPath([...tagPath, { id: tag.id, title: tag.title }]);
                            }
                          }}
                          onContextMenu={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              showContextMenu(e.clientX, e.clientY, { ...tag, _type: 'tag' });
                          }}
                          className="p-4 bg-[#0d0d0d] border border-[#1a1a1a] rounded-2xl cursor-pointer transition-all hover:border-purple-500/50"
                          style={{ borderLeftColor: tag.color || '#3b3b3b', borderLeftWidth: '4px' }}
                        >
                          <div className="flex items-center gap-3 mb-3">
                            <div 
                              className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-black"
                              style={{ backgroundColor: tag.color || '#6366f1' }}
                            >
                              #
                            </div>
                            <h4 className="text-sm font-black text-white truncate">{tag.title}</h4>
                          </div>
                          
                          {/* Child Tags Preview */}
                          <div className="space-y-1">
                            {dbTags.filter(t => t.parentId === tag.id).slice(0, 4).map(child => (
                              <div key={child.id} className="flex items-center gap-2 px-2 py-1 bg-[#111] rounded text-xs text-gray-400 hover:bg-white/5 transition-colors">
                                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: child.color || '#6366f1' }}></span>
                                {child.title}
                              </div>
                            ))}
                            {childCount > 4 && (
                              <div className="text-[10px] text-gray-600 px-2">+{childCount - 4} more</div>
                            )}
                          </div>
                          
                          {/* Add New Tag Button */}
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setModals({ active: 'newTag', data: { parentId: tag.id } });
                            }}
                            className="w-full mt-3 py-1.5 text-[10px] text-gray-600 hover:text-white hover:bg-white/5 rounded transition-colors"
                          >
                            + New Tag
                          </button>
                        </div>
                      );
                    })}
                  
                  {/* Create New Group Card */}
                  <button
                    onClick={() => setModals({ active: 'newTag', data: { parentId: tagPath.length > 0 ? tagPath[tagPath.length - 1].id : null } })}
                    className="p-8 border-2 border-dashed border-[#222] rounded-2xl flex flex-col items-center justify-center gap-3 text-gray-600 hover:border-purple-500/50 hover:text-purple-400 transition-all"
                  >
                    <Plus size={24}/>
                    <span className="text-xs font-black uppercase tracking-wider">Create New {tagPath.length > 0 ? 'Tag' : 'Group'}</span>
                  </button>
                </div>

                {/* Visual Separator */}
                {tagPath.length > 0 && <div className="w-full h-px bg-white/5 my-8"></div>}

                {/* Tagged Documents Grid */}
                {tagPath.length > 0 && (
                  <div>
                    <h3 className="text-xs font-black text-gray-500 uppercase tracking-[0.3em] mb-6">
                       Tagged Items ({allTaggableItems.filter(d => (d.tags||[]).includes(tagPath[tagPath.length-1].id)).length})
                    </h3>
                    
                    <div className="grid grid-cols-4 gap-4">
                        {allTaggableItems.filter(d => (d.tags||[]).includes(tagPath[tagPath.length-1].id)).map(doc => {
                            // Check if it's a research image
                            const isResearchImage = doc._source === 'research' && doc.type === 'file' && 
                                doc.fileType && ['jpg','jpeg','png','webp','gif'].includes(doc.fileType);
                            const isResearchFolder = doc._source === 'research' && doc.type === 'folder';
                            const isCanvas = doc.type === 'canvas' || doc._source === 'canvas';
                            
                            return (
                           <div 
                               key={doc.id} 
                               className={`group relative cursor-pointer transition-all hover:scale-[1.02] overflow-hidden ${
                                   isResearchImage || isCanvas
                                       ? 'aspect-video bg-[#050505] border border-white/10 rounded-xl' 
                                       : 'p-4 bg-[#0d0d0d] border border-white/5 rounded-2xl flex items-center gap-3'
                               } opacity-90 hover:opacity-100 hover:border-indigo-500/50 hover:shadow-xl hover:shadow-indigo-900/10`}
                               onClick={() => {
                                   // Research Images: Open preview directly
                                   if (isResearchImage) {
                                       setTagPreviewItem(doc);
                                   } 
                                   // Research Folders: Navigate to that folder
                                   else if (isResearchFolder) {
                                       navigateToResearchFile({ ...doc, id: doc.id + '/__folder__' }); // Trick to go INTO folder
                                   }
                                   // Home Documents/Folders
                                   else if (doc.type === 'folder') {
                                       setActiveTab('home');
                                       setTimeout(() => {
                                          setCurrentPath([{id: doc.id, title: doc.title}]); 
                                       }, 50);
                                   } 
                                   // Canvas Items
                                   else if (doc.type === 'canvas') {
                                       setActiveTab('canvas');
                                       // Dispatch event after a small delay to ensure CanvasPage is mounted/active
                                       setTimeout(() => {
                                          window.dispatchEvent(new CustomEvent('raven:open-canvas', { detail: { canvasId: doc.id } }));
                                       }, 100);
                                   }
                                   else {
                                       openDocument(doc);
                                   }
                               }}
                           >
                               {/* Research Image with Thumbnail */}
                               {isResearchImage ? (
                                   <>
                                       <img 
                                           src={doc.path} 
                                           className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" 
                                           loading="lazy" 
                                       />
                                       <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
                                       <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <span className="text-[10px] font-mono bg-black/60 text-white px-1.5 py-0.5 rounded backdrop-blur-md uppercase">{doc.fileType}</span>
                                       </div>
                                   </>
                               ) : isCanvas ? (
                                   <div className="w-full h-full relative">
                                       {/* Canvas Background (Cover or Gradient) */}
                                       {doc.cover ? (
                                           <img src={doc.cover} className="w-full h-full object-cover opacity-60 group-hover:opacity-40 transition-all duration-500 group-hover:scale-105" />
                                       ) : (
                                           <div className="absolute inset-0 bg-gradient-to-br from-red-950/30 to-black">
                                                <div className="absolute inset-0 opacity-30">
                                                    <svg className="absolute inset-0 w-full h-full">
                                                        <line x1="25%" y1="25%" x2="67%" y2="33%" stroke="#ef4444" strokeWidth="2" opacity="0.5" />
                                                        <circle cx="25%" cy="25%" r="10" fill="#6366f1" opacity="0.5" />
                                                        <circle cx="67%" cy="33%" r="10" fill="#10b981" opacity="0.5" />
                                                    </svg>
                                                </div>
                                           </div>
                                       )}
                                       
                                       {/* Canvas Overlay Info */}
                                       <div className="absolute inset-0 p-4 flex flex-col justify-end bg-gradient-to-t from-black via-black/50 to-transparent">
                                           <div className="flex items-center gap-2 mb-1">
                                                <Network size={14} className="text-red-500" />
                                                <h4 className="font-bold text-white truncate text-sm">{doc.title || doc.name}</h4>
                                           </div>
                                           
                                           <div className="flex items-center gap-3">
                                               {doc.nodes && (
                                                   <span className="text-[10px] text-gray-400 font-mono flex items-center gap-1">
                                                       <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
                                                       {doc.nodes.length} nodes
                                                   </span>
                                               )}
                                               <span className="text-[10px] text-gray-500 font-mono">CANVAS</span>
                                           </div>
                                       </div>
                                       
                                       {/* Tags on Canvas Card */}
                                       <div className="absolute top-2 right-2 flex gap-1 justify-end flex-wrap max-w-[80%]">
                                            {doc.tags && doc.tags.slice(0, 3).map((tagId, i) => {
                                                const tagObj = dbTags.find(t => t.id === tagId);
                                                return tagObj ? (
                                                    <div key={i} className="w-2 h-2 rounded-full ring-1 ring-white/10" style={{ backgroundColor: tagObj.color }} title={tagObj.title}></div>
                                                ) : null;
                                            })}
                                       </div>
                                   </div>
                               ) : (
                                   // Normal Document / Folder
                                   <>
                                       <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                                            doc.type === 'folder' || isResearchFolder ? 'bg-amber-500/10 text-amber-500' : 'bg-indigo-500/10 text-indigo-500'
                                       }`}>
                                           {doc.type === 'folder' || isResearchFolder ? (
                                               <Folder size={20} />
                                           ) : (
                                               <FileText size={20} />
                                           )}
                                       </div>
                                       <div className="flex-1 min-w-0">
                                           <h4 className="text-sm font-bold text-gray-200 truncate group-hover:text-white transition-colors">
                                               {doc.title || doc.name}
                                           </h4>
                                           <div className="flex items-center gap-2 mt-0.5">
                                               <span className="text-[10px] text-gray-500 font-mono uppercase">
                                                   {doc.type === 'folder' ? 'FOLDER' : 'DOC'}
                                               </span>
                                               {doc.tags && doc.tags.length > 0 && (
                                                   <div className="flex gap-1">
                                                       {doc.tags.slice(0, 2).map((tagId, i) => {
                                                            const tagObj = dbTags.find(t => t.id === tagId);
                                                            return (
                                                                <div key={i} className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: tagObj?.color || '#555' }}></div>
                                                            );
                                                       })}
                                                   </div>
                                               )}
                                           </div>
                                       </div>
                                   </>
                               )}
                           </div>
                        )})}
                        {allTaggableItems.filter(d => (d.tags||[]).includes(tagPath[tagPath.length-1].id)).length === 0 && (
                            <div className="col-span-4 text-center text-gray-600 py-4 italic text-xs">No items tagged with this tag</div>
                        )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* === TAG PREVIEW MODAL === */}
            {tagPreviewItem && (
                <div 
                    className="fixed inset-0 z-[500] flex items-center justify-center bg-black/90 backdrop-blur-sm animate-in fade-in duration-200"
                    onClick={() => setTagPreviewItem(null)}
                >
                    <div className="relative max-w-[90vw] max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
                        {/* Close Button */}
                        <button 
                            onClick={() => setTagPreviewItem(null)}
                            className="absolute -top-10 right-0 p-2 text-gray-400 hover:text-white transition-colors"
                        >
                            <X size={24} />
                        </button>
                        
                        {/* Image */}
                        <img 
                            src={tagPreviewItem.path} 
                            className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl" 
                        />
                        
                        {/* Bottom Info Bar */}
                        <div className="absolute inset-x-0 -bottom-12 flex items-center justify-between">
                            <div>
                                <h3 className="text-sm font-bold text-white">{tagPreviewItem.name}</h3>
                                <p className="text-xs text-gray-500">{tagPreviewItem.id}</p>
                            </div>
                            <button 
                                onClick={() => {
                                    navigateToResearchFile(tagPreviewItem);
                                    setTagPreviewItem(null);
                                }}
                                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-bold transition-colors"
                            >
                                <ExternalLink size={14} /> Open Location
                            </button>
                        </div>
                    </div>
                </div>
            )}

                        {/* ====================== SETTINGS PAGE ====================== */}
            {/* === PHASE 4: Extracted to separate component === */}
            {activeTab === 'settings' && <SettingsPage />}

            {/* ====================== TRASH PAGE ====================== */}
            {activeTab === 'trash' && (
              <div className="flex-1 overflow-auto p-8 custom-scrollbar">
                <div className="max-w-5xl mx-auto">
                  <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-red-900/20 rounded-2xl flex items-center justify-center border border-red-900/30">
                        <Trash2 size={28} className="text-red-500" />
                      </div>
                      <div>
                        <h1 className="text-2xl font-black text-white uppercase tracking-wider">Trash</h1>
                        <p className="text-xs text-gray-500">Items moved here can be restored or permanently deleted</p>
                      </div>
                    </div>
                    
                    {/* Empty Trash Button - Always at top-right */}
                    {(() => {
                      const hasTrash = dbDocuments.some(d => d.isTrashed) || 
                                       (dbCanvases || []).some(c => c.isTrashed) || 
                                       (dbPlaces || []).some(p => p.isTrashed) || 
                                       (dbCharacters || []).some(c => c.isTrashed);
                      return hasTrash ? (
                        <button 
                          onClick={async () => {
                            if (await ipcRenderer.invoke('dialog:confirm', { message: 'Permanently delete ALL items in trash? This cannot be undone.' })) {
                              // Delete all trashed items
                              const trashedDocs = dbDocuments.filter(d => d.isTrashed);
                              const trashedCanvases = (dbCanvases || []).filter(c => c.isTrashed);
                              const trashedPlaces = (dbPlaces || []).filter(p => p.isTrashed);
                              const trashedChars = (dbCharacters || []).filter(c => c.isTrashed);
                              
                              for (const doc of trashedDocs) {
                                await ipcRenderer.invoke('vault:delete', { category: 'documents', id: doc.id });
                              }
                              for (const canvas of trashedCanvases) {
                                await ipcRenderer.invoke('vault:delete', { category: 'canvases', id: canvas.id });
                              }
                              for (const place of trashedPlaces) {
                                await ipcRenderer.invoke('vault:delete', { category: 'places', id: place.id });
                              }
                              for (const char of trashedChars) {
                                await ipcRenderer.invoke('vault:delete', { category: 'characters', id: char.id });
                              }
                              
                              loadVault();
                            }
                          }}
                          className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 transition-colors shadow-lg shadow-red-900/30"
                        >
                          <Trash2 size={14} /> Empty Trash
                        </button>
                      ) : null;
                    })()}
                  </div>

                  {/* Trashed Documents */}
                  {(() => {
                    const trashedDocs = dbDocuments.filter(d => d.isTrashed);
                    const trashedCanvases = (dbCanvases || []).filter(c => c.isTrashed);
                    const trashedPlaces = (dbPlaces || []).filter(p => p.isTrashed);
                    const trashedChars = (dbCharacters || []).filter(c => c.isTrashed);

                    const allTrashed = [
                      ...trashedDocs.map(d => ({ ...d, _category: 'documents', _type: 'document' })),
                      ...trashedCanvases.map(c => ({ ...c, _category: 'canvases', _type: 'canvas', title: c.name })),
                      ...trashedPlaces.map(p => ({ ...p, _category: 'places', _type: 'place', title: p.name })),
                      ...trashedChars.map(c => ({ ...c, _category: 'characters', _type: 'character', title: c.name }))
                    ];

                    return allTrashed.length === 0 ? (
                      <div className="text-center py-20">
                        <Trash2 size={64} className="mx-auto text-gray-800 mb-6" />
                        <h2 className="text-xl font-bold text-gray-600 mb-2">Trash is Empty</h2>
                        <p className="text-sm text-gray-700">Items you delete will appear here</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-4">
                        {allTrashed.map(item => (
                          <div 
                            key={item.id} 
                            className="relative p-4 bg-[#0d0d0d] border border-red-900/20 rounded-xl group hover:border-red-500/50 transition-colors"
                          >
                            {/* Type Badge */}
                            <div className={`absolute top-3 right-3 text-[8px] font-bold uppercase px-2 py-0.5 rounded-full ${
                              item._type === 'canvas' ? 'bg-red-900/30 text-red-400' :
                              item._type === 'place' ? 'bg-emerald-900/30 text-emerald-400' :
                              item._type === 'character' ? 'bg-indigo-900/30 text-indigo-400' :
                              'bg-gray-800 text-gray-500'
                            }`}>
                              {item._type}
                            </div>
                            
                            <div className="flex items-center gap-3 mb-3">
                              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                                item._type === 'canvas' ? 'bg-red-900/20 text-red-500' :
                                item._type === 'place' ? 'bg-emerald-900/20 text-emerald-500' :
                                item._type === 'character' ? 'bg-indigo-900/20 text-indigo-500' :
                                item.type === 'folder' ? 'bg-amber-900/20 text-amber-500' :
                                'bg-gray-800 text-gray-500'
                              }`}>
                                {item._type === 'canvas' ? <Network size={20} /> :
                                 item._type === 'place' ? <MapPin size={20} /> :
                                 item._type === 'character' ? <Users size={20} /> :
                                 item.type === 'folder' ? <Folder size={20} /> :
                                 <FileText size={20} />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="text-sm font-bold text-white truncate">{item.title}</h4>
                                <p className="text-[10px] text-gray-600">
                                  Deleted: {item.trashedAt ? new Date(item.trashedAt).toLocaleDateString() : 'Unknown'}
                                </p>
                              </div>
                            </div>
                            
                            {/* Actions */}
                            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button 
                                onClick={async () => {
                                  // Restore
                                  const restored = { ...item, isTrashed: false, trashedAt: null };
                                  delete restored._category;
                                  delete restored._type;
                                  await ipcRenderer.invoke('vault:save', { category: item._category, id: item.id, data: restored });
                                  loadVault();
                                }}
                                className="flex-1 py-2 text-xs font-bold text-emerald-400 bg-emerald-900/10 hover:bg-emerald-900/30 rounded-lg transition-colors flex items-center justify-center gap-1"
                              >
                                <RotateCcw size={12} /> Restore
                              </button>
                              <button 
                                onClick={async () => {
                                  // Permanent Delete
                                  if (await ipcRenderer.invoke('dialog:confirm', { message: `Permanently delete "${item.title}"? This cannot be undone.` })) {
                                    await ipcRenderer.invoke('vault:delete', { category: item._category, id: item.id });
                                    loadVault();
                                  }
                                }}
                                className="flex-1 py-2 text-xs font-bold text-red-400 bg-red-900/10 hover:bg-red-900/30 rounded-lg transition-colors flex items-center justify-center gap-1"
                              >
                                <Trash2 size={12} /> Delete Forever
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()} 
                </div>
              </div>
            )}

            {activeTab === 'writing' && !currentDoc && (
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
                     
                     <button 
                       onClick={() => setActiveTab('home')}
                       className="px-6 py-2 bg-[#1a1a1a] hover:bg-[#222] text-xs font-black uppercase tracking-widest text-indigo-400 hover:text-white rounded-full border border-white/5 transition-all shadow-lg hover:shadow-indigo-900/20 flex items-center gap-2 mx-auto"
                     >
                       <ArrowLeft size={12}/> Go to Home
                     </button>
                 </div>
              </div>
            )}

            {activeTab === 'writing' && currentDoc && (
              <div className="flex w-full h-full overflow-hidden">
                  {/* Left: Scrivener-style Binder Sidebar (Project-specific) */}
                  {isBinderOpen && (
                  <div className="w-56 bg-[#0a0a0a] border-r border-[#1a1a1a] flex flex-col h-full flex-shrink-0 transition-all duration-300">
                    {/* Binder Header - Project Title */}
                    <div className="h-9 flex items-center px-3 border-b border-[#1a1a1a] bg-[#080808]">
                      <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest truncate flex-1">{currentDoc.title}</span>
                      <button onClick={() => setBinderOpen(false)} className="text-gray-500 hover:text-white p-1 rounded hover:bg-white/10">
                        <ArrowLeft size={12}/>
                      </button>
                    </div>
                    
                    {/* Binder Tree - Scrivener Structure */}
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
                            const isExpanded = expandedChapters[chapterIdx] !== false; // Default true
                            return (
                            <div key={chapter.id || chapterIdx} className="group/chapter">
                              {/* Chapter Row */}
                              {isRenamingBinder?.type === 'chapter' && isRenamingBinder?.chapterIdx === chapterIdx ? (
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
                                  onMouseDown={(e) => e.stopPropagation()}
                                  className="w-full mx-1 px-2 py-1 bg-[#111] border border-indigo-500 rounded text-[11px] text-white outline-none"
                                />
                              ) : (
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
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      addScene(chapterIdx);
                                    }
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
                              )}
                              
                              {/* Scenes - Render only if expanded */}
                              {isExpanded && (
                                <div className="ml-4 border-l border-[#1a1a1a]/50">
                                  {(chapter.scenes || []).map((scene, sceneIdx) => (
                                    isRenamingBinder?.type === 'scene' && isRenamingBinder?.chapterIdx === chapterIdx && isRenamingBinder?.sceneIdx === sceneIdx ? (
                                      <input
                                        key={scene.id || sceneIdx}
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
                                        onMouseDown={(e) => e.stopPropagation()}
                                        className="w-full mx-1 px-2 py-0.5 bg-[#111] border border-indigo-500 rounded text-[10px] text-white outline-none"
                                      />
                                    ) : (
                                      <div 
                                        key={scene.id || sceneIdx}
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
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            e.stopPropagation();
                                            addScene(chapterIdx);
                                          }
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
                                    )
                                  ))}
                                </div>
                              )}
                            </div>
                            );
                          })}
                        </div>
                      </div>
                      {/* CHARACTERS Section (Enhanced) */}
                      <div className="px-2 mb-3">
                        <div className="flex items-center gap-2 px-2 py-1.5 text-[10px] font-black text-blue-400 uppercase tracking-wider cursor-pointer hover:bg-white/5 rounded group">
                          <Users size={14}/>
                          <span className="flex-1">ตัวละคร</span>
                          {/* Action Buttons */}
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
                            (currentDoc.characters || []).map((char, idx) => {
                              // Safety: Ensure char has an ID (fallback for legacy data)
                              if (!char.id) {
                                console.warn('Character missing ID:', char);
                                char.id = `legacy_char_${idx}_${Date.now()}`;
                              }
                              return (
                                <div 
                                  key={char.id} 
                                  onClick={() => setEditingProjectChar(char)}
                                  onContextMenu={async (e) => {
                                    e.preventDefault();
                                    // Simple context menu via confirm for now
                                    const action = await ipcRenderer.invoke('dialog:confirm', { message: `${char.name}\n\n[OK] = แก้ไข\n[Cancel] = ลบ/Export (ใช้ปุ่มใน Modal)` });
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
                                  {/* Indicator: Show actual backup status */}
                                  {(() => {
                                    const hasBackup = hasGlobalBackup(char);
                                    // Priority 1: Has exportedGlobalId = was exported
                                    if (char.exportedGlobalId && hasBackup) {
                                      return <span className="text-[7px] text-green-500" title="ส่งออกแล้ว">✓</span>;
                                    }
                                    // Priority 2: Has sourceGlobalId only = imported, never re-exported
                                    if (char.sourceGlobalId && !char.exportedGlobalId && hasBackup) {
                                      return <span className="text-[7px] text-indigo-500" title="นำเข้าจาก Global">●</span>;
                                    }
                                    // Priority 3: Had backup but now it's gone
                                    if ((char.sourceGlobalId || char.exportedGlobalId) && !hasBackup) {
                                      return <span className="text-[7px] text-red-500" title="ต้นทางถูกลบแล้ว">⚠</span>;
                                    }
                                    // No indicator for new chars that never had any backup
                                    return null;
                                  })()}
                                  {/* Action Button: Uses hasGlobalBackup() for accurate state */}
                                  {hasGlobalBackup(char) ? (
                                    // Has backup in Global: Remove from project (no confirmation)
                                    <button 
                                      onClick={(e) => { e.stopPropagation(); removeFromProject(char.id); }}
                                      className="p-0.5 text-gray-700 hover:text-indigo-400 opacity-0 group-hover/char:opacity-100 transition-opacity"
                                      title="นำออกจากโปรเจค (ยังมีสำเนาใน Global)"
                                    >
                                      <ArrowLeft size={10}/>
                                    </button>
                                  ) : (
                                    // No backup: Delete (requires confirmation)
                                    <button 
                                      onClick={(e) => { e.stopPropagation(); setDeleteCharConfirm({ char, inputValue: '' }); }}
                                      className="p-0.5 text-gray-700 hover:text-red-500 opacity-0 group-hover/char:opacity-100 transition-opacity"
                                      title="ลบตัวละคร (ไม่มีสำเนาใน Global)"
                                    >
                                      <Trash2 size={10}/>
                                    </button>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                      
                      {/* PLACES Section */}
                      <div className="px-2 mb-3">
                        <div className="flex items-center gap-2 px-2 py-1.5 text-[10px] font-black text-emerald-400 uppercase tracking-wider cursor-pointer hover:bg-white/5 rounded group">
                          <MapPin size={14}/>
                          <span className="flex-1">Places</span>
                          {/* Action Buttons */}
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
                              <div 
                                key={place.id || `place_${idx}`} 
                                className="relative group/place"
                              >
                                  <div 
                                    className={`flex items-center gap-2 px-2 py-1 mx-1 rounded cursor-pointer transition-colors ${quickViewPlace && (quickViewPlace.id === place.id || quickViewPlace.name === place.name) ? 'bg-emerald-900/40 text-white' : 'text-gray-500 hover:bg-white/5 hover:text-white'}`}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        // Toggle: if same place, close. Otherwise open new one
                                        const isSame = quickViewPlace && (quickViewPlace.id === place.id || quickViewPlace.name === place.name);
                                        setQuickViewPlace(isSame ? null : { ...place });
                                    }}
                                  >
                                    <span className="text-xs">📍</span>
                                    <span className="text-[10px] truncate flex-1">{place.name}</span>
                                    
                                    {/* Indicator: Show if imported from Global */}
                                    {place.sourceGlobalId && hasGlobalPlaceBackup(place) && (
                                      <span className="text-[7px] text-indigo-500" title="นำเข้าจาก Global">●</span>
                                    )}
                                    
                                    {/* Indicator: Show if exported to Global and still exists */}
                                    {place.wasExported && isExportedPlaceStillExists(place) && (
                                      <span className="text-[7px] text-green-500" title="ส่งออกไป Global แล้ว">✓</span>
                                    )}
                                    
                                    {/* Warning: Exported but Global copy was deleted */}
                                    {place.wasExported && !isExportedPlaceStillExists(place) && (
                                      <span className="text-[7px] text-orange-500" title="สำเนา Global ถูกลบแล้ว">⚠</span>
                                    )}
                                    
                                    {/* Action Button: Export/Re-export to Global */}
                                    {canExportPlace(place) && (
                                      <button 
                                        onClick={async (e) => { 
                                          e.stopPropagation(); 
                                          await exportPlaceToGlobal(place);
                                          setTimeout(() => window.focus(), 100);
                                        }}
                                        className="p-0.5 text-gray-700 hover:text-green-400 opacity-0 group-hover/place:opacity-100 transition-opacity"
                                        title={place.wasExported ? "ส่งออกไป Global อีกครั้ง" : "ส่งออกไป Global"}
                                      >
                                        <Share2 size={10}/>
                                      </button>
                                    )}
                                    
                                    {/* Action Button: Remove from project */}
                                    {hasGlobalPlaceBackup(place) ? (
                                      <button 
                                        onClick={(e) => { 
                                          e.stopPropagation(); 
                                          removePlaceFromProject(place.id);
                                          setTimeout(() => window.focus(), 100); // Restore focus
                                        }}
                                        className="p-0.5 text-gray-700 hover:text-indigo-400 opacity-0 group-hover/place:opacity-100 transition-opacity"
                                        title="นำออกจากโปรเจค (ยังมีสำเนาใน Global)"
                                      >
                                        <ArrowLeft size={10}/>
                                      </button>
                                    ) : (
                                      <button 
                                        onClick={(e) => { 
                                          e.stopPropagation(); 
                                          // Open confirmation modal (type name to confirm)
                                          setDeleteProjectPlaceConfirm({ place, inputValue: '' });
                                        }}
                                        className="p-0.5 text-gray-700 hover:text-red-500 opacity-0 group-hover/place:opacity-100 transition-opacity"
                                        title="ลบสถานที่ (ไม่มีสำเนาใน Global)"
                                      >
                                        <Trash2 size={10}/>
                                      </button>
                                    )}
                                  </div>
                              </div>
                            ))
                          )}
                        </div>
                        
                        {/* QUICK VIEW POPUP - Rendered OUTSIDE the loop for reliable close behavior */}
                        {quickViewPlace && (
                          <>
                            {/* Backdrop - Click to close */}
                            <div 
                              className="fixed inset-0 bg-transparent z-[199]"
                              onClick={() => setQuickViewPlace(null)}
                            />
                            <div 
                              className="fixed left-64 ml-4 w-72 bg-[#0a0a0a] border border-emerald-500/30 rounded-xl p-0 shadow-[0_0_50px_rgba(0,0,0,0.8)] z-[200] animate-in fade-in slide-in-from-left-2 duration-200 overflow-hidden" 
                              style={{ top: Math.max(100, Math.min(window.innerHeight - 350, 200)) }}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {/* Cover Image Header */}
                              <div className="h-32 w-full bg-cover bg-center relative" style={{ backgroundImage: quickViewPlace.cover ? `url(${quickViewPlace.cover})` : 'none' }}>
                                  {!quickViewPlace.cover && <div className="absolute inset-0 bg-emerald-900/20"></div>}
                                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent"></div>
                                  <div className="absolute bottom-4 left-5 right-5">
                                      <h4 className="text-xl font-black text-white italic tracking-tighter leading-none mb-2 shadow-black drop-shadow-md">{quickViewPlace.name}</h4>
                                      <span className="text-[9px] bg-black/60 backdrop-blur px-2 py-1 rounded text-emerald-400 font-bold border border-emerald-900/50 uppercase tracking-widest">{quickViewPlace.type || 'Unknown Type'}</span>
                                  </div>
                                  {/* Close Button */}
                                  <button 
                                    onClick={(e) => { e.stopPropagation(); setQuickViewPlace(null); }} 
                                    className="absolute top-3 right-3 p-1.5 bg-black/40 backdrop-blur-md rounded-full text-white/70 hover:text-white hover:bg-black/80 border border-white/5"
                                  >
                                    <Minus size={14}/>
                                  </button>
                              </div>
                              
                              <div className="p-5 space-y-5">
                                  {/* Atmosphere Grid */}
                                  <div className="grid grid-cols-2 gap-4">
                                     <div className="space-y-1">
                                        <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider block">Lighting</span>
                                        <div className="flex items-center gap-1.5 text-xs text-amber-200 font-bold">
                                            <Sun size={12} className="text-amber-500"/> {quickViewPlace.lighting || quickViewPlace.atmosphere?.lighting || 'N/A'}
                                        </div>
                                     </div>
                                     <div className="space-y-1">
                                        <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider block">Scent</span>
                                        <div className="flex items-center gap-1.5 text-xs text-cyan-200 font-bold">
                                            <Wind size={12} className="text-cyan-500"/> {quickViewPlace.scent || quickViewPlace.atmosphere?.scent || 'N/A'}
                                        </div>
                                     </div>
                                  </div>
                                  
                                  {(quickViewPlace.soundscape || quickViewPlace.atmosphere?.soundscape) && (
                                    <div className="p-3 bg-white/5 rounded-lg border border-white/5">
                                        <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider block mb-1">Soundscape</span>
                                        <p className="text-[10px] text-gray-300 italic">"{quickViewPlace.soundscape || quickViewPlace.atmosphere?.soundscape}"</p>
                                    </div>
                                  )}
                                  
                                  <div className="pt-2 flex flex-col gap-2">
                                      <button 
                                          onClick={() => {
                                              setModals({ active: 'editPlace', data: { ...quickViewPlace, projectId: currentDoc?.id } });
                                              setQuickViewPlace(null);
                                          }}
                                          className="w-full py-2.5 bg-emerald-900/10 hover:bg-emerald-600 text-emerald-500 hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest border border-emerald-900/30 transition-all flex items-center justify-center gap-2"
                                      >
                                          <Edit3 size={12}/> Access Full Profile
                                      </button>
                                      
                                      {/* Export to Global Button - Show for places that can be exported or re-exported */}
                                      {canExportPlace(quickViewPlace) && (
                                        <button 
                                            onClick={async () => {
                                                await exportPlaceToGlobal(quickViewPlace);
                                                setQuickViewPlace(null);
                                                setTimeout(() => window.focus(), 100);
                                            }}
                                            className="w-full py-2 bg-green-900/10 hover:bg-green-600 text-green-500 hover:text-white rounded-xl text-[9px] font-bold uppercase tracking-widest border border-green-900/30 transition-all flex items-center justify-center gap-2"
                                        >
                                            <Share2 size={12}/> {quickViewPlace.wasExported ? 'Re-export to Global' : 'Export to Global'}
                                        </button>
                                      )}
                                      
                                      {/* Already Exported and Global copy still exists */}
                                      {quickViewPlace.wasExported && isExportedPlaceStillExists(quickViewPlace) && (
                                        <div className="text-center text-[9px] text-green-400/70 italic py-1">
                                          ✓ ส่งออกไป Global แล้ว
                                        </div>
                                      )}
                                      
                                      {/* Warning: Exported but Global copy was deleted */}
                                      {quickViewPlace.wasExported && !isExportedPlaceStillExists(quickViewPlace) && (
                                        <div className="text-center text-[9px] text-orange-400/80 italic py-1">
                                          ⚠ สำเนา Global ถูกลบแล้ว - กดปุ่มด้านบนเพื่อส่งออกอีกครั้ง
                                        </div>
                                      )}
                                  </div>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                      
                      {/* FRONT MATTER Section */}
                      <div className="px-2 mb-3">
                        <div className="flex items-center gap-2 px-2 py-1.5 text-[10px] font-black text-purple-400 uppercase tracking-wider cursor-pointer hover:bg-white/5 rounded">
                          <Layers size={14}/>
                          <span>Front Matter</span>
                        </div>
                      </div>
                      
                      {/* NOTES Section */}
                      <div className="px-2 mb-3">
                        <div className="flex items-center gap-2 px-2 py-1.5 text-[10px] font-black text-yellow-400 uppercase tracking-wider cursor-pointer hover:bg-white/5 rounded">
                          <StickyNote size={14}/>
                          <span>Notes</span>
                        </div>
                        <div className="ml-4 border-l border-[#1a1a1a]/50">
                          {(currentDoc.notes || []).length === 0 ? (
                            <div className="text-[9px] text-gray-700 px-2 py-1 italic">No notes yet</div>
                          ) : (
                            (currentDoc.notes || []).map((note, idx) => (
                              <div key={idx} className="flex items-center gap-2 px-2 py-1 mx-1 rounded cursor-pointer text-gray-500 hover:bg-white/5 hover:text-white">
                                <span className="text-xs">📝</span>
                                <span className="text-[10px] truncate">{note.title}</span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                      
                      {/* RESEARCH Section */}
                      <div className="px-2 mb-3">
                        <div className="flex items-center gap-2 px-2 py-1.5 text-[10px] font-black text-cyan-400 uppercase tracking-wider cursor-pointer hover:bg-white/5 rounded group">
                          <FileSearch size={14}/>
                          <span className="flex-1">Research</span>
                          {/* Add from Research button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              // Open Research Browser Modal
                              setResearchBrowserModal({
                                isOpen: true,
                                insertCallback: async (imageUrl, imageName) => {
                                  // 1. Insert into editor if we have one
                                  if (editorRef) {
                                    editorRef.chain().focus().setImage({ src: imageUrl }).run();
                                    console.log('📸 Inserted image from Research:', imageUrl);
                                  }
                                  
                                  // 2. Add to currentDoc.research (like Places/Characters)
                                  if (currentDoc) {
                                    const researchItem = {
                                      id: 'res_' + Date.now(),
                                      title: imageName || imageUrl.split('/').pop(),
                                      path: imageUrl,
                                      type: 'image',
                                      addedAt: new Date().toISOString()
                                    };
                                    
                                    const existingResearch = currentDoc.research || [];
                                    // Don't add duplicates
                                    if (!existingResearch.some(r => r.path === imageUrl)) {
                                      const updatedDoc = {
                                        ...currentDoc,
                                        research: [...existingResearch, researchItem],
                                        updatedAt: new Date().toISOString()
                                      };
                                      setCurrentDoc(updatedDoc);
                                      await saveToVault('documents', updatedDoc);
                                      console.log('📚 Added to Research references:', researchItem.title);
                                    }
                                  }
                                }
                              });
                            }}
                            className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-cyan-500/20 text-cyan-400 transition-all"
                            title="แทรกรูปจาก Research"
                          >
                            <Plus size={12}/>
                          </button>
                        </div>
                        <div className="ml-4 border-l border-[#1a1a1a]/50">
                          {(currentDoc.research || []).length === 0 ? (
                            <div className="text-[9px] text-gray-700 px-2 py-1 italic">No research yet</div>
                          ) : (
                            (currentDoc.research || []).map((res, idx) => (
                              <div 
                                key={res.id || idx} 
                                className="flex items-center gap-2 px-2 py-1 mx-1 rounded cursor-pointer text-gray-500 hover:bg-white/5 hover:text-white group/item"
                                onClick={() => {
                                  // Click to insert into editor again
                                  if (editorRef && res.path) {
                                    editorRef.chain().focus().setImage({ src: res.path }).run();
                                  }
                                }}
                              >
                                <span className="text-xs">{res.type === 'image' ? '🖼️' : '🔗'}</span>
                                <span className="text-[10px] truncate flex-1">{res.title}</span>
                                {/* Delete button */}
                                <button
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    const updatedResearch = (currentDoc.research || []).filter(r => r.id !== res.id);
                                    const updatedDoc = { ...currentDoc, research: updatedResearch, updatedAt: new Date().toISOString() };
                                    setCurrentDoc(updatedDoc);
                                    await saveToVault('documents', updatedDoc);
                                  }}
                                  className="p-0.5 rounded opacity-0 group-hover/item:opacity-100 hover:bg-red-500/20 text-red-400 transition-all"
                                  title="ลบ"
                                >
                                  <X size={10}/>
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                      
                      {/* TRASH Section */}
                      <div className="px-2 mb-3 border-t border-[#1a1a1a] pt-2 mt-2">
                        <div className="flex items-center gap-2 px-2 py-1.5 text-[10px] font-black text-gray-600 uppercase tracking-wider cursor-pointer hover:bg-white/5 rounded group">
                          <Trash2 size={14}/>
                          <span className="flex-1">Trash ({(currentDoc.trash || []).length})</span>
                          {/* Trash Actions */}
                          {(currentDoc.trash || []).length > 0 && (
                            <div className="hidden group-hover:flex items-center gap-1">
                              <button 
                                onClick={async (e) => { 
                                  e.stopPropagation(); 
                                  // Restore all
                                  for (const item of (currentDoc.trash || [])) {
                                    await restoreFromProjectTrash(item);
                                  }
                                }}
                                className="p-1 hover:bg-green-900/30 text-green-700 hover:text-green-400 rounded transition-colors"
                                title="Restore All"
                              >
                                <RefreshCw size={10}/>
                              </button>
                              <button 
                                onClick={async (e) => { 
                                  e.stopPropagation(); 
                                  if (await ipcRenderer.invoke('dialog:confirm', { message: 'Permanently delete ALL items in project trash?' })) {
                                    // Clear all trash
                                    const updatedDoc = { ...currentDoc, trash: [], updatedAt: new Date().toISOString() };
                                    setCurrentDoc(updatedDoc);
                                    await ipcRenderer.invoke('vault:save', { category: 'documents', id: currentDoc.id, data: updatedDoc });
                                    // Fix: Restore focus after confirm dialog
                                    ipcRenderer.invoke('window:focus');
                                  }
                                }}
                                className="p-1 hover:bg-red-900/30 text-red-700 hover:text-red-400 rounded transition-colors"
                                title="Delete All"
                              >
                                <Trash2 size={10}/>
                              </button>
                            </div>
                          )}
                        </div>
                        <div className="ml-4 border-l border-[#1a1a1a]/50">
                          {(currentDoc.trash || []).length === 0 ? (
                            <div className="text-[9px] text-gray-700 px-2 py-1 italic">Empty</div>
                          ) : (
                            (currentDoc.trash || []).map((trashItem) => (
                              <div 
                                key={trashItem.id} 
                                className="flex items-center gap-2 px-2 py-1 mx-1 rounded text-gray-500 hover:bg-white/5 group relative"
                              >
                                <span className="text-xs opacity-50">{trashItem.type === 'chapter' ? '📁' : '📄'}</span>
                                <span className="text-[10px] truncate flex-1 line-through decoration-gray-700 opacity-60">
                                  {trashItem.data?.title || 'Untitled'}
                                </span>
                                
                                {/* Hover Actions */}
                                <div className="hidden group-hover:flex items-center gap-1 bg-[#0c0c0c] pl-2">
                                  <button 
                                    onClick={(e) => { e.stopPropagation(); restoreFromProjectTrash(trashItem); }}
                                    className="p-1 hover:bg-green-900/30 text-green-700 hover:text-green-400 rounded transition-colors"
                                    title="Restore"
                                  >
                                    <RefreshCw size={10}/>
                                  </button>
                                  <button 
                                    onClick={async (e) => { 
                                      e.stopPropagation(); 
                                      if (await ipcRenderer.invoke('dialog:confirm', { message: 'Permanently delete this item?' })) {
                                        await deleteFromProjectTrash(trashItem);
                                        // Fix: Restore focus after confirm dialog
                                        ipcRenderer.invoke('window:focus');
                                      }
                                    }}
                                    className="p-1 hover:bg-red-900/30 text-red-700 hover:text-red-400 rounded transition-colors"
                                    title="Delete Permanently"
                                  >
                                    <Trash2 size={10}/>
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                      
                    </div>
                    
                    {/* Current Scene Info Footer */}
                    <div className="border-t border-[#1a1a1a] px-3 py-2 bg-[#080808]">
                      <div className="text-[9px] text-gray-600 flex items-center justify-between">
                        <span>{content.split(/\s+/).filter(Boolean).length} words</span>
                        <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                          currentDoc.status === 'done' ? 'bg-green-900/30 text-green-400' :
                          currentDoc.status === 'in_progress' ? 'bg-purple-900/30 text-purple-400' :
                          'bg-gray-800 text-gray-500'
                        }`}>
                          {currentDoc.status?.replace('_', ' ')?.toUpperCase() || 'TODO'}
                        </span>
                      </div>
                    </div>
                  </div>
                  )}

                  {/* Center: Main Content Area */}
                  <div className="flex-1 flex flex-col h-full overflow-hidden relative">
                     
                     {/* Writer Toolbar - Clean Layout */}
                     <div className="h-10 border-b border-[#1a1a1a] bg-[#0c0c0c] flex items-center justify-between px-3 flex-shrink-0">
                       {/* Left: Toggle Sidebar + Add + Trash */}
                       <div className="flex items-center gap-1">
                         {!isBinderOpen && (
                           <button 
                             onClick={() => setBinderOpen(true)}
                             className="p-1.5 text-gray-500 hover:text-white hover:bg-white/10 rounded transition-colors"
                             title="Show Binder"
                           >
                             <PanelLeft size={16}/>
                           </button>
                         )}
                         
                         {/* Add Scene */}
                         <button 
                           onClick={() => {
                             const manuscript = getManuscript();
                             if (selectedChapter !== null) {
                               addScene(selectedChapter);
                             } else if (selectedScene) {
                               addScene(selectedScene.chapterIdx);
                             } else if (manuscript.length > 0) {
                               addScene(0);
                             } else {
                               addChapter();
                             }
                           }}
                           className="p-1.5 text-gray-500 hover:text-green-400 hover:bg-green-900/20 rounded transition-colors"
                           title="Add Scene"
                         >
                           <Plus size={16}/>
                         </button>
                         
                         {/* Trash Selected */}
                         <button 
                           onClick={() => {
                             if (selectedScene) {
                               deleteScene(selectedScene.chapterIdx, selectedScene.sceneIdx);
                             } else if (selectedChapter !== null) {
                               deleteChapter(selectedChapter);
                             }
                           }}
                           className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-900/20 rounded transition-colors"
                           title="Delete Selected"
                           disabled={!selectedScene && selectedChapter === null}
                         >
                           <Trash2 size={16}/>
                         </button>
                       </div>
                       
                       {/* Right: Breadcrumb Path */}
                       <div className="text-[10px] text-gray-500 flex items-center gap-1">
                         {selectedScene ? (
                           <>
                             <span className="text-amber-500">{getManuscript()[selectedScene.chapterIdx]?.title}</span>
                             <ChevronRight size={10}/>
                             <span className="text-white">{getManuscript()[selectedScene.chapterIdx]?.scenes?.[selectedScene.sceneIdx]?.title}</span>
                           </>
                         ) : selectedChapter !== null ? (
                           <span className="text-amber-500">{getManuscript()[selectedChapter]?.title}</span>
                         ) : (
                           <span className="text-gray-600 italic">Select a scene to edit</span>
                         )}
                       </div>
                     </div>
                     
                     {/* Document View - TiptapEditor */}
                     {viewMode === 'document' && (
                       <TiptapEditor 
                         content={activeTab === 'writing' && !selectedScene ? '' : content} 
                         onChange={(val) => { 
                           setContent(val); 
                           setHasUnsavedChanges(true);
                           // Also update scene content in manuscript
                           if (selectedScene && currentDoc) {
                             updateSceneContent(val);
                           }
                         }} 
                         setEditorRef={setEditorRef}
                         isIncognito={isIncognito}
                         isRawMode={isRawMode}
                       />
                     )}

                     {/* Corkboard View - Cards Overview Grouped by Chapter */}
                     {viewMode === 'corkboard' && (
                       <div className="flex-1 overflow-y-auto custom-scrollbar p-6 bg-[#0d0d0d]">
                         <div className="mb-6 flex items-center justify-between">
                           <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                             {currentDoc?.title} • {getManuscript().reduce((acc, ch) => acc + (ch.scenes?.length || 0), 0)} Scenes
                           </h3>
                         </div>
                         
                         {/* Group by Chapter */}
                         <div className="space-y-8">
                           {getManuscript().map((chapter, chapterIdx) => {
                             const isViewExpanded = viewExpandedChapters[chapterIdx] !== false;
                             return (
                             <div key={chapter.id || chapterIdx} className="group/chapter-section">
                               {/* Chapter Header - Clickable to toggle */}
                               <div 
                                 className="flex items-center gap-3 mb-4 pb-2 border-b border-amber-900/30 cursor-pointer select-none hover:bg-amber-950/10 rounded-t transition-colors"
                                 onClick={() => setViewExpandedChapters(prev => ({...prev, [chapterIdx]: !isViewExpanded}))}
                               >
                                 <div className="flex items-center gap-2">
                                   <span className="text-amber-500">{isViewExpanded ? <ChevronDown size={14}/> : <ChevronRight size={14}/>}</span>
                                   <span className="text-amber-500">📁</span>
                                   <h4 className="text-sm font-bold text-amber-400">{chapter.title}</h4>
                                   <span className="text-[9px] text-gray-600">({(chapter.scenes || []).length} scenes)</span>
                                 </div>
                                 <button 
                                   onClick={(e) => { e.stopPropagation(); addScene(chapterIdx); }}
                                   className="ml-auto px-2 py-1 text-[9px] text-gray-500 hover:text-green-400 hover:bg-green-900/20 rounded transition-colors flex items-center gap-1 opacity-0 group-hover/chapter-section:opacity-100"
                                 >
                                   <Plus size={10}/> Add Scene
                                 </button>
                               </div>
                               
                               {/* Scenes Grid - Collapsible */}
                               {isViewExpanded && ((chapter.scenes || []).length === 0 ? (
                                 <div className="text-center py-8 text-gray-600 text-[10px] italic border border-dashed border-[#222] rounded-xl">
                                   No scenes yet. Click "Add Scene" to create one.
                                 </div>
                               ) : (
                                 <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                   {(chapter.scenes || []).map((scene, sceneIdx) => (
                                     <div 
                                       key={scene.id || sceneIdx}
                                       onClick={() => selectScene(chapterIdx, sceneIdx)}
                                       className={`bg-[#1a1a1a] border rounded-xl p-4 cursor-pointer group transition-all hover:shadow-lg hover:shadow-indigo-900/10
                                         ${selectedScene?.chapterIdx === chapterIdx && selectedScene?.sceneIdx === sceneIdx 
                                           ? 'border-indigo-500 ring-1 ring-indigo-500/50' 
                                           : 'border-white/5 hover:border-indigo-500/50'}
                                       `}
                                     >
                                       {/* Label Color Bar */}
                                       <div className={`h-1 w-full rounded-full mb-3 ${
                                         scene.label === 'red' ? 'bg-red-500' : 
                                         scene.label === 'yellow' ? 'bg-yellow-500' : 
                                         scene.label === 'green' ? 'bg-green-500' : 
                                         scene.label === 'blue' ? 'bg-blue-500' : 
                                         scene.label === 'purple' ? 'bg-purple-500' : 
                                         'bg-gray-700'
                                       }`}></div>
                                       
                                       {/* Title */}
                                       <h4 className="text-sm font-bold text-white mb-1 group-hover:text-indigo-300 transition-colors line-clamp-1">
                                         {scene.title}
                                       </h4>
                                       
                                       {/* Synopsis */}
                                       <p className="text-[10px] text-gray-500 leading-relaxed line-clamp-3 mb-3">
                                         {scene.synopsis || scene.content?.replace(/<[^>]*>/g, '').substring(0, 100) || 'No content yet...'}
                                       </p>
                                       
                                       {/* Footer Meta */}
                                       <div className="flex items-center justify-between pt-2 border-t border-white/5">
                                         <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full ${
                                           scene.status === 'done' ? 'bg-green-900/30 text-green-400' :
                                           scene.status === 'first_draft' ? 'bg-yellow-900/30 text-yellow-400' :
                                           scene.status === 'revised' ? 'bg-blue-900/30 text-blue-400' :
                                           scene.status === 'in_progress' ? 'bg-purple-900/30 text-purple-400' :
                                           'bg-gray-800 text-gray-500'
                                         }`}>
                                           {scene.status?.replace('_', ' ')?.toUpperCase() || 'TODO'}
                                         </span>
                                         <span className="text-[9px] text-gray-600 font-mono">
                                           {scene.content?.split(/\s+/).filter(Boolean).length || 0} words
                                         </span>
                                       </div>
                                     </div>
                                   ))}
                                 </div>
                               ))}
                             </div>
                           );})}
                           
                           {/* Add Chapter Button */}
                           {getManuscript().length === 0 && (
                             <div className="text-center py-12">
                               <p className="text-gray-600 text-sm mb-4">Your manuscript is empty</p>
                               <button 
                                 onClick={() => addChapter()}
                                 className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-sm font-bold rounded-lg flex items-center gap-2 mx-auto"
                               >
                                 <Plus size={16}/> Create First Chapter
                               </button>
                             </div>
                           )}
                         </div>
                       </div>
                     )}

                     {/* Outliner View - Table with Metadata from Project Manuscript */}
                     {viewMode === 'outliner' && (
                       <div className="flex-1 overflow-auto custom-scrollbar bg-[#0a0a0a]">
                         {/* Table Header */}
                         <div className="sticky top-0 z-10 bg-[#0d0d0d] border-b border-[#1a1a1a] grid grid-cols-12 gap-2 px-4 py-2 text-[9px] font-black text-gray-500 uppercase tracking-wider">
                           <div className="col-span-4">Title & Synopsis</div>
                           <div className="col-span-1">Label</div>
                           <div className="col-span-2">Status</div>
                           <div className="col-span-2">Chapter</div>
                           <div className="col-span-1 text-right">Target</div>
                           <div className="col-span-2 text-right">Progress</div>
                         </div>
                         
                         {/* Table Body - Show chapters and scenes from manuscript */}
                         <div className="divide-y divide-[#1a1a1a]">
                           {getManuscript().flatMap((chapter, chapterIdx) => {
                             const isViewExpanded = viewExpandedChapters[chapterIdx] !== false;
                             return [
                             // Chapter row
                             {
                               isExpanded: isViewExpanded,
                               type: 'chapter',
                               id: chapter.id,
                               title: chapter.title,
                               chapterIdx,
                               sceneIdx: null,
                               wordCount: (chapter.scenes || []).reduce((acc, s) => acc + (s.content?.split(/\s+/).filter(Boolean).length || 0), 0),
                               targetWords: chapter.targetWords || 5000
                             },
                             // Scene rows
                             ...(isViewExpanded ? (chapter.scenes || []).map((scene, sceneIdx) => ({
                               type: 'scene',
                               id: scene.id,
                               title: scene.title,
                               synopsis: scene.synopsis,
                               label: scene.label,
                               status: scene.status,
                               chapterTitle: chapter.title,
                               chapterIdx,
                               sceneIdx,
                               content: scene.content,
                               wordCount: scene.content?.split(/\s+/).filter(Boolean).length || 0,
                               targetWords: scene.targetWords || 1000
                             })) : [])
                           ];}).map((item) => {
                             const progress = Math.min(100, Math.round((item.wordCount / item.targetWords) * 100));
                             const isSelected = item.type === 'chapter' 
                               ? selectedChapter === item.chapterIdx 
                               : (selectedScene?.chapterIdx === item.chapterIdx && selectedScene?.sceneIdx === item.sceneIdx);
                             
                             return (
                               <div 
                                 key={`${item.type}_${item.id}`}
                                 onClick={() => {
                                   if (item.type === 'chapter') {
                                     selectChapter(item.chapterIdx);
                                   } else {
                                     selectScene(item.chapterIdx, item.sceneIdx);
                                   }
                                 }}
                                 className={`grid grid-cols-12 gap-2 px-4 py-3 cursor-pointer transition-colors
                                   ${item.type === 'chapter' ? 'bg-amber-950/10 hover:bg-amber-950/20' : 'hover:bg-white/5'}
                                   ${isSelected ? 'ring-1 ring-indigo-500/50 bg-indigo-950/20' : ''}
                                 `}
                               >
                                 {/* Title & Synopsis */}
                                 <div className="col-span-4 flex items-start gap-2">
                                   {item.type === 'chapter' ? (
                                     <div className="flex items-center gap-1 flex-shrink-0">
                                       <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setViewExpandedChapters(prev => ({...prev, [item.chapterIdx]: !item.isExpanded}));
                                          }}
                                          className="text-amber-500 hover:text-amber-400 p-0.5 rounded hover:bg-amber-900/40 transition-colors"
                                        >
                                          {item.isExpanded ? <ChevronDown size={12}/> : <ChevronRight size={12}/>}
                                        </button>
                                        <FolderOpen size={14} className="text-amber-500"/>
                                     </div>
                                   ) : (
                                     <FileText size={14} className="text-gray-600 mt-0.5 flex-shrink-0 ml-4"/>
                                   )}
                                   <div className="min-w-0">
                                     <p className={`text-[11px] font-bold truncate ${item.type === 'chapter' ? 'text-amber-400' : 'text-white'}`}>
                                       {item.title}
                                     </p>
                                     {item.type === 'scene' && (
                                       <p className="text-[9px] text-gray-600 truncate">{item.synopsis || 'No synopsis'}</p>
                                     )}
                                   </div>
                                 </div>
                                 
                                 {/* Label */}
                                 <div className="col-span-1 flex items-center">
                                   {item.type === 'scene' && (
                                     <div className={`w-3 h-3 rounded-full ${
                                       item.label === 'red' ? 'bg-red-500' :
                                       item.label === 'yellow' ? 'bg-yellow-500' :
                                       item.label === 'green' ? 'bg-green-500' :
                                       item.label === 'blue' ? 'bg-blue-500' :
                                       item.label === 'purple' ? 'bg-purple-500' :
                                       'bg-gray-700 border border-gray-600'
                                     }`}></div>
                                   )}
                                 </div>
                                 
                                 {/* Status */}
                                 <div className="col-span-2 flex items-center">
                                   {item.type === 'scene' && (
                                     <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full ${
                                       item.status === 'done' ? 'bg-green-900/30 text-green-400' :
                                       item.status === 'final_draft' ? 'bg-emerald-900/30 text-emerald-400' :
                                       item.status === 'revised_draft' ? 'bg-blue-900/30 text-blue-400' :
                                       item.status === 'first_draft' ? 'bg-yellow-900/30 text-yellow-400' :
                                       item.status === 'in_progress' ? 'bg-purple-900/30 text-purple-400' :
                                       'bg-gray-800 text-gray-500'
                                     }`}>
                                       {item.status?.replace('_', ' ')?.toUpperCase() || 'TODO'}
                                     </span>
                                   )}
                                 </div>
                                 
                                 {/* Chapter */}
                                 <div className="col-span-2 flex items-center">
                                   <span className="text-[9px] text-gray-500">
                                     {item.type === 'chapter' ? 'Chapter' : item.chapterTitle}
                                   </span>
                                 </div>
                                 
                                 {/* Target */}
                                 <div className="col-span-1 flex items-center justify-end">
                                   <span className="text-[9px] text-gray-600 font-mono">{item.targetWords}</span>
                                 </div>
                                 
                                 {/* Progress */}
                                 <div className="col-span-2 flex items-center gap-2">
                                   <div className="flex-1 h-1.5 bg-[#1a1a1a] rounded-full overflow-hidden">
                                     <div 
                                       className={`h-full rounded-full transition-all ${
                                         progress >= 100 ? 'bg-green-500' :
                                         progress >= 75 ? 'bg-blue-500' :
                                         progress >= 50 ? 'bg-yellow-500' :
                                         'bg-gray-600'
                                       }`}
                                       style={{ width: `${progress}%` }}
                                     ></div>
                                   </div>
                                   <span className="text-[9px] text-gray-500 font-mono w-12 text-right">
                                     {item.wordCount}
                                   </span>
                                 </div>
                               </div>
                             );
                           })}
                         </div>
                       </div>
                     )}

                      {/* Timeline View - Scrivener-style visualization */}
                      {viewMode === 'timeline' && (
                        <TimelineView
                          manuscript={getManuscript()}
                          timelineLayout={currentDoc?.timelineLayout}
                          onLayoutChange={(newLayout) => {
                            // Update state immediately for smooth UI
                            if (currentDoc) {
                              const updated = { 
                                ...currentDoc, 
                                timelineLayout: newLayout,
                                updatedAt: new Date().toISOString() 
                              };
                              setCurrentDoc(updated);
                              
                              // Debounce the actual save to prevent excessive writes during drag
                              // Clear previous timer if exists
                              if (window._timelineSaveTimer) {
                                clearTimeout(window._timelineSaveTimer);
                              }
                              // Set new timer - save 300ms after last change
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
                            // Double-click: select scene and switch to document view
                            selectScene(chapterIdx, sceneIdx);
                            setViewMode('document');
                          }}
                          selectedScene={selectedScene}
                        />
                      )}
                  </div>
                   
                   {/* Right: Inspector Sidebar (Scrivener-style) */}
                   {isRightSidebarOpen && (
                      <div 
                        className="bg-[#0a0a0a] border-l border-[#1a1a1a] flex flex-col h-full animate-in slide-in-from-right duration-300 relative"
                        style={{ width: rightSidebarWidth }}
                      >
                         {/* Resize Handle (Left Edge) */}
                         <div 
                           className={`absolute left-0 top-0 bottom-0 w-1 cursor-col-resize z-50 transition-colors ${isResizingRightSidebar ? 'bg-indigo-500' : 'hover:bg-indigo-500/50'}`}
                           onMouseDown={(e) => {
                             e.preventDefault();
                             rightSidebarResizeRef.current = { startX: e.clientX, startWidth: rightSidebarWidth };
                             setIsResizingRightSidebar(true);
                             document.body.style.cursor = 'col-resize';
                             document.body.style.userSelect = 'none';
                           }}
                         ></div>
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
                              <Book size={14}/>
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
                            {/* Scene Tab - Synopsis & Info (synced with selected scene) */}
                            {toolkitTab === 'scene' && (
                              <div className="space-y-4">
                                {selectedScene ? (
                                  <>
                                    {/* Scene Title */}
                                    <div className="text-center py-2 border-b border-white/5 mb-3">
                                      <p className="text-[10px] text-amber-500/70">{getManuscript()[selectedScene.chapterIdx]?.title}</p>
                                      <p className="text-sm font-bold text-white">{getSelectedSceneObj()?.title}</p>
                                    </div>
                                    
                                    {/* Synopsis (editable) */}
                                    <div>
                                      <h4 className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-2">Synopsis</h4>
                                      <textarea
                                        value={getSelectedSceneObj()?.synopsis || ''}
                                        onChange={(e) => {
                                          if (selectedScene) {
                                            updateSceneMetadata(selectedScene.chapterIdx, selectedScene.sceneIdx, { synopsis: e.target.value });
                                          }
                                        }}
                                        placeholder="Write a brief summary of this scene..."
                                        className="w-full h-24 bg-[#111] border border-white/5 rounded-lg p-2 text-[11px] text-gray-300 outline-none resize-none placeholder:text-gray-700 focus:border-indigo-500/50 transition-colors"
                                      />
                                    </div>
                                    
                                    {/* Scene Info */}
                                    <div>
                                      <h4 className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-2">Scene Info</h4>
                                      <div className="space-y-2 text-[10px]">
                                        <div className="flex justify-between">
                                          <span className="text-gray-600">Status</span>
                                          <select 
                                            value={getSelectedSceneObj()?.status || 'todo'}
                                            onChange={(e) => {
                                              if (selectedScene) {
                                                updateSceneMetadata(selectedScene.chapterIdx, selectedScene.sceneIdx, { status: e.target.value });
                                              }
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
                                        <div className="flex justify-between">
                                          <span className="text-gray-600">Label</span>
                                          <div className="flex gap-1">
                                            {[null, 'red', 'yellow', 'green', 'blue', 'purple'].map(color => (
                                              <button
                                                key={color || 'none'}
                                                onClick={() => {
                                                  if (selectedScene) {
                                                    updateSceneMetadata(selectedScene.chapterIdx, selectedScene.sceneIdx, { label: color });
                                                  }
                                                }}
                                                className={`w-4 h-4 rounded-full transition-all ${
                                                  color === null ? 'bg-gray-600' :
                                                  color === 'red' ? 'bg-red-500' :
                                                  color === 'yellow' ? 'bg-yellow-500' :
                                                  color === 'green' ? 'bg-green-500' :
                                                  color === 'blue' ? 'bg-blue-500' :
                                                  'bg-purple-500'
                                                } ${getSelectedSceneObj()?.label === color ? 'ring-2 ring-white ring-offset-1 ring-offset-[#0a0a0a]' : 'hover:scale-110'}`}
                                              />
                                            ))}
                                          </div>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-gray-600">Word Count</span>
                                          <span className="text-white font-mono">{content.split(/\s+/).filter(Boolean).length}</span>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-gray-600">Target</span>
                                          <input
                                            type="number"
                                            value={getSelectedSceneObj()?.targetWords || 1000}
                                            onChange={(e) => {
                                              if (selectedScene) {
                                                updateSceneMetadata(selectedScene.chapterIdx, selectedScene.sceneIdx, { targetWords: parseInt(e.target.value) || 1000 });
                                              }
                                            }}
                                            className="w-16 bg-[#111] text-[9px] text-white border border-white/10 rounded px-1 py-0.5 outline-none text-right font-mono"
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  </>
                                ) : (
                                  <div className="text-center py-8 text-gray-600">
                                    <Layers size={32} className="mx-auto mb-3 opacity-30"/>
                                    <p className="text-[10px]">Select a scene from the Binder</p>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Vocabulary Tab */}
                            {toolkitTab === 'vocab' && (
                              <div className="space-y-3">
                                <div className="flex items-center justify-between mb-3">
                                  <h4 className="text-[9px] font-black text-indigo-500 uppercase tracking-widest">Vocabulary</h4>
                                  <div className="flex items-center gap-2">
                                    {/* Expand to Full Manager */}
                                    <button
                                      onClick={() => setVocabManagerOpen(true)}
                                      className="p-1 hover:bg-white/10 rounded transition-colors"
                                      title="Open Vocabulary Manager"
                                    >
                                      <Maximize2 size={12} className="text-gray-500 hover:text-indigo-400" />
                                    </button>
                                    {/* Gold/Iron Mode Toggle */}
                                    <div 
                                      onClick={() => toggleRawMode()} 
                                      className={`flex items-center gap-1 px-2 py-0.5 rounded-full cursor-pointer border text-[7px] font-black tracking-widest transition-all ${isRawMode ? 'bg-red-950/30 border-red-600 text-red-500' : 'bg-purple-950/30 border-purple-600 text-purple-400'}`}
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
                                    // Get words from VOCABULARY_DATABASE based on category and tone
                                    const catData = VOCABULARY_DATABASE[wordCat];
                                    if (!catData) return <span className="text-[8px] text-gray-600">No data for this category</span>;
                                    
                                    // Collect all words from all sub-categories
                                    const toneKey = isRawMode ? 'iron' : 'gold';
                                    let allWords = [];
                                    
                                    for (const [subType, items] of Object.entries(catData)) {
                                      if (!Array.isArray(items)) continue;
                                      
                                      // Filter items based on tone
                                      const filtered = items.filter(item => {
                                        // If item has explicit tone, check it matches
                                        if (item.tone) {
                                          return item.tone === toneKey || item.tone === 'neutral';
                                        }
                                        // Legacy format: sub-type name IS the tone
                                        if (subType === 'gold' || subType === 'iron') {
                                          return subType === toneKey;
                                        }
                                        // For other sub-types (sound, scent, etc.), include all
                                        return true;
                                      });
                                      
                                      allWords.push(...filtered);
                                    }
                                    
                                    // Remove duplicates by word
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
                            )}

                            {/* Poses Tab */}
                            {toolkitTab === 'pose' && (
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
                                  {(dbAtlas[atlasCat] || []).length === 0 && <span className="text-[8px] text-gray-600 col-span-4 text-center py-2">No poses found</span>}
                                </div>
                              </div>
                            )}

                            {/* Aftermath Tab */}
                            {toolkitTab === 'aftermath' && (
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
                            )}
                         </div>
                         
                         {/* Lower Section: Notes (resizable - Clip Studio Paint style) */}
                         <div className="border-t border-[#1a1a1a] flex flex-col" style={{ flexShrink: 0 }}>
                            {/* Resize Handle / Header */}
                            <div 
                              className={`px-3 py-2 flex items-center justify-between bg-[#080808] cursor-ns-resize select-none transition-colors ${isResizingNotes ? 'bg-indigo-950/30' : 'hover:bg-[#0c0c0c]'}`}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                notesResizeRef.current = { startY: e.clientY, startHeight: notesPanelHeight };
                                setIsResizingNotes(true);
                                document.body.style.cursor = 'ns-resize';
                                document.body.style.userSelect = 'none';
                              }}
                            >
                              {/* Drag indicator */}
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
                   )}
               </div>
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
               <div className="max-w-4xl mx-auto space-y-12 animate-in fade-in pb-40">
                  <div className="flex justify-between items-center border-l-4 border-purple-600 pl-6">
                    <h3 className="text-3xl font-black italic uppercase tracking-widest text-white">Knowledge Archive</h3>
                    <button onClick={() => setModals({active: 'addDoc', data: null})} className="bg-purple-600 px-5 py-2.5 rounded-xl text-white font-black text-[10px]"><Plus size={16} className="inline mr-2"/> ADD DOC</button>
                  </div>
                  <div className="grid grid-cols-2 gap-8">
                     {dbLibrary.map(lib => (
                        <div key={lib.id} className="p-10 bg-[#0d0d0d] border border-[#1a1a1a] rounded-[2.5rem] relative group shadow-2xl">
                           <div className="flex gap-2 mb-6">
                              {(lib.tags || []).map(t => <span key={t} className="text-[9px] px-3 py-1 rounded-full bg-purple-900/20 text-purple-400 font-black border border-purple-800/30 uppercase">{t}</span>)}
                           </div>
                           <h4 className="text-2xl font-black text-white italic mb-4">{lib.title}</h4>
                           <p className="text-sm text-gray-500 italic leading-relaxed">{lib.desc}</p>
                        </div>
                     ))}
                  </div>
               </div>
            )}

            {activeTab === 'atlas_page' && (
               <div className="max-w-5xl mx-auto space-y-16 pb-40 animate-in fade-in">
                  <div className="flex justify-between items-center border-l-4 border-indigo-600 pl-6">
                    <h3 className="text-3xl font-black italic uppercase tracking-widest text-white">Physicality Atlas</h3>
                    <button onClick={() => setModals({active: 'addPose', data: null})} className="bg-indigo-600 px-6 py-2.5 rounded-xl text-white font-black text-[10px] shadow-lg shadow-indigo-900/40"><Plus size={16} className="inline mr-2"/> NEW POSE</button>
                  </div>
                  {Object.keys(dbAtlas).map(key => (
                     <div key={key} className="space-y-8">
                        <div className="flex items-center justify-between border-b border-[#1a1a1a] pb-4">
                           <h4 className="text-xs font-black text-gray-600 uppercase tracking-[0.4em]">{key.replace('_', ' ')}</h4>
                        </div>
                        <div className="grid grid-cols-3 gap-8">
                           {dbAtlas[key].map(pose => (
                              <div key={pose.id || pose.name} className="p-8 bg-[#0d0d0d] border border-[#1a1a1a] rounded-[3.5rem] flex flex-col items-center text-center relative group overflow-hidden hover:border-indigo-500 transition-all shadow-2xl">
                                 <button onClick={() => setModals({active: 'editPose', data: pose})} className="absolute top-8 right-8 p-2 rounded-full bg-[#111] text-gray-600 hover:text-white opacity-0 group-hover:opacity-100 transition-all shadow-xl"><Edit3 size={14}/></button>
                                 <span className="text-7xl mb-10 group-hover:scale-110 transition-transform duration-700">{pose.icon}</span>
                                 <span className="font-black text-2xl text-white mb-2 italic tracking-tighter uppercase">{pose.name}</span>
                                 <div className="px-5 py-1.5 rounded-full bg-indigo-950/20 border border-indigo-900/30 text-[10px] text-indigo-400 font-black mb-10 uppercase">Target: {pose.target}</div>
                                 <button onClick={() => insertText(`[ท่า ${pose.name}]`)} className="text-[10px] font-black uppercase text-indigo-500 hover:text-white border-t border-white/5 w-full pt-6 tracking-[0.2em] transition-all">Apply Artifact</button>
                              </div>
                           ))}
                        </div>
                     </div>
                  ))}
               </div>
            )}

            {activeTab === 'characters' && (
               <div className="max-w-5xl mx-auto space-y-12 animate-in fade-in pb-40">
                  <div className="flex justify-between items-center border-l-4 border-indigo-600 pl-6">
                    <div>
                      <h3 className="text-3xl font-black italic uppercase tracking-widest text-white">ตัวละคร</h3>
                      <p className="text-[10px] text-gray-500 font-mono uppercase tracking-[0.2em]">Character Profiles / โปรไฟล์ตัวละคร</p>
                    </div>
                    <button onClick={() => setModals({active: 'addChar', data: null})} className="bg-indigo-600 px-6 py-2.5 rounded-xl text-white font-black text-[10px] shadow-lg shadow-indigo-900/40 flex items-center gap-2 hover:bg-indigo-500 transition-colors"><UserPlus size={14}/> เพิ่มตัวละคร</button>
                  </div>
                  
                  {dbCharacters.filter(c => !c.isTrashed).length === 0 ? (
                    <div className="text-center py-20 border-2 border-dashed border-[#1a1a1a] rounded-3xl">
                      <Users size={64} className="mx-auto text-gray-800 mb-6"/>
                      <p className="text-lg font-black text-gray-600 uppercase tracking-widest">ยังไม่มีตัวละคร</p>
                      <p className="text-xs text-gray-700 mt-2">กดปุ่ม "เพิ่มตัวละคร" เพื่อสร้างตัวละครใหม่</p>
                    </div>
                  ) : (
                  <div className="grid grid-cols-2 gap-8">
                     {dbCharacters.filter(c => !c.isTrashed).map(char => (
                        <div key={char.id} className="bg-[#0d0d0d] border border-[#1a1a1a] rounded-3xl relative group shadow-2xl hover:border-indigo-500/50 transition-all overflow-hidden">
                           {/* Action Buttons */}
                           <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-all z-10">
                             <button 
                               onClick={() => setModals({active: 'editChar', data: char})} 
                               className="p-2 rounded-full bg-black/50 backdrop-blur text-gray-600 hover:text-white hover:bg-indigo-600"
                             >
                               <Edit3 size={16}/>
                             </button>
                             <button 
                               onClick={() => setDeleteGlobalCharConfirm({ char, inputValue: '' })} 
                               className="p-2 rounded-full bg-black/50 backdrop-blur text-gray-600 hover:text-red-500 hover:bg-red-950"
                               title="ลบตัวละคร"
                             >
                               <Trash2 size={16}/>
                             </button>
                           </div>
                           
                           <div className="flex">
                             {/* Avatar Section */}
                             <div className="w-1/3 aspect-[3/4] bg-[#080808] flex-shrink-0 relative overflow-hidden">
                               {char.avatar ? (
                                 <img src={char.avatar} alt={char.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"/>
                               ) : (
                                 <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-900/20 to-black">
                                   <User size={48} className="text-gray-800"/>
                                 </div>
                               )}
                               {/* Role Badge */}
                               {char.role && (
                                 <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-3">
                                   <span className="text-[9px] font-black uppercase tracking-widest text-indigo-400">{char.role}</span>
                                 </div>
                               )}
                             </div>
                             
                             {/* Info Section */}
                             <div className="flex-1 p-6 flex flex-col">
                               <h3 className="text-2xl font-black italic text-white mb-1 tracking-tight">{char.name}</h3>
                               {char.aliases && <p className="text-[10px] text-gray-500 mb-3 italic">"{char.aliases}"</p>}
                               
                               {/* Quick Info Tags */}
                               <div className="flex flex-wrap gap-2 mb-4">
                                 {char.age && (
                                   <span className="text-[9px] font-bold px-2 py-1 rounded-lg bg-[#1a1a1a] text-gray-400 border border-white/5">{char.age}</span>
                                 )}
                                 {char.gender && (
                                   <span className="text-[9px] font-bold px-2 py-1 rounded-lg bg-[#1a1a1a] text-gray-400 border border-white/5">{char.gender}</span>
                                 )}
                                 {char.libido && char.libido !== 'ปกติ' && (
                                   <span className="text-[9px] font-bold px-2 py-1 rounded-lg bg-red-950/30 text-red-400 border border-red-900/30">{char.libido}</span>
                                 )}
                                 {char.orientation && (
                                   <span className="text-[9px] font-bold px-2 py-1 rounded-lg bg-pink-950/30 text-pink-400 border border-pink-900/30">{char.orientation}</span>
                                 )}
                               </div>
                               
                               {/* Appearance Preview */}
                               {char.appearance && (
                                 <p className="text-[10px] text-gray-500 leading-relaxed line-clamp-2 mb-3 border-l-2 border-indigo-900/50 pl-3 italic">{char.appearance}</p>
                               )}
                               
                               {/* Sensory Info */}
                               <div className="mt-auto space-y-1.5">
                                 {char.scent && (
                                   <div className="flex items-center gap-2 text-[9px] text-gray-600">
                                     <span className="text-[10px]">💨</span>
                                     <span className="truncate">{char.scent}</span>
                                   </div>
                                 )}
                                 {char.voice && (
                                   <div className="flex items-center gap-2 text-[9px] text-gray-600">
                                     <span className="text-[10px]">🔊</span>
                                     <span className="truncate">{char.voice}</span>
                                   </div>
                                 )}
                                 {char.kinks && char.kinks.length > 0 && (
                                   <div className="flex flex-wrap gap-1 pt-2 border-t border-white/5">
                                     {(Array.isArray(char.kinks) ? char.kinks : [char.kinks]).slice(0, 3).map((kink, i) => (
                                       <span key={i} className="text-[8px] font-bold px-1.5 py-0.5 rounded bg-pink-950/20 text-pink-400/70">{kink}</span>
                                     ))}
                                     {(Array.isArray(char.kinks) ? char.kinks : [char.kinks]).length > 3 && (
                                       <span className="text-[8px] text-gray-600">+{(Array.isArray(char.kinks) ? char.kinks : [char.kinks]).length - 3}</span>
                                     )}
                                   </div>
                                 )}
                               </div>
                             </div>
                           </div>
                        </div>
                     ))}
                  </div>
                  )}
               </div>
            )}

            {activeTab === 'places' && (
               <div className="max-w-6xl mx-auto space-y-12 animate-in fade-in pb-40">
                  <div className="flex justify-between items-center border-l-4 border-emerald-600 pl-6">
                     <div>
                       <h3 className="text-3xl font-black italic uppercase tracking-widest text-white">World Setting</h3>
                       <p className="text-[10px] text-gray-500 font-mono uppercase tracking-[0.2em]">Locations & Atmosphere</p>
                    </div>
                    <button onClick={() => setModals({active: 'addPlace', data: null})} className="bg-emerald-600 hover:bg-emerald-500 px-6 py-2.5 rounded-xl text-white font-black text-[10px] shadow-[0_0_20px_rgba(5,150,105,0.3)]"><Plus size={14} className="inline mr-2"/> NEW LOCATION</button>
                  </div>
                  <div className="grid grid-cols-2 gap-10">
                     {dbPlaces.filter(p => !p.isTrashed).map(place => (
                        <div key={place.id} className="group relative h-72 rounded-[2rem] overflow-hidden bg-[#0a0a0a] border border-[#1a1a1a] shadow-2xl">
                           {/* Background Image */}
                           <div className="absolute inset-0 bg-cover bg-center opacity-50 group-hover:opacity-30 transition-all duration-700 group-hover:scale-110" style={{backgroundImage: place.cover ? `url(${place.cover})` : 'none'}}>
                              {!place.cover && <div className="w-full h-full bg-gradient-to-br from-emerald-900/10 to-black"></div>}
                           </div>
                           
                           {/* Gradient Overlay */}
                           <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent"></div>
                           
                           {/* Content */}
                           <div className="absolute inset-0 p-8 flex flex-col justify-end">
                              <div className="mb-auto flex justify-between items-start">
                                 <span className="bg-black/50 backdrop-blur px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest text-emerald-500 border border-emerald-900/30">{place.type || 'Unknown Type'}</span>
                                  <div className="flex gap-2">
                                    <button onClick={() => setModals({active: 'editPlace', data: place})} className="p-2 rounded-full bg-black/50 backdrop-blur text-white opacity-0 group-hover:opacity-100 transition-all hover:bg-emerald-600"><Edit3 size={14}/></button>
                                    <button onClick={() => setDeleteGlobalPlaceConfirm({ place, inputValue: '' })} className="p-2 rounded-full bg-black/50 backdrop-blur text-white opacity-0 group-hover:opacity-100 transition-all hover:bg-red-600" title="ลบสถานที่"><Trash2 size={14}/></button>
                                  </div>
                              </div>
                              
                              <h3 className="text-3xl font-black italic text-white mb-2 uppercase tracking-tighter">{place.name}</h3>
                              <div className="h-0 group-hover:h-auto overflow-hidden transition-all duration-500">
                                 <p className="text-xs text-gray-400 leading-relaxed font-serif italic border-l-2 border-emerald-600 pl-4 opacity-0 group-hover:opacity-100 transition-opacity delay-100">{place.desc}</p>
                              </div>
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
            )}

            {activeTab === 'research' && <ResearchPage />}

            {/* NOTE: Settings page is now rendered earlier via SettingsPage component */}

            {/* CANVAS PAGE - The Plotting Canvas */}
            {activeTab === 'canvas' && (
              <CanvasPage 
                dbCharacters={dbCharacters}
                dbPlaces={dbPlaces}
                currentDoc={currentDoc}
                loadVault={loadVault}
                navigateToSceneFromCanvas={navigateToSceneFromCanvas}
                notifyVaultChange={notifyVaultChange}
                dbTags={dbTags}
              />
            )}

            {/* OLD TRASH PAGE - DISABLED (duplicated with new one at line 3179) */}
            {false && (
               <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in pb-40 p-12">
                  <div className="flex justify-between items-center border-l-4 border-red-600 pl-6">
                    <div>
                       <h3 className="text-3xl font-black italic uppercase tracking-widest text-white">Trash</h3>
                       <p className="text-[10px] text-gray-500 font-mono uppercase tracking-[0.2em]">Deleted Items • Shift+Del to Permanently Delete</p>
                    </div>
                    <button 
                      onClick={async () => {
                        if (await ipcRenderer.invoke('dialog:confirm', { message: 'Permanently delete ALL items in trash? This cannot be undone!' })) {
                          // 1. Delete all globally trashed items (documents with isTrashed=true)
                          const trashedDocs = dbDocuments.filter(d => d.isTrashed);
                          const trashedIdeas = dbIdeas.filter(i => i.isTrashed);
                          const trashedTags = dbTags.filter(t => t.isTrashed);
                          
                          for (const doc of trashedDocs) {
                            await ipcRenderer.invoke('vault:delete', { category: 'documents', id: doc.id });
                          }
                          for (const idea of trashedIdeas) {
                            await ipcRenderer.invoke('vault:delete', { category: 'ideas', id: idea.id });
                          }
                          for (const tag of trashedTags) {
                            await ipcRenderer.invoke('vault:delete', { category: 'tags', id: tag.id });
                          }
                          
                          // 2. Clear project-specific trash arrays
                          // CRITICAL: Must fetch FULL document to avoid data loss!
                          const projectsWithTrash = dbDocuments.filter(d => d.trash && d.trash.length > 0 && !d.isTrashed);
                          for (const projectMeta of projectsWithTrash) {
                            const fullProject = await ipcRenderer.invoke('vault:getFullItem', { category: 'documents', id: projectMeta.id });
                            if (fullProject) {
                              const clearedProject = { ...fullProject, trash: [], updatedAt: new Date().toISOString() };
                              await ipcRenderer.invoke('vault:save', { category: 'documents', id: projectMeta.id, data: clearedProject });
                              // Update currentDoc if same project
                              if (currentDoc?.id === projectMeta.id) {
                                setCurrentDoc(clearedProject);
                              }
                            }
                          }
                          
                          await loadVault();
                        }
                      }}
                      className="bg-red-900/30 hover:bg-red-600 px-5 py-2.5 rounded-xl text-red-400 hover:text-white font-black text-[10px] border border-red-800/30 hover:border-red-500 transition-all"
                    >
                      <Trash2 size={14} className="inline mr-2"/> Empty Trash
                    </button>
                  </div>

                  {/* === PROJECT TRASH SECTION === */}
                  {getAllProjectsTrash().length > 0 && (
                    <div className="space-y-4">
                      <div className="flex items-center gap-3 px-2">
                        <Book size={16} className="text-amber-500"/>
                        <span className="text-xs font-black text-amber-400 uppercase tracking-widest">
                          Project Trash ({getAllProjectsTrash().reduce((acc, p) => acc + p.trashItems.length, 0)} items)
                        </span>
                      </div>
                      
                      {getAllProjectsTrash().map(project => (
                        <div key={project.projectId} className="bg-[#0d0d0d] border border-[#1a1a1a] rounded-2xl overflow-hidden">
                          <div className="px-6 py-4 border-b border-[#1a1a1a] flex items-center gap-3 bg-[#0a0a0a]">
                            <span className="text-lg">{project.projectIcon}</span>
                            <div className="flex-1">
                              <p className="text-sm font-bold text-white">{project.projectTitle}</p>
                              <p className="text-[9px] text-gray-600">{project.trashItems.length} deleted items</p>
                            </div>
                            {/* Project Actions */}
                            <div className="flex items-center gap-2">
                              <button 
                                onClick={async () => {
                                  // Restore all items in this project (SINGLE operation)
                                  await restoreAllFromProject(project.projectId);
                                }}
                                className="px-2 py-1 bg-green-900/20 hover:bg-green-600 text-green-500 hover:text-white text-[8px] font-bold rounded border border-green-800/30 transition-all flex items-center gap-1"
                                title="Restore All"
                              >
                                <RefreshCw size={10}/> Restore All
                              </button>
                              <button 
                                onClick={async () => {
                                  if (await ipcRenderer.invoke('dialog:confirm', { message: `Permanently delete all ${project.trashItems.length} items from "${project.projectTitle}"?` })) {
                                    await deleteAllFromProject(project.projectId);
                                  }
                                }}
                                className="px-2 py-1 bg-red-900/20 hover:bg-red-600 text-red-500 hover:text-white text-[8px] font-bold rounded border border-red-800/30 transition-all flex items-center gap-1"
                                title="Delete All"
                              >
                                <Trash2 size={10}/> Delete All
                              </button>
                            </div>
                          </div>
                          <div className="divide-y divide-[#1a1a1a]">
                            {project.trashItems.map(item => (
                              <div key={item.id} className="px-6 py-3 flex items-center justify-between hover:bg-white/5 transition-colors group">
                                <div className="flex items-center gap-3">
                                  <span className="text-sm opacity-60">{item.type === 'chapter' ? '📁' : '📄'}</span>
                                  <div>
                                    <p className="text-sm text-gray-400 line-through decoration-gray-700">
                                      {item.data?.title || 'Untitled'}
                                    </p>
                                    <p className="text-[9px] text-gray-700">
                                      {item.type === 'chapter' ? 'Chapter' : 'Scene'} • 
                                      Deleted {item.trashedAt ? new Date(item.trashedAt).toLocaleDateString('th-TH') : 'recently'}
                                      {item.type === 'scene' && item.originalChapterTitle && (
                                        <span className="text-gray-600"> • from "{item.originalChapterTitle}"</span>
                                      )}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button 
                                    onClick={() => restoreFromMainTrash(project.projectId, item.id)}
                                    className="px-3 py-1.5 bg-green-900/20 hover:bg-green-600 text-green-500 hover:text-white text-[9px] font-bold rounded-lg border border-green-800/30 transition-all"
                                  >
                                    Restore
                                  </button>
                                  <button 
                                    onClick={async () => {
                                      if (await ipcRenderer.invoke('dialog:confirm', { message: 'Permanently delete this item?' })) {
                                        await deleteFromMainTrash(project.projectId, item.id);
                                      }
                                    }}
                                    className="px-3 py-1.5 bg-red-900/20 hover:bg-red-600 text-red-500 hover:text-white text-[9px] font-bold rounded-lg border border-red-800/30 transition-all"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}


                  {/* Trashed Documents */}
                  {dbDocuments.filter(d => d.isTrashed).length > 0 && (
                    <div className="bg-[#0d0d0d] border border-[#1a1a1a] rounded-2xl overflow-hidden">
                      <div className="px-6 py-4 border-b border-[#1a1a1a] flex items-center gap-3">
                        <FileText size={16} className="text-gray-500"/>
                        <span className="text-xs font-black text-gray-400 uppercase tracking-widest">Documents ({dbDocuments.filter(d => d.isTrashed).length})</span>
                      </div>
                      <div className="divide-y divide-[#1a1a1a]">
                        {dbDocuments.filter(d => d.isTrashed).map(doc => (
                          <div key={doc.id} className="px-6 py-4 flex items-center justify-between hover:bg-white/5 transition-colors">
                            <div className="flex items-center gap-3">
                              <FileText size={16} className="text-gray-600"/>
                              <div>
                                <p className="text-sm font-bold text-gray-300">{doc.title}</p>
                                <p className="text-[9px] text-gray-600">Deleted {doc.trashedAt ? new Date(doc.trashedAt).toLocaleDateString('th-TH') : 'recently'}</p>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button 
                                onClick={async () => {
                                  // --- Smart Restore Logic ---
                                  if ((doc.type === 'manuscript-chapter' || doc.type === 'manuscript-scene') && doc.sourceProjectId) {
                                      const project = dbDocuments.find(d => d.id === doc.sourceProjectId && !d.isTrashed);
                                      
                                      // DEBUG: Show what we're looking for
                                      console.log('Smart Restore Debug:', {
                                          docType: doc.type,
                                          sourceProjectId: doc.sourceProjectId,
                                          projectFound: !!project,
                                          projectTitle: project?.title
                                      });
                                      
                                      if (project) {
                                          try {
                                              let manuscript = [];
                                              try { manuscript = JSON.parse(project.content || '[]'); } catch(e) { console.error('Parse error:', e); }
                                              
                                              if (doc.type === 'manuscript-chapter') {
                                                  const chapterData = JSON.parse(doc.content);
                                                  manuscript.push(chapterData); // Append to end
                                              } else if (doc.type === 'manuscript-scene') {
                                                  let chapterIdx = -1;
                                                  if (doc.sourceChapterIdx !== undefined && manuscript[doc.sourceChapterIdx]) {
                                                      chapterIdx = doc.sourceChapterIdx;
                                                  } else {
                                                      chapterIdx = manuscript.findIndex(c => c.title === doc.sourceChapterTitle);
                                                  }

                                                  if (chapterIdx !== -1) {
                                                      const sceneData = {
                                                          id: crypto.randomUUID(),
                                                          title: doc.title.replace('[Scene] ', ''),
                                                          content: doc.content,
                                                          synopsis: doc.synopsis || '',
                                                          status: doc.status || 'draft',
                                                          label: doc.label || 'none'
                                                      };
                                                      manuscript[chapterIdx].scenes.push(sceneData);
                                                  } else {
                                                      // Create recovery chapter
                                                      manuscript.push({
                                                          id: crypto.randomUUID(),
                                                          title: `Restored Scenes - ${doc.sourceChapterTitle || 'Unknown'}`,
                                                          scenes: [{
                                                              id: crypto.randomUUID(),
                                                              title: doc.title.replace('[Scene] ', ''),
                                                              content: doc.content,
                                                              status: doc.status,
                                                              label: doc.label
                                                          }]
                                                      });
                                                  }
                                              }
                                              
                                              // Save Project & Delete Trash
                                              const updatedProject = { ...project, content: JSON.stringify(manuscript), updatedAt: new Date().toISOString() };
                                              await ipcRenderer.invoke('vault:save', { category: 'documents', id: project.id, data: updatedProject });
                                              await ipcRenderer.invoke('vault:delete', { category: 'documents', id: doc.id });
                                              
                                              // CRITICAL: Update currentDoc if it's the same project being viewed
                                              if (currentDoc?.id === project.id) {
                                                  setCurrentDoc(updatedProject);
                                              }
                                              
                                              loadVault();
                                              alert(`Restored to project: ${project.title}`);
                                              return;
                                          } catch (err) {
                                              console.error("Smart Restore Failed:", err);
                                              alert('Smart Restore failed: ' + err.message);
                                          }
                                      } else {
                                          // Project not found - show message
                                          alert(`Original project "${doc.sourceProjectTitle}" not found or was deleted. Will restore as standalone document.`);
                                      }
                                  }

                                  // Default Restore (Fallback: Create as new Standalone Document)
                                  // Use originalParentId if available, otherwise use parentId
                                  const restoreParentId = doc.originalParentId !== undefined ? doc.originalParentId : doc.parentId;
                                  const parentExists = restoreParentId ? dbDocuments.find(d => d.id === restoreParentId && !d.isTrashed) : true;
                                  
                                  const restored = { 
                                      ...doc, 
                                      type: (doc.type === 'manuscript-chapter' || doc.type === 'manuscript-scene') ? 'document' : doc.type, 
                                      isTrashed: false, 
                                      trashedAt: null,
                                      parentId: parentExists ? restoreParentId : null // Restore to original path if possible
                                  };
                                  // Remove tracking properties
                                  delete restored.sourceProjectId;
                                  delete restored.sourceProjectTitle;
                                  delete restored.sourceChapterIdx;
                                  delete restored.originalParentId; // Clean up
                                  
                                  await ipcRenderer.invoke('vault:save', { category: 'documents', id: doc.id, data: restored });
                                  loadVault();
                                  if (!parentExists && restoreParentId) {
                                      alert('Original folder not found. Restored to Home (Root).');
                                  }
                                }}
                                className="px-3 py-1.5 bg-green-900/20 hover:bg-green-600 text-green-500 hover:text-white text-[9px] font-bold rounded-lg border border-green-800/30 transition-all"
                              >
                                Restore
                              </button>
                              <button 
                                onClick={async () => {
                                  if (await ipcRenderer.invoke('dialog:confirm', { message: 'Permanently delete this document?' })) {
                                    await ipcRenderer.invoke('vault:delete', { category: 'documents', id: doc.id });
                                    loadVault();
                                  }
                                }}
                                className="px-3 py-1.5 bg-red-900/20 hover:bg-red-600 text-red-500 hover:text-white text-[9px] font-bold rounded-lg border border-red-800/30 transition-all"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Trashed Ideas */}
                  {dbIdeas.filter(i => i.isTrashed).length > 0 && (
                    <div className="bg-[#0d0d0d] border border-[#1a1a1a] rounded-2xl overflow-hidden">
                      <div className="px-6 py-4 border-b border-[#1a1a1a] flex items-center gap-3">
                        <Lightbulb size={16} className="text-yellow-500"/>
                        <span className="text-xs font-black text-gray-400 uppercase tracking-widest">Ideas ({dbIdeas.filter(i => i.isTrashed).length})</span>
                      </div>
                      <div className="divide-y divide-[#1a1a1a]">
                        {dbIdeas.filter(i => i.isTrashed).map(idea => (
                          <div key={idea.id} className="px-6 py-4 flex items-center justify-between hover:bg-white/5 transition-colors">
                            <div className="flex items-center gap-3">
                              <Lightbulb size={16} className="text-yellow-600"/>
                              <div>
                                <p className="text-sm font-bold text-gray-300">{idea.title}</p>
                                <p className="text-[9px] text-gray-600">Deleted {idea.trashedAt ? new Date(idea.trashedAt).toLocaleDateString('th-TH') : 'recently'}</p>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button 
                                onClick={async () => {
                                  const restored = { ...idea, isTrashed: false, trashedAt: null };
                                  await ipcRenderer.invoke('vault:save', { category: 'ideas', id: idea.id, data: restored });
                                  loadVault();
                                }}
                                className="px-3 py-1.5 bg-green-900/20 hover:bg-green-600 text-green-500 hover:text-white text-[9px] font-bold rounded-lg border border-green-800/30 transition-all"
                              >
                                Restore
                              </button>
                              <button 
                                onClick={async () => {
                                  if (await ipcRenderer.invoke('dialog:confirm', { message: 'Permanently delete this idea?' })) {
                                    await ipcRenderer.invoke('vault:delete', { category: 'ideas', id: idea.id });
                                    loadVault();
                                  }
                                }}
                                className="px-3 py-1.5 bg-red-900/20 hover:bg-red-600 text-red-500 hover:text-white text-[9px] font-bold rounded-lg border border-red-800/30 transition-all"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Trashed Tags */}
                  {dbTags.filter(t => t.isTrashed).length > 0 && (
                    <div className="bg-[#0d0d0d] border border-[#1a1a1a] rounded-2xl overflow-hidden">
                      <div className="px-6 py-4 border-b border-[#1a1a1a] flex items-center gap-3">
                        <Hash size={16} className="text-purple-500"/>
                        <span className="text-xs font-black text-gray-400 uppercase tracking-widest">Tags ({dbTags.filter(t => t.isTrashed).length})</span>
                      </div>
                      <div className="divide-y divide-[#1a1a1a]">
                        {dbTags.filter(t => t.isTrashed).map(tag => (
                          <div key={tag.id} className="px-6 py-4 flex items-center justify-between hover:bg-white/5 transition-colors">
                            <div className="flex items-center gap-3">
                              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: tag.color || '#8b5cf6' }}></div>
                              <div>
                                <p className="text-sm font-bold text-gray-300">#{tag.title}</p>
                                <p className="text-[9px] text-gray-600">Deleted {tag.trashedAt ? new Date(tag.trashedAt).toLocaleDateString('th-TH') : 'recently'}</p>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button 
                                onClick={async () => {
                                  const restored = { ...tag, isTrashed: false, trashedAt: null };
                                  await ipcRenderer.invoke('vault:save', { category: 'tags', id: tag.id, data: restored });
                                  loadVault();
                                }}
                                className="px-3 py-1.5 bg-green-900/20 hover:bg-green-600 text-green-500 hover:text-white text-[9px] font-bold rounded-lg border border-green-800/30 transition-all"
                              >
                                Restore
                              </button>
                              <button 
                                onClick={async () => {
                                  if (await ipcRenderer.invoke('dialog:confirm', { message: 'Permanently delete this tag?' })) {
                                    await ipcRenderer.invoke('vault:delete', { category: 'tags', id: tag.id });
                                    loadVault();
                                  }
                                }}
                                className="px-3 py-1.5 bg-red-900/20 hover:bg-red-600 text-red-500 hover:text-white text-[9px] font-bold rounded-lg border border-red-800/30 transition-all"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Empty State */}
                  {dbDocuments.filter(d => d.isTrashed).length === 0 && 
                   dbIdeas.filter(i => i.isTrashed).length === 0 && 
                   dbTags.filter(t => t.isTrashed).length === 0 && (
                    <div className="text-center py-20">
                      <Trash2 size={64} className="mx-auto text-gray-800 mb-6"/>
                      <p className="text-lg font-black text-gray-600 uppercase tracking-widest">Trash is Empty</p>
                      <p className="text-xs text-gray-700 mt-2">Items you delete will appear here</p>
                    </div>
                  )}
               </div>
            )}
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
                            const places = currentDoc.places || [];
                            // Only match by ID (each place has unique ID now)
                            const idx = places.findIndex(p => p.id === saveData.id);
                            let newPlaces;
                            if (idx === -1) {
                              // Add new place
                              newPlaces = [...places, saveData];
                            } else {
                              // Update existing place
                              newPlaces = places.map((p, i) => i === idx ? saveData : p);
                            }
                            
                            const updatedDoc = { ...currentDoc, places: newPlaces };
                            setCurrentDoc(updatedDoc);
                            await saveToVault('documents', updatedDoc);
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
                <form onSubmit={(e) => {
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
                    saveToVault('documents', data);
                    const newDocs = [...dbDocuments, data];
                    setDbDocuments(newDocs); // Optimistic update
                    setCurrentDoc(data);
                    setContent('');
                    setActiveTab('writing');
                    loadVault(); // Sync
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
                    await saveToVault('documents', folder);
                    setDbDocuments([...dbDocuments, folder]);
                    loadVault();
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
                    const newDocs = [...dbDocuments];
                    const idx = newDocs.findIndex(d => d.id === modals.data.id);
                    if (idx !== -1) {
                      // CRITICAL: Load FULL content!
                      const fullDoc = await ipcRenderer.invoke('vault:getFullItem', { category: 'documents', id: modals.data.id });
                      if (fullDoc) {
                          const updatedDoc = { ...fullDoc, title: newTitle, updatedAt: new Date().toISOString() };
                          await saveToVault('documents', updatedDoc);
                          
                          newDocs[idx] = { ...newDocs[idx], title: newTitle, updatedAt: updatedDoc.updatedAt };
                          setDbDocuments(newDocs);
                          loadVault();
                      }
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
                            const newDocs = [...dbDocuments];
                            const idx = newDocs.findIndex(d => d.id === contextMenu.target?.id);
                            if (idx !== -1) {
                              newDocs[idx] = { ...newDocs[idx], icon: emoji, updatedAt: new Date().toISOString() };
                              await saveToVault('documents', newDocs[idx]);
                              setDbDocuments(newDocs);
                              loadVault();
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
                                const newDocs = [...dbDocuments];
                                const idx = newDocs.findIndex(d => d.id === contextMenu.target?.id);
                                if (idx !== -1) {
                                  newDocs[idx] = { ...newDocs[idx], folderColor: color, updatedAt: new Date().toISOString() };
                                  await saveToVault('documents', newDocs[idx]);
                                  setDbDocuments(newDocs);
                                  loadVault();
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
                         const newDocs = [...dbDocuments];
                         const idx = newDocs.findIndex(d => d.id === contextMenu.target?.id);
                         if (idx !== -1) {
                           newDocs[idx] = { ...newDocs[idx], label: label || 'gray', updatedAt: new Date().toISOString() };
                           setDbDocuments(newDocs);
                           
                           const fullDoc = await ipcRenderer.invoke('vault:getFullItem', { category: 'documents', id: contextMenu.target.id });
                           if (fullDoc) {
                             const updatedDoc = { ...fullDoc, label: label || 'gray', updatedAt: new Date().toISOString() };
                             await saveToVault('documents', updatedDoc);
                             loadVault();
                           }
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
                         const newDocs = [...dbDocuments];
                         const idx = newDocs.findIndex(d => d.id === contextMenu.target?.id);
                         if (idx !== -1) {
                           newDocs[idx] = { ...newDocs[idx], status: status.id, updatedAt: new Date().toISOString() };
                           setDbDocuments(newDocs);
                           
                           const fullDoc = await ipcRenderer.invoke('vault:getFullItem', { category: 'documents', id: contextMenu.target.id });
                           if (fullDoc) {
                             const updatedDoc = { ...fullDoc, status: status.id, updatedAt: new Date().toISOString() };
                             await saveToVault('documents', updatedDoc);
                             loadVault();
                           }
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
                                 
                                 const newDocs = [...dbDocuments];
                                 const idx = newDocs.findIndex(d => d.id === target.id);
                                 if (idx !== -1) {
                                     // CRITICAL: Load FULL content!
                                     const fullDoc = await ipcRenderer.invoke('vault:getFullItem', { category: 'documents', id: target.id });
                                     if (fullDoc) {
                                         const updatedDoc = { ...fullDoc, tags: newTags, updatedAt: new Date().toISOString() };
                                         await saveToVault('documents', updatedDoc);
                                         
                                         // Update local metadata state
                                         newDocs[idx] = { ...newDocs[idx], tags: newTags, updatedAt: updatedDoc.updatedAt };
                                         setDbDocuments(newDocs);
                                     }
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

      {/* Import Character from Global Modal */}
      {showImportCharModal && (
        <>
          <div 
            className="fixed inset-0 bg-black/95 backdrop-blur-md z-[300]" 
            onClick={() => { setShowImportCharModal(false); setTimeout(() => window.focus(), 100); }}
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[301] bg-[#0d0d0d] border border-white/10 max-w-xl w-full rounded-3xl p-8 shadow-2xl max-h-[70vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Download size={20}/> นำเข้าตัวละครจาก Global
              </h2>
              <button onClick={() => { setShowImportCharModal(false); setTimeout(() => window.focus(), 100); }} className="text-gray-600 hover:text-white">
                <EyeOff size={20}/>
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-2">
              {dbCharacters.length === 0 ? (
                <div className="text-center py-10 text-gray-600">
                  <Users size={48} className="mx-auto mb-4 opacity-50"/>
                  <p className="text-sm">ยังไม่มีตัวละครใน Global Database</p>
                  <p className="text-xs text-gray-700 mt-1">ไปที่หน้า "ตัวละคร" เพื่อสร้างตัวละคร Global ก่อน</p>
                </div>
              ) : (
                dbCharacters.map(char => {
                  const alreadyImported = (currentDoc?.characters || []).some(c => c.sourceGlobalId === char.id);
                  return (
                    <div 
                      key={char.id}
                      className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
                        alreadyImported 
                          ? 'bg-green-950/20 border-green-900/30 opacity-60' 
                          : 'bg-[#111] border-white/5 hover:border-indigo-500 cursor-pointer'
                      }`}
                      onClick={() => {
                        if (alreadyImported) return;
                        importGlobalCharacter(char);
                        setShowImportCharModal(false);
                        setTimeout(() => window.focus(), 100);
                      }}
                    >
                      {/* Avatar */}
                      {char.avatar ? (
                        <img src={char.avatar} className="w-12 h-12 rounded-lg object-cover border border-white/10"/>
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-indigo-900/20 flex items-center justify-center">
                          <User size={24} className="text-indigo-400"/>
                        </div>
                      )}
                      
                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-white truncate">{char.name}</h4>
                        <p className="text-xs text-gray-500 truncate">{char.role || 'ไม่ระบุบทบาท'}</p>
                      </div>
                      
                      {/* Status */}
                      {alreadyImported ? (
                        <span className="text-[9px] font-bold text-green-400 uppercase">นำเข้าแล้ว</span>
                      ) : (
                        <span className="text-xs text-indigo-400 font-bold">+ เลือก</span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
            
            <div className="mt-4 pt-4 border-t border-white/5 text-center">
              <button 
                onClick={() => { setShowImportCharModal(false); setTimeout(() => window.focus(), 100); }}
                className="px-6 py-2 text-gray-500 hover:text-white text-sm font-bold"
              >
                ปิด
              </button>
            </div>
          </div>
        </>
      )}

      {/* Import Place from Global Modal */}
      {showImportPlaceModal && (
        <>
          <div 
            className="fixed inset-0 bg-black/95 backdrop-blur-md z-[300]" 
            onClick={() => { setShowImportPlaceModal(false); setTimeout(() => window.focus(), 100); }}
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[301] bg-[#0d0d0d] border border-white/10 max-w-xl w-full rounded-3xl p-8 shadow-2xl max-h-[70vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Download size={20}/> นำเข้าสถานที่จาก Global
              </h2>
              <button onClick={() => { setShowImportPlaceModal(false); setTimeout(() => window.focus(), 100); }} className="text-gray-600 hover:text-white">
                <EyeOff size={20}/>
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-2">
              {dbPlaces.length === 0 ? (
                <div className="text-center py-10 text-gray-600">
                  <MapPin size={48} className="mx-auto mb-4 opacity-50"/>
                  <p className="text-sm">ยังไม่มีสถานที่ใน Global Database</p>
                  <p className="text-xs text-gray-700 mt-1">ไปที่หน้า "Places" เพื่อสร้างสถานที่ Global ก่อน</p>
                </div>
              ) : (
                dbPlaces.map(place => {
                  const alreadyImported = (currentDoc?.places || []).some(p => p.sourceGlobalId === place.id);
                  return (
                    <div 
                      key={place.id}
                      className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
                        alreadyImported 
                          ? 'bg-green-950/20 border-green-900/30 opacity-60' 
                          : 'bg-[#111] border-white/5 hover:border-emerald-500 cursor-pointer'
                      }`}
                      onClick={() => {
                        if (alreadyImported) return;
                        importGlobalPlace(place);
                        setShowImportPlaceModal(false);
                        setTimeout(() => window.focus(), 100);
                      }}
                    >
                      {/* Cover */}
                      {place.cover ? (
                        <img src={place.cover} className="w-12 h-12 rounded-lg object-cover border border-white/10"/>
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-emerald-900/20 flex items-center justify-center">
                          <MapPin size={24} className="text-emerald-400"/>
                        </div>
                      )}
                      
                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-white truncate">{place.name}</h4>
                        <p className="text-xs text-gray-500 truncate">{place.type || 'ไม่ระบุประเภท'}</p>
                      </div>
                      
                      {/* Status */}
                      {alreadyImported ? (
                        <span className="text-[9px] font-bold text-green-400 uppercase">นำเข้าแล้ว</span>
                      ) : (
                        <span className="text-xs text-emerald-400 font-bold">+ เลือก</span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
            
            <div className="mt-4 pt-4 border-t border-white/5 text-center">
              <button 
                onClick={() => { setShowImportPlaceModal(false); setTimeout(() => window.focus(), 100); }}
                className="px-6 py-2 text-gray-500 hover:text-white text-sm font-bold"
              >
                ปิด
              </button>
            </div>
          </div>
        </>
      )}
      {deleteCharConfirm && (
        <>
          <div 
            className="fixed inset-0 bg-black/95 backdrop-blur-md z-[400]" 
            onClick={() => { setDeleteCharConfirm(null); setTimeout(() => window.focus(), 100); }}
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[401] bg-[#0d0d0d] border border-red-900/30 max-w-md w-full rounded-2xl p-6 shadow-2xl">
            <div className="text-center mb-6">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-950/30 border border-red-900/30 flex items-center justify-center">
                <AlertCircle size={32} className="text-red-500"/>
              </div>
              <h2 className="text-xl font-black text-white mb-2">ยืนยันการลบตัวละคร</h2>
              <p className="text-sm text-gray-500">การกระทำนี้ไม่สามารถย้อนกลับได้</p>
            </div>
            
            <div className="bg-red-950/10 border border-red-900/20 rounded-xl p-4 mb-6">
              <div className="flex items-center gap-3 mb-3">
                {deleteCharConfirm.char.avatar ? (
                  <img src={deleteCharConfirm.char.avatar} className="w-10 h-10 rounded-lg object-cover border border-white/10"/>
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-red-900/30 flex items-center justify-center">
                    <User size={20} className="text-red-400"/>
                  </div>
                )}
                <div>
                  <h4 className="font-bold text-white">{deleteCharConfirm.char.name}</h4>
                  <p className="text-xs text-gray-500">{deleteCharConfirm.char.role || 'ไม่ระบุบทบาท'}</p>
                </div>
              </div>
            </div>
            
            <div className="mb-6">
              <label className="text-xs text-gray-500 block mb-2">
                พิมพ์ <span className="font-bold text-red-400">"{deleteCharConfirm.char.name}"</span> เพื่อยืนยัน
              </label>
              <input 
                type="text"
                value={deleteCharConfirm.inputValue || ''}
                onChange={(e) => setDeleteCharConfirm(prev => ({ ...prev, inputValue: e.target.value }))}
                className="w-full bg-black border border-white/10 rounded-xl p-3 text-white outline-none focus:border-red-600 text-center font-bold"
                placeholder="พิมพ์ชื่อตัวละครที่นี่..."
                autoFocus
              />
            </div>
            
            <div className="flex gap-3">
              <button 
                onClick={() => { setDeleteCharConfirm(null); setTimeout(() => window.focus(), 100); }}
                className="flex-1 py-3 rounded-xl text-gray-500 font-bold hover:text-white hover:bg-white/5 transition-colors"
              >
                ยกเลิก
              </button>
              <button 
                onClick={async () => {
                  if (deleteCharConfirm.inputValue === deleteCharConfirm.char.name) {
                    await deleteProjectCharacter(deleteCharConfirm.char.id);
                    setDeleteCharConfirm(null);
                    // Restore focus to app window after modal closes
                    setTimeout(() => window.focus(), 100);
                  }
                }}
                disabled={deleteCharConfirm.inputValue !== deleteCharConfirm.char.name}
                className={`flex-1 py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${
                  deleteCharConfirm.inputValue === deleteCharConfirm.char.name
                    ? 'bg-red-600 text-white hover:bg-red-500 cursor-pointer'
                    : 'bg-gray-800 text-gray-600 cursor-not-allowed'
                }`}
              >
                <Trash2 size={16}/> ลบถาวร
              </button>
            </div>
          </div>
        </>
      )}

      {/* Delete GLOBAL Character Confirmation Modal (Type Name to Confirm) */}
      {deleteGlobalCharConfirm && (
        <>
          <div 
            className="fixed inset-0 bg-black/95 backdrop-blur-md z-[400]" 
            onClick={() => { setDeleteGlobalCharConfirm(null); setTimeout(() => window.focus(), 100); }}
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[401] bg-[#0d0d0d] border border-red-900/30 max-w-md w-full rounded-2xl p-6 shadow-2xl">
            <div className="text-center mb-6">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-950/30 border border-red-900/30 flex items-center justify-center">
                <AlertCircle size={32} className="text-red-500"/>
              </div>
              <h2 className="text-xl font-black text-white mb-2">ลบตัวละครจาก Global</h2>
              <p className="text-sm text-red-400 font-bold">⚠️ การกระทำนี้จะลบถาวรจากทุกโปรเจค!</p>
              <p className="text-xs text-gray-500 mt-1">ตัวละครจะถูกลบออกจากฐานข้อมูลหลัก</p>
            </div>
            
            <div className="bg-red-950/10 border border-red-900/20 rounded-xl p-4 mb-6">
              <div className="flex items-center gap-3">
                {deleteGlobalCharConfirm.char.avatar ? (
                  <img src={deleteGlobalCharConfirm.char.avatar} className="w-10 h-10 rounded-lg object-cover border border-white/10"/>
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-red-900/30 flex items-center justify-center">
                    <User size={20} className="text-red-400"/>
                  </div>
                )}
                <div>
                  <h4 className="font-bold text-white">{deleteGlobalCharConfirm.char.name}</h4>
                  <p className="text-xs text-gray-500">{deleteGlobalCharConfirm.char.role || 'ไม่ระบุบทบาท'}</p>
                </div>
              </div>
            </div>
            
            <div className="mb-6">
              <label className="text-xs text-gray-500 block mb-2">
                พิมพ์ <span className="font-bold text-red-400">"{deleteGlobalCharConfirm.char.name}"</span> เพื่อยืนยัน
              </label>
              <input 
                type="text"
                value={deleteGlobalCharConfirm.inputValue || ''}
                onChange={(e) => setDeleteGlobalCharConfirm(prev => ({ ...prev, inputValue: e.target.value }))}
                className="w-full bg-black border border-white/10 rounded-xl p-3 text-white outline-none focus:border-red-600 text-center font-bold"
                placeholder="พิมพ์ชื่อตัวละครที่นี่..."
                autoFocus
              />
            </div>
            
            <div className="flex gap-3">
              <button 
                onClick={() => { setDeleteGlobalCharConfirm(null); setTimeout(() => window.focus(), 100); }}
                className="flex-1 py-3 rounded-xl text-gray-500 font-bold hover:text-white hover:bg-white/5 transition-colors"
              >
                ยกเลิก
              </button>
              <button 
                onClick={async () => {
                  if (deleteGlobalCharConfirm.inputValue === deleteGlobalCharConfirm.char.name) {
                    await deleteGlobalCharacter(deleteGlobalCharConfirm.char.id);
                    setDeleteGlobalCharConfirm(null);
                    // Restore focus to app window after modal closes
                    setTimeout(() => window.focus(), 100);
                  }
                }}
                disabled={deleteGlobalCharConfirm.inputValue !== deleteGlobalCharConfirm.char.name}
                className={`flex-1 py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${
                  deleteGlobalCharConfirm.inputValue === deleteGlobalCharConfirm.char.name
                    ? 'bg-red-600 text-white hover:bg-red-500 cursor-pointer'
                    : 'bg-gray-800 text-gray-600 cursor-not-allowed'
                }`}
              >
                <Trash2 size={16}/> ลบถาวร
              </button>
            </div>
          </div>
        </>
      )}
      
      {/* Delete GLOBAL Place Confirmation Modal (Type Name to Confirm) */}
      {deleteGlobalPlaceConfirm && (
        <>
          <div 
            className="fixed inset-0 bg-black/95 backdrop-blur-md z-[400]" 
            onClick={() => { setDeleteGlobalPlaceConfirm(null); setTimeout(() => window.focus(), 100); }}
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[401] bg-[#0d0d0d] border border-red-900/30 max-w-md w-full rounded-2xl p-6 shadow-2xl">
            <div className="text-center mb-6">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-950/30 border border-red-900/30 flex items-center justify-center">
                <AlertCircle size={32} className="text-red-500"/>
              </div>
              <h2 className="text-xl font-black text-white mb-2">ลบสถานที่จาก Global</h2>
              <p className="text-sm text-red-400 font-bold">⚠️ การกระทำนี้จะลบถาวรจากทุกโปรเจค!</p>
              <p className="text-xs text-gray-500 mt-1">สถานที่จะถูกลบออกจากฐานข้อมูลหลัก</p>
            </div>
            
            <div className="bg-red-950/10 border border-red-900/20 rounded-xl p-4 mb-6">
              <div className="flex items-center gap-3">
                {deleteGlobalPlaceConfirm.place.cover ? (
                  <img src={deleteGlobalPlaceConfirm.place.cover} className="w-10 h-10 rounded-lg object-cover border border-white/10"/>
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-red-900/30 flex items-center justify-center">
                    <MapPin size={20} className="text-red-400"/>
                  </div>
                )}
                <div>
                  <h4 className="font-bold text-white">{deleteGlobalPlaceConfirm.place.name}</h4>
                  <p className="text-xs text-gray-500">{deleteGlobalPlaceConfirm.place.type || 'ไม่ระบุประเภท'}</p>
                </div>
              </div>
            </div>
            
            <div className="mb-6">
              <label className="block text-xs text-gray-400 mb-2">พิมพ์ชื่อสถานที่เพื่อยืนยัน:</label>
              <input 
                type="text"
                value={deleteGlobalPlaceConfirm.inputValue}
                onChange={(e) => setDeleteGlobalPlaceConfirm({...deleteGlobalPlaceConfirm, inputValue: e.target.value})}
                placeholder={deleteGlobalPlaceConfirm.place.name}
                className="w-full bg-[#111] border border-red-900/30 rounded-lg px-4 py-3 text-white outline-none focus:border-red-500 transition-colors"
              />
            </div>
            
            <div className="flex gap-3">
              <button 
                onClick={() => { setDeleteGlobalPlaceConfirm(null); setTimeout(() => window.focus(), 100); }}
                className="flex-1 py-3 rounded-xl font-bold text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
              >
                ยกเลิก
              </button>
              <button 
                onClick={async () => {
                  if (deleteGlobalPlaceConfirm.inputValue === deleteGlobalPlaceConfirm.place.name) {
                    await deleteGlobalPlace(deleteGlobalPlaceConfirm.place.id);
                    setDeleteGlobalPlaceConfirm(null);
                    setTimeout(() => window.focus(), 100);
                  }
                }}
                disabled={deleteGlobalPlaceConfirm.inputValue !== deleteGlobalPlaceConfirm.place.name}
                className={`flex-1 py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${
                  deleteGlobalPlaceConfirm.inputValue === deleteGlobalPlaceConfirm.place.name
                    ? 'bg-red-600 text-white hover:bg-red-500 cursor-pointer'
                    : 'bg-gray-800 text-gray-600 cursor-not-allowed'
                }`}
              >
                <Trash2 size={16}/> ลบถาวร
              </button>
            </div>
          </div>
        </>
      )}
      
      {/* Delete PROJECT Place Confirmation Modal (Type Name to Confirm) */}
      {deleteProjectPlaceConfirm && (
        <>
          <div 
            className="fixed inset-0 bg-black/95 backdrop-blur-md z-[400]" 
            onClick={() => { setDeleteProjectPlaceConfirm(null); setTimeout(() => window.focus(), 100); }}
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[401] bg-[#0d0d0d] border border-red-900/30 max-w-md w-full rounded-2xl p-6 shadow-2xl">
            <div className="text-center mb-6">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-950/30 border border-red-900/30 flex items-center justify-center">
                <AlertCircle size={32} className="text-red-500"/>
              </div>
              <h2 className="text-xl font-black text-white mb-2">ลบสถานที่จากโปรเจค</h2>
              <p className="text-sm text-red-400 font-bold">⚠️ ไม่มีสำเนาใน Global - จะลบถาวร!</p>
              <p className="text-xs text-gray-500 mt-1">การกระทำนี้ไม่สามารถย้อนกลับได้</p>
            </div>
            
            <div className="bg-red-950/10 border border-red-900/20 rounded-xl p-4 mb-6">
              <div className="flex items-center gap-3">
                {deleteProjectPlaceConfirm.place.cover ? (
                  <img src={deleteProjectPlaceConfirm.place.cover} className="w-10 h-10 rounded-lg object-cover border border-white/10"/>
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-red-900/30 flex items-center justify-center">
                    <MapPin size={20} className="text-red-400"/>
                  </div>
                )}
                <div>
                  <h4 className="font-bold text-white">{deleteProjectPlaceConfirm.place.name}</h4>
                  <p className="text-xs text-gray-500">{deleteProjectPlaceConfirm.place.type || 'ไม่ระบุประเภท'}</p>
                </div>
              </div>
            </div>
            
            <div className="mb-6">
              <label className="block text-xs text-gray-400 mb-2">พิมพ์ชื่อสถานที่เพื่อยืนยัน:</label>
              <input 
                type="text"
                value={deleteProjectPlaceConfirm.inputValue}
                onChange={(e) => setDeleteProjectPlaceConfirm({...deleteProjectPlaceConfirm, inputValue: e.target.value})}
                placeholder={deleteProjectPlaceConfirm.place.name}
                className="w-full bg-[#111] border border-red-900/30 rounded-lg px-4 py-3 text-white outline-none focus:border-red-500 transition-colors"
                autoFocus
              />
            </div>
            
            <div className="flex gap-3">
              <button 
                onClick={() => { setDeleteProjectPlaceConfirm(null); setTimeout(() => window.focus(), 100); }}
                className="flex-1 py-3 rounded-xl font-bold text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
              >
                ยกเลิก
              </button>
              <button 
                onClick={async () => {
                  if (deleteProjectPlaceConfirm.inputValue === deleteProjectPlaceConfirm.place.name) {
                    removePlaceFromProject(deleteProjectPlaceConfirm.place.id);
                    setDeleteProjectPlaceConfirm(null);
                    setTimeout(() => window.focus(), 100);
                  }
                }}
                disabled={deleteProjectPlaceConfirm.inputValue !== deleteProjectPlaceConfirm.place.name}
                className={`flex-1 py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${
                  deleteProjectPlaceConfirm.inputValue === deleteProjectPlaceConfirm.place.name
                    ? 'bg-red-600 text-white hover:bg-red-500 cursor-pointer'
                    : 'bg-gray-800 text-gray-600 cursor-not-allowed'
                }`}
              >
                <Trash2 size={16}/> ลบถาวร
              </button>
            </div>
          </div>
        </>
      )}


      {/* GLOBAL DELETE ITEM MODAL */}
      {modals.active === 'deleteItem' && modals.data && (() => {
         const target = modals.data;
         const isTag = target._type === 'tag';
         const isCanvas = target.type === 'canvas';
         const name = target.title || target.name;
         
         // Calculate Tag Usage if applicable
         let usageCount = 0;
         if (isTag) {
             usageCount = allTaggableItems.filter(item => (item.tags || []).includes(target.id)).length;
         }

         return (
            <>
                <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-[300]" onClick={() => { setModals({ active: null, data: null }); setDeleteInputName(''); }} />
                <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[301] bg-[#0d0d0d] border border-red-900/50 rounded-2xl p-6 w-full max-w-sm shadow-2xl shadow-red-900/20">
                    <div className="text-center mb-6">
                        <div className="w-16 h-16 bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-900/20 text-red-500">
                            <Trash2 size={32}/>
                        </div>
                        <h3 className="text-white font-bold text-lg mb-2">Delete {isTag ? 'Tag' : (isCanvas ? 'Canvas' : 'Item')}?</h3>
                        
                        {isTag && (
                            <div className="mb-4 p-3 bg-red-950/30 rounded-lg border border-red-900/30">
                                <p className="text-red-300 text-xs font-bold uppercase mb-1">Impact Warning</p>
                                <p className="text-gray-400 text-xs">
                                    Used by <span className="text-white font-bold">{usageCount}</span> items. 
                                    Deleting this tag will remove it from all these files.
                                </p>
                            </div>
                        )}

                        <p className="text-gray-400 text-sm mb-4">
                            This action cannot be undone. <br/>
                            Please type <span className="text-red-400 font-mono font-bold select-all">{name}</span> to confirm.
                        </p>
                        
                        <input 
                            value={deleteInputName}
                            onChange={(e) => setDeleteInputName(e.target.value)}
                            className="w-full bg-black border border-red-900/30 rounded-xl p-3 text-white text-center outline-none focus:border-red-500 font-bold placeholder-gray-700"
                            placeholder={`Type "${name}" here`}
                            autoFocus
                        />
                    </div>
                    
                    <div className="flex gap-3">
                        <button 
                            onClick={() => { setModals({ active: null, data: null }); setDeleteInputName(''); }}
                            className="flex-1 py-3 rounded-xl bg-[#1a1a1a] text-gray-400 hover:text-white hover:bg-[#252525] font-bold transition-colors"
                        >
                            Cancel
                        </button>
                        <button 
                            onClick={handleConfirmDeleteGlobal}
                            disabled={deleteInputName !== name}
                            className={`flex-1 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
                                deleteInputName === name
                                ? 'bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-900/40'
                                : 'bg-red-900/10 text-red-900/50 cursor-not-allowed'
                            }`}
                        >
                            <Trash2 size={16}/> Delete
                        </button>
                    </div>
                </div>
            </>
         );
      })()}
      
      {/* === RESEARCH BROWSER MODAL (For /image slash command) === */}
      <ResearchBrowserModal
        isOpen={researchBrowserModal.isOpen}
        onClose={() => setResearchBrowserModal({ isOpen: false, insertCallback: null })}
        onSelectImage={(imageUrl) => {
          if (researchBrowserModal.insertCallback) {
            researchBrowserModal.insertCallback(imageUrl);
          }
          setResearchBrowserModal({ isOpen: false, insertCallback: null });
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
            const updatedManuscript = [...(currentDoc.manuscript || [])];
            const chapter = updatedManuscript[alchemyModal.chapterIdx];
            if (chapter?.scenes?.[alchemyModal.sceneIdx]) {
              chapter.scenes[alchemyModal.sceneIdx] = {
                ...chapter.scenes[alchemyModal.sceneIdx],
                ...alchemySettings
              };
              
              const updatedDoc = {
                ...currentDoc,
                manuscript: updatedManuscript,
                updatedAt: new Date().toISOString()
              };
              
              await ipcRenderer.invoke('vault:save', { 
                category: 'documents', 
                id: currentDoc.id, 
                data: updatedDoc 
              });
              
              setCurrentDoc(updatedDoc);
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

