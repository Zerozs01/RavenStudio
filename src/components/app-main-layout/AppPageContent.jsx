import React, { Suspense, useEffect, useState } from "react";
import { ErrorBoundary } from "../ui";

const HomePage = React.lazy(() => import("../pages/HomePage"));
const WriterPage = React.lazy(() => import("../pages/WriterPage"));
const TagsPage = React.lazy(() => import("../pages/TagsPage"));
const TrashPage = React.lazy(() => import("../pages/TrashPage"));
const SettingsPage = React.lazy(() => import("../pages/SettingsPage"));
const CanvasPage = React.lazy(() => import("../pages/CanvasPage"));
const CharactersPage = React.lazy(() => import("../pages/CharactersPage"));
const PlacesPage = React.lazy(() => import("../pages/PlacesPage"));
const ResearchPage = React.lazy(() => import("../pages/ResearchPage"));

const loadingFallback = (
  <div className="flex items-center justify-center h-full min-h-[50vh]">
    <div className="text-center space-y-4 animate-pulse">
      <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
      <p className="text-xs text-gray-500 font-mono uppercase tracking-widest">Loading Module...</p>
    </div>
  </div>
);

const AppPageContent = ({
  activeTab,
  openDocument,
  updateDocumentById,
  dbTags,
  setDbTags,
  dbDocuments,
  tagPath,
  setTagPath,
  settings,
  saveToVault,
  loadVault,
  setModals,
  setActiveTab,
  setCurrentPath,
  showContextMenu,
  dbIdeas,
  dbCanvases,
  saveVaultItem,
  deleteVaultItem,
  getFullVaultItem,
  getAllProjectsTrash,
  restoreFromMainTrash,
  restoreAllFromProject,
  deleteFromMainTrash,
  deleteAllFromProject,
  inspectScene,
  selectScene,
  selectChapter,
  isRightSidebarOpen,
  setRightSidebarOpen,
  toolkitTab,
  setToolkitTab,
  editorRef,
  setEditorRef,
  viewMode,
  setViewMode,
  insertText,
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
  deleteResearchFile,
  insertResearchImage,
  ipcRenderer,
  isIncognito,
  setResearchBrowserModal,
  dbLibrary,
  currentDoc,
  navigateToSceneFromCanvas,
  notifyVaultChange,
}) => {
  // Track visited tabs for keep-alive DOM retention
  const [visitedTabs, setVisitedTabs] = useState(() => new Set([activeTab]));

  useEffect(() => {
    setVisitedTabs((prev) => {
      if (prev.has(activeTab)) return prev;
      const next = new Set(prev);
      next.add(activeTab);
      return next;
    });
  }, [activeTab]);

  // Background prefetch all page route chunks during browser idle time
  useEffect(() => {
    const prefetchRoutes = () => {
      import("../pages/HomePage");
      import("../pages/WriterPage");
      import("../pages/CanvasPage");
      import("../pages/CharactersPage");
      import("../pages/PlacesPage");
      import("../pages/ResearchPage");
      import("../pages/TagsPage");
      import("../pages/TrashPage");
      import("../pages/SettingsPage");
    };

    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(prefetchRoutes);
    } else {
      setTimeout(prefetchRoutes, 250);
    }
  }, []);

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar bg-[#18181b] p-0 relative">
      <ErrorBoundary resetKey={activeTab}>
        <Suspense fallback={loadingFallback}>
          {activeTab === "home" && (
            <HomePage openDocument={openDocument} updateDocumentById={updateDocumentById} />
          )}

          {activeTab === "tags" && (
            <TagsPage
              dbTags={dbTags}
              setDbTags={setDbTags}
              dbDocuments={dbDocuments}
              dbCanvases={dbCanvases}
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

          {activeTab === "settings" && <SettingsPage />}

          {activeTab === "trash" && (
            <TrashPage
              dbDocuments={dbDocuments}
              dbIdeas={dbIdeas}
              dbTags={dbTags}
              dbCanvases={dbCanvases}
              loadVault={loadVault}
              saveVaultItem={saveVaultItem}
              deleteVaultItem={deleteVaultItem}
              getFullVaultItem={getFullVaultItem}
              getAllProjectsTrash={getAllProjectsTrash}
              restoreFromMainTrash={restoreFromMainTrash}
              restoreAllFromProject={restoreAllFromProject}
              deleteFromMainTrash={deleteFromMainTrash}
              deleteAllFromProject={deleteAllFromProject}
            />
          )}

          {/* Heavy interactive tabs (Writer, Canvas) use keep-alive rendering for instant 0ms switching */}
          {visitedTabs.has("writing") && (
            <div className={`h-full w-full ${activeTab === "writing" ? "block" : "hidden"}`}>
              <WriterPage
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
                setModals={setModals}
                deleteResearchFile={deleteResearchFile}
                insertResearchImage={insertResearchImage}
                updateDocumentById={updateDocumentById}
                ipcRenderer={ipcRenderer}
                isIncognito={isIncognito}
                setResearchBrowserModal={setResearchBrowserModal}
              />
            </div>
          )}

          {activeTab === "characters" && <CharactersPage setModals={setModals} />}

          {activeTab === "places" && <PlacesPage setModals={setModals} />}

          {activeTab === "research" && <ResearchPage />}

          {visitedTabs.has("canvas") && (
            <div className={`h-full w-full ${activeTab === "canvas" ? "block" : "hidden"}`}>
              <CanvasPage
                currentDoc={currentDoc}
                loadVault={loadVault}
                navigateToSceneFromCanvas={navigateToSceneFromCanvas}
                notifyVaultChange={notifyVaultChange}
                dbTags={dbTags}
              />
            </div>
          )}
        </Suspense>
      </ErrorBoundary>
    </div>
  );
};

export default AppPageContent;
