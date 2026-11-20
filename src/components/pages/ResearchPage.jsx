import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { requireIpcRenderer } from '../../utils/electronBridge';
import { extractImageFilesFromEvent } from '../../utils/clipboardImageHelper';
import { useSettingsStore } from '../../stores';
import { useVaultStore } from '../../stores';
import useResearchContextActions from '../../hooks/useResearchContextActions';
import useResearchFilters from '../../hooks/useResearchFilters';
import useResearchImportWorkflow from '../../hooks/useResearchImportWorkflow';
import useResearchPreviewState from '../../hooks/useResearchPreviewState';
import useResearchSelectionDnD from '../../hooks/useResearchSelectionDnD';
import useResearchStructureActions from '../../hooks/useResearchStructureActions';
import ResearchToolbar from '../research/ResearchToolbar';
import ResearchBreadcrumbBar from '../research/ResearchBreadcrumbBar';
import ResearchContentArea from '../research/ResearchContentArea';
import ResearchContextMenu from '../research/ResearchContextMenu';
import ResearchPreviewPanel from '../research/ResearchPreviewPanel';
import ResearchFilterPanel from '../research/ResearchFilterPanel';
import ResearchModals from '../research/ResearchModals';
import ResearchImportOverlays from '../research/ResearchImportOverlays';

const ipcRenderer = requireIpcRenderer();

/**
 * ResearchPage - The Alchemist's Library
 * Managing assets, references, and research materials
 */
