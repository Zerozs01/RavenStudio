import React from "react";
import SceneAlchemyModal from "../SceneAlchemyModal";
import ResearchBrowserModal from "../ResearchBrowserModal";
import { GlobalSearchModal } from "../ui";

const ResearchAndSearchOverlays = ({
  researchBrowserModal,
  setResearchBrowserModal,
  alchemyModal,
  setAlchemyModal,
  currentDoc,
  updateDocumentById,
  isSearchOpen,
  setIsSearchOpen,
  openDocument,
  setActiveTab,
  setModals,
  ipcRenderer,
}) => {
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
        onSelectResult={async (result) => {
          const cat = result._category || result._source || result.type;
          if (cat === "documents" || result.manuscript) {
            await openDocument(result);
          } else if (cat === "characters") {
            setActiveTab("characters");
            setModals({ active: "editChar", data: result });
          } else if (cat === "places") {
            setActiveTab("places");
            setModals({ active: "editPlace", data: result });
          } else if (cat === "research") {
            setActiveTab("research");
            if (result.path) {
              ipcRenderer.invoke("shell:open", result.path);
            }
          }
        }}
      />
    </>
  );
};

export default ResearchAndSearchOverlays;
