import React, { useEffect } from "react";
import SceneAlchemyModal from "../SceneAlchemyModal";
import ResearchBrowserModal from "../ResearchBrowserModal";
import { GlobalSearchModal } from "../ui";
import { useUIStore, useBinderStore, useDocumentStore, useCharacterStore, usePlaceStore } from "../../stores";
import { requireIpcRenderer } from "../../utils/electronBridge";

const ipcRenderer = requireIpcRenderer();

const ResearchAndSearchOverlays = ({
  openDocument,
  updateDocumentById,
}) => {
  const {
    researchBrowserModal,
    setResearchBrowserModal,
    isSearchOpen,
    setIsSearchOpen,
    setActiveTab,
    setModals,
  } = useUIStore();

  const { alchemyModal, setAlchemyModal } = useBinderStore();
  const currentDoc = useDocumentStore((state) => state.currentDoc);
  const setEditingProjectChar = useCharacterStore((state) => state.setEditingProjectChar);
  const setQuickViewPlace = usePlaceStore((state) => state.setQuickViewPlace);

  // === RESEARCH BROWSER EVENT LISTENER ===
  // Listen for /image slash command to open Research Browser
  useEffect(() => {
    const handleOpenResearchBrowser = (e) => {
      const { insertCallback } = e.detail || {};
      setResearchBrowserModal({
        isOpen: true,
        insertCallback: insertCallback || null,
        mode: "insert",
      });
    };
    
    window.addEventListener("raven:open-research-browser", handleOpenResearchBrowser);
    return () => window.removeEventListener("raven:open-research-browser", handleOpenResearchBrowser);
  }, [setResearchBrowserModal]);

  // Navigate to file location in Research page and highlight it
  const navigateToResearchFile = (item) => {
    if (!item || item._source !== 'research') return;
    
    const itemId = item.id;
    const pathParts = itemId.split('/');
    pathParts.pop(); // Remove filename
    
    let pathArray = [];
    let currentPathString = '';
    for (const part of pathParts) {
        currentPathString = currentPathString ? `${currentPathString}/${part}` : part;
        pathArray.push({ id: currentPathString, name: part });
    }
    
    setActiveTab('research');
    
    localStorage.setItem('raven-research-navigate', JSON.stringify({
        path: pathArray,
        highlightId: itemId,
        timestamp: Date.now()
    }));
    window.dispatchEvent(new CustomEvent('raven:research-navigate'));
  };

  return (
    <>
      <ResearchBrowserModal
        isOpen={researchBrowserModal.isOpen}
        mode={researchBrowserModal.mode}
        onClose={() => setResearchBrowserModal({ isOpen: false, insertCallback: null, mode: "insert" })}
        onSelectImage={(imagePayload, imageName, item) => {
          if (researchBrowserModal.insertCallback) {
            researchBrowserModal.insertCallback(imagePayload, imageName, item);
          }
          setResearchBrowserModal({ isOpen: false, insertCallback: null, mode: "insert" });
        }}
      />

      <SceneAlchemyModal
        isOpen={alchemyModal.visible}
        onClose={() =>
          setAlchemyModal({ visible: false, scene: null, chapterIdx: null, sceneIdx: null })
        }
        sceneData={alchemyModal.scene}
        characters={currentDoc?.characters || []}
        onSave={async (alchemySettings) => {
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

      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectResult={(result) => {
          if (!result) return;

          if (['documents', 'canvases', 'archive', 'ideas'].includes(result._category) ||
              (result._category === 'research' && result.type === 'canvas')) {
            openDocument(result);
          } else if (result._category === 'characters') {
            setActiveTab('characters');
            setEditingProjectChar(result);
          } else if (result._category === 'places') {
            setActiveTab('places');
            setQuickViewPlace(result);
          } else if (result._category === 'research') {
            navigateToResearchFile(result);
          } else {
            openDocument(result);
          }
        }}
      />
    </>
  );
};

export default ResearchAndSearchOverlays;