const ResearchPage = () => {
  const { singleClickNav } = useSettingsStore();
  const { dbTags, saveToVault, loadVault } = useVaultStore();
  
  const [files, setFiles] = useState([]); // Flat list of root items ? No, tree structure.
  const [isLoading, setIsLoading] = useState(true);
  const [currentPath, setCurrentPath] = useState([]); // Stack of folder objects {id, name}
  const [viewMode, setViewMode] = useState('grid');
  
  // === CONTEXT MENU STATE ===
  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0, target: null, targetType: null }); // targetType: 'folder' | 'file'
  
  // Preview-related state is managed by useResearchPreviewState hook.
  
  // Notify App.jsx to refresh vault data (Tags Page sync)
  const notifyVaultChange = () => {
      window.dispatchEvent(new CustomEvent('raven:refresh-vault'));
  };

  // Load files from vault
  const loadFiles = async () => {
    try {
      setIsLoading(true);
      const result = await ipcRenderer.invoke('vault:list', { category: 'research' });
      setFiles(result || []);
    } catch (err) {
      console.error('Failed to load research:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadFiles();
    loadVault(); // Load dbTags for tag autocomplete
  }, []);

  const pendingScrollIdRef = useRef(null);

  // Listen for navigation commands from Tags Page / Global Search (via localStorage + CustomEvent)
  useEffect(() => {
    let highlightTimeout = null;

    const checkNavigateCommand = () => {
        const navData = localStorage.getItem('raven-research-navigate');
        if (!navData) return;
        
        try {
            const { path, highlightId, timestamp } = JSON.parse(navData);
            
            // Only process if recent (within 2 seconds)
            if (Date.now() - timestamp > 2000) return;
            
            // Clear the command
            localStorage.removeItem('raven-research-navigate');
            
            // Set the path
            if (path && path.length > 0) {
                setCurrentPath(path);
            }
            
            // Highlight the file after a short delay (let UI update)
            if (highlightId) {
                clearTimeout(highlightTimeout);
                pendingScrollIdRef.current = highlightId;
                highlightTimeout = setTimeout(() => {
                    setSelectedId(highlightId);
                }, 100);
            }
        } catch (e) {
            console.error('Parse navigate command error:', e);
        }
    };
    
    // Check immediately, on custom navigation event, and on cross-window storage change
    checkNavigateCommand();
    window.addEventListener('raven:research-navigate', checkNavigateCommand);
    window.addEventListener('storage', checkNavigateCommand);

    return () => {
        window.removeEventListener('raven:research-navigate', checkNavigateCommand);
        window.removeEventListener('storage', checkNavigateCommand);
        clearTimeout(highlightTimeout);
    };
  }, []);

  // Compute current directory contents based on currentPath
  const currentContent = useMemo(() => {
    if (currentPath.length === 0) return files;
    
    // Traverse the tree
    let currentLevel = files;
    for (const folder of currentPath) {
      const found = currentLevel.find(item => item.name === folder.name && item.type === 'folder');
      if (found) {
        currentLevel = found.children || [];
      } else {
        return []; // Folder might have been deleted
      }
    }
    return currentLevel;
  }, [files, currentPath]);

  const {
    filterPanelOpen,
    setFilterPanelOpen,
    currentFilters,
    setCurrentFilters,
    filteredContent,
    hasActiveFilters,
  } = useResearchFilters({
    currentContent,
    dbTags,
  });

  const {
    selectedId,
    setSelectedId,
    selectedIds,
    dragOverTarget,
    clipboard,
    previewItem,
    setPreviewItem,
    clearSelection,
    getSelectedItems,
    handleItemClick,
    handleDragOver,
    handleDragStart,
    handleDropOnFolder,
    handleDragEnterBreadcrumb,
    handleDropBreadcrumbFinal,
    openPreview,
  } = useResearchSelectionDnD({
    ipcRenderer,
    filteredContent,
    currentContent,
    currentPath,
    loadFiles,
    notifyVaultChange,
  });

  const {
    previewPanelOpen,
    setPreviewPanelOpen,
    panelWidth,
    setPanelWidth,
    compareSplit,
    setCompareSplit,
    pinnedItems,
    setPinnedItems,
    propertiesPopup,
    setPropertiesPopup,
    selectedItem,
    handleUpdateRating,
    handlePinItem,
    openPropertiesPopup,
    saveProperties,
  } = useResearchPreviewState({
    ipcRenderer,
    files,
    setFiles,
    selectedId,
    filteredContent,
    loadFiles,
    notifyVaultChange,
  });

  const {
    quickLinkInput,
    setQuickLinkInput,
    linkSaving,
    ghostPreview,
    importProgress,
    fileInputRef,
    handleQuickSaveLink,
    handleImportClick,
    handleFileChange,
    handlePasteImage,
    handleExternalDragEnter,
    handleExternalDragLeave,
    handleExternalDragOver,
    handleExternalDropOnFolder,
    handleExternalDropOnPage,
    handleFolderDragEnterForGhost,
    handleFolderDragLeaveForGhost,
  } = useResearchImportWorkflow({
    ipcRenderer,
    currentPath,
    loadFiles,
    loadVault,
    notifyVaultChange,
  });

  // === 📋 CLIPBOARD PASTE HANDLER (SNIPPING TOOL / SCREENSHOTS) ===
  useEffect(() => {
    const handlePaste = async (e) => {
      const activeEl = document.activeElement;
      const isInput = activeEl && (
        activeEl.tagName === 'INPUT' ||
        activeEl.tagName === 'TEXTAREA' ||
        activeEl.isContentEditable
      );

      // Check if clipboard has image data (e.g. from Snipping Tool)
      const imageFiles = extractImageFilesFromEvent(e);

      if (imageFiles.length > 0) {
        e.preventDefault();
        e.stopPropagation();

        for (const file of imageFiles) {
          await handlePasteImage(file);
        }
        return;
      }

      // If user pasted a URL outside of an active text input, save it as a link
      if (!isInput) {
        const text = e.clipboardData?.getData('text/plain')?.trim();
        if (text && (text.startsWith('http://') || text.startsWith('https://'))) {
          e.preventDefault();
          await handleQuickSaveLink(text);
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => {
      window.removeEventListener('paste', handlePaste);
    };
  }, [handlePasteImage, handleQuickSaveLink]);

  // === 🌐 OPEN LINK IN BROWSER ===
  const handleOpenLink = useCallback(async (url) => {
    try {
      await ipcRenderer.invoke('vault:openLink', { url });
    } catch (err) {
      console.error('Failed to open link:', err);
    }
  }, []);

  const {
    showFolderModal,
    setShowFolderModal,
    newFolderName,
    setNewFolderName,
    deleteFolderTarget,
    setDeleteFolderTarget,
    isDeletingFolder,
    handleNewFolderClick,
    confirmNewFolder,
    handleDelete,
    confirmDeleteFolder,
    cancelDeleteFolder,
    enterFolder,
    navigateUp,
    handleContextMenu,
  } = useResearchStructureActions({
    ipcRenderer,
    currentPath,
    setCurrentPath,
    loadFiles,
    notifyVaultChange,
    setContextMenu,
  });

  const {
    renameModal,
    setRenameModal,
    fileRenameModal,
    setFileRenameModal,
    propertiesModal,
    setPropertiesModal,
    subFolderModal,
    setSubFolderModal,
    tagEditorModal,
    setTagEditorModal,
    colorPickerModal,
    setColorPickerModal,
    exportModal,
    setExportModal,
    closeContextMenu,
    openRenameModal,
    handleRename,
    openFileRenameModal,
    handleFileRename,
    handleNewSubFolder,
    confirmNewSubFolder,
    openPropertiesModal,
    handleDeleteFolder,
    handleExportFolder,
    handleExportFile,
    performExport,
    handleCreateTag,
    openTagEditor,
    saveFileTags,
    openColorPicker,
    saveFolderColor,
    folderColors,
  } = useResearchContextActions({
    ipcRenderer,
    saveToVault,
    loadVault,
    loadFiles,
    notifyVaultChange,
    contextMenu,
    setContextMenu,
    selectedIds,
    getSelectedItems,
    clearSelection,
    onRequestDeleteFolder: setDeleteFolderTarget,
  });

  const contentResetKey = useMemo(
    () => JSON.stringify({ currentPath, currentFilters }),
    [currentPath, currentFilters]
  );

  useEffect(() => {
    if (!selectedId || pendingScrollIdRef.current !== selectedId) return;
    const element = document.querySelector(`[data-item-id="${selectedId}"]`);
    if (element) {
      pendingScrollIdRef.current = null;
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [selectedId, filteredContent]);

  const handleToggleFilterPanel = useCallback(() => {
    setFilterPanelOpen((prev) => !prev);
  }, [setFilterPanelOpen]);

  const handleTogglePreviewPanel = useCallback(() => {
    setPreviewPanelOpen((prev) => !prev);
  }, [setPreviewPanelOpen]);

  const handleClearSelectedItem = useCallback(() => {
    setSelectedId(null);
  }, [setSelectedId]);

  return (
    <div 
      className="w-full h-full flex flex-col bg-[#050505] text-white relative font-sans animate-in fade-in duration-300"
      onDragEnter={handleExternalDragEnter}
      onDragLeave={handleExternalDragLeave}
      onDragOver={handleExternalDragOver}
      onDrop={handleExternalDropOnPage}
    >
      <ResearchImportOverlays
        ghostPreview={ghostPreview}
        currentPath={currentPath}
        importProgress={importProgress}
      />
      
      <ResearchModals
        previewItem={previewItem}
        setPreviewItem={setPreviewItem}
        propertiesPopup={propertiesPopup}
        setPropertiesPopup={setPropertiesPopup}
        saveProperties={saveProperties}
        fileRenameModal={fileRenameModal}
        setFileRenameModal={setFileRenameModal}
        handleFileRename={handleFileRename}
        exportModal={exportModal}
        setExportModal={setExportModal}
        performExport={performExport}
        renameModal={renameModal}
        setRenameModal={setRenameModal}
        handleRename={handleRename}
        propertiesModal={propertiesModal}
        setPropertiesModal={setPropertiesModal}
        subFolderModal={subFolderModal}
        setSubFolderModal={setSubFolderModal}
        confirmNewSubFolder={confirmNewSubFolder}
        tagEditorModal={tagEditorModal}
        setTagEditorModal={setTagEditorModal}
        dbTags={dbTags}
        handleCreateTag={handleCreateTag}
        saveFileTags={saveFileTags}
        colorPickerModal={colorPickerModal}
        setColorPickerModal={setColorPickerModal}
        folderColors={folderColors}
        saveFolderColor={saveFolderColor}
        showFolderModal={showFolderModal}
        setShowFolderModal={setShowFolderModal}
        newFolderName={newFolderName}
        setNewFolderName={setNewFolderName}
        confirmNewFolder={confirmNewFolder}
        deleteFolderTarget={deleteFolderTarget}
        isDeletingFolder={isDeletingFolder}
        confirmDeleteFolder={confirmDeleteFolder}
        cancelDeleteFolder={cancelDeleteFolder}
      />

      <ResearchFilterPanel
        filterPanelOpen={filterPanelOpen}
        setFilterPanelOpen={setFilterPanelOpen}
        currentFilters={currentFilters}
        setCurrentFilters={setCurrentFilters}
        dbTags={dbTags}
      />

      {/* === CONTEXT MENU (Folder / File) === */}
      <ResearchContextMenu
        contextMenu={contextMenu}
        closeContextMenu={closeContextMenu}
        openTagEditor={openTagEditor}
        openFileRenameModal={openFileRenameModal}
        openPreview={openPreview}
        handleExportFile={handleExportFile}
        handleDelete={handleDelete}
        handleOpenLink={handleOpenLink}
        openRenameModal={openRenameModal}
        handleNewSubFolder={handleNewSubFolder}
        openPropertiesModal={openPropertiesModal}
        openColorPicker={openColorPicker}
        handleExportFolder={handleExportFolder}
        handleDeleteFolder={handleDeleteFolder}
      />

      {/* Hidden Input */}
      <input 
        type="file" 
        multiple 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        className="hidden" 
        accept="image/*,.pdf,.txt,.md"
      />

      <ResearchToolbar
        filesCount={files.length}
        onNewFolder={handleNewFolderClick}
        onImportAssets={handleImportClick}
        quickLinkInput={quickLinkInput}
        setQuickLinkInput={setQuickLinkInput}
        onQuickSaveLink={handleQuickSaveLink}
        linkSaving={linkSaving}
        filterPanelOpen={filterPanelOpen}
        hasActiveFilters={hasActiveFilters}
        onToggleFilterPanel={handleToggleFilterPanel}
        viewMode={viewMode}
        setViewMode={setViewMode}
        previewPanelOpen={previewPanelOpen}
        onTogglePreviewPanel={handleTogglePreviewPanel}
      />

      <div className="flex-1 overflow-hidden flex flex-col">
        <ResearchBreadcrumbBar
          currentPath={currentPath}
          navigateUp={navigateUp}
          handleDragOver={handleDragOver}
          handleDragEnterBreadcrumb={handleDragEnterBreadcrumb}
          handleDropBreadcrumbFinal={handleDropBreadcrumbFinal}
          dragOverTarget={dragOverTarget}
        />

        {/* Main Content Row: File Grid + Preview Panel */}
        <div className="flex-1 flex overflow-hidden">
          {/* Content Area */}
          <ResearchContentArea
            isLoading={isLoading}
            filteredContent={filteredContent}
            resetKey={contentResetKey}
            selectedId={selectedId}
            viewMode={viewMode}
            selectedIds={selectedIds}
            clipboard={clipboard}
            ghostPreview={ghostPreview}
            dbTags={dbTags}
            singleClickNav={singleClickNav}
            onClearSelectedItem={handleClearSelectedItem}
            onImportAssets={handleImportClick}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onExternalDragOver={handleExternalDragOver}
            onFolderDragEnterForGhost={handleFolderDragEnterForGhost}
            onFolderDragLeaveForGhost={handleFolderDragLeaveForGhost}
            onExternalDropOnFolder={handleExternalDropOnFolder}
            onDropOnFolder={handleDropOnFolder}
            onContextMenu={handleContextMenu}
            onItemClick={handleItemClick}
            onEnterFolder={enterFolder}
            onOpenLink={handleOpenLink}
            onOpenPreview={openPreview}
            onDeleteItem={handleDelete}
          />

        {/* === PREVIEW PANEL === */}
        {previewPanelOpen && (selectedItem || pinnedItems.length > 0) && (
          <ResearchPreviewPanel
            selectedItem={selectedItem}
            pinnedItems={pinnedItems}
            panelWidth={panelWidth}
            setPanelWidth={setPanelWidth}
            compareSplit={compareSplit}
            setCompareSplit={setCompareSplit}
            setPreviewPanelOpen={setPreviewPanelOpen}
            setPinnedItems={setPinnedItems}
            handlePinItem={handlePinItem}
            handleUpdateRating={handleUpdateRating}
            openPropertiesPopup={openPropertiesPopup}
            setTagEditorModal={setTagEditorModal}
            handleOpenLink={handleOpenLink}
            dbTags={dbTags}
          />
        )}
      </div>
      </div>
    </div>
  );
};



// === SUB-COMPONENT: File Preview Pane ===
export default ResearchPage;

