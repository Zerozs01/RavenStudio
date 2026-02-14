import React, { Suspense } from "react";
import {
  AlertCircle,
  Book,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  EyeOff,
  FileSearch,
  FlaskConical,
  Hash,
  Home,
  Layers,
  MapPin,
  Network,
  RefreshCw,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
  Wind,
} from "lucide-react";
import { ErrorBoundary, NavItem } from "./ui";

const HomePage = React.lazy(() => import("./pages/HomePage"));
const WriterPage = React.lazy(() => import("./pages/WriterPage"));
const TagsPage = React.lazy(() => import("./pages/TagsPage"));
const TrashPage = React.lazy(() => import("./pages/TrashPage"));
const SettingsPage = React.lazy(() => import("./pages/SettingsPage"));
const CanvasPage = React.lazy(() => import("./pages/CanvasPage"));
const CharactersPage = React.lazy(() => import("./pages/CharactersPage"));
const PlacesPage = React.lazy(() => import("./pages/PlacesPage"));
const AtlasPage = React.lazy(() => import("./pages/AtlasPage"));
const LibraryPage = React.lazy(() => import("./pages/LibraryPage"));
const ResearchPage = React.lazy(() => import("./pages/ResearchPage"));

const AppMainLayout = ({
  css,
  isRawMode,
  isSidebarOpen,
  setSidebarOpen,
  activeTab,
  handleTabSwitch,
  currentDoc,
  hasUnsavedChanges,
  isEditingTitle,
  editingTitleValue,
  setEditingTitleValue,
  setEditingTitle,
  updateDocumentById,
  toggleIncognito,
  isIncognito,
  selectedScene,
  setAlchemyModal,
  setModals,
  saveCurrentDoc,
  saveStatus,
  dbTags,
  setDbTags,
  dbDocuments,
  tagPath,
  setTagPath,
  settings,
  saveToVault,
  loadVault,
  setActiveTab,
  setCurrentPath,
  openDocument,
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
  setResearchBrowserModal,
  dbLibrary,
  navigateToSceneFromCanvas,
  notifyVaultChange,
}) => {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />

      <nav
        className={`${isSidebarOpen ? "w-48" : "w-16"} bg-[#0a0a0a] border-r border-[#1a1a1a] flex flex-col transition-all duration-300 z-30 shadow-2xl`}
      >
        <div
          className={`p-4 border-b border-[#1a1a1a] flex items-center ${isSidebarOpen ? "justify-between" : "justify-center"} transition-all`}
        >
          {isSidebarOpen ? (
            <>
              <span className="font-black tracking-widest text-xs text-white italic uppercase">
                RAVENSTUDIO
              </span>
              <button
                onClick={() => setSidebarOpen(false)}
                className="bg-indigo-600 text-white p-1.5 rounded-lg hover:bg-indigo-500 shadow-[0_0_15px_rgba(79,70,229,0.5)] transition-all transform hover:scale-105"
              >
                <ChevronLeft size={14} />
              </button>
            </>
          ) : (
            <button
              onClick={() => setSidebarOpen(true)}
              className="bg-[#111] text-indigo-500 border border-indigo-900/30 p-2 rounded-lg hover:bg-indigo-600 hover:text-white hover:border-indigo-500 shadow-lg transition-all transform hover:scale-110"
            >
              <ChevronRight size={18} />
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="py-2">
            <NavItem
              icon={<Home size={18} />}
              label="Home"
              active={activeTab === "home"}
              onClick={() => handleTabSwitch("home")}
              isOpen={isSidebarOpen}
            />
            <NavItem
              icon={<Network size={18} />}
              label="Canvas"
              active={activeTab === "canvas"}
              onClick={() => handleTabSwitch("canvas")}
              isOpen={isSidebarOpen}
            />
            <NavItem
              icon={<FileSearch size={18} />}
              label="Research"
              active={activeTab === "research"}
              onClick={() => handleTabSwitch("research")}
              isOpen={isSidebarOpen}
            />
            <NavItem
              icon={<Hash size={18} />}
              label="Tags"
              active={activeTab === "tags"}
              onClick={() => handleTabSwitch("tags")}
              isOpen={isSidebarOpen}
            />
            {currentDoc && (
              <NavItem
                icon={<Layers size={18} />}
                label="Writer"
                active={activeTab === "writing"}
                onClick={() => handleTabSwitch("writing")}
                isOpen={isSidebarOpen}
              />
            )}
            <NavItem
              icon={<MapPin size={18} />}
              label="Places"
              active={activeTab === "places"}
              onClick={() => handleTabSwitch("places")}
              isOpen={isSidebarOpen}
            />
            <NavItem
              icon={<Users size={18} />}
              label="Characters"
              active={activeTab === "characters"}
              onClick={() => handleTabSwitch("characters")}
              isOpen={isSidebarOpen}
            />
            <NavItem
              icon={<Book size={18} />}
              label="Archive"
              active={activeTab === "library"}
              onClick={() => handleTabSwitch("library")}
              isOpen={isSidebarOpen}
            />
            <NavItem
              icon={<Wind size={18} />}
              label="Atlas"
              active={activeTab === "atlas_page"}
              onClick={() => handleTabSwitch("atlas_page")}
              isOpen={isSidebarOpen}
            />
            <div className="mt-4 border-t border-[#1a1a1a] pt-4">
              <NavItem
                icon={<Trash2 size={18} />}
                label="Trash"
                active={activeTab === "trash"}
                onClick={() => handleTabSwitch("trash")}
                isOpen={isSidebarOpen}
              />
              <NavItem
                icon={<Settings size={18} />}
                label="Settings"
                active={activeTab === "settings"}
                onClick={() => handleTabSwitch("settings")}
                isOpen={isSidebarOpen}
              />
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-[#1a1a1a] bg-[#080808]">
          <div className="flex items-center gap-2 opacity-50 justify-center">
            <ShieldCheck size={14} className="text-green-600" />
            {isSidebarOpen && (
              <span className="text-[8px] font-mono uppercase text-green-700">AES-256 SECURED</span>
            )}
          </div>
        </div>
      </nav>

      <main className="flex-1 flex flex-col bg-[#050505] relative overflow-hidden">
        {activeTab === "writing" && (
          <header className="h-10 border-b border-[#1a1a1a] bg-[#0d0d0d] flex items-center justify-between px-4 z-20">
            <div className="flex items-center gap-3">
              <div
                className={`w-2 h-2 rounded-full transition-all ${
                  hasUnsavedChanges
                    ? "bg-yellow-500 shadow-[0_0_8px_#eab308]"
                    : "bg-green-500 shadow-[0_0_8px_#22c55e]"
                }`}
                title={hasUnsavedChanges ? "Unsaved changes" : "All changes saved"}
              ></div>

              {isEditingTitle ? (
                <input
                  type="text"
                  value={editingTitleValue}
                  onChange={(e) => setEditingTitleValue(e.target.value)}
                  onBlur={async () => {
                    if (
                      editingTitleValue.trim() &&
                      currentDoc &&
                      editingTitleValue !== currentDoc.title
                    ) {
                      await updateDocumentById(currentDoc.id, {
                        title: editingTitleValue.trim(),
                        updatedAt: new Date().toISOString(),
                      });
                    }
                    setEditingTitle(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.target.blur();
                    if (e.key === "Escape") {
                      setEditingTitle(false, currentDoc?.title || "");
                    }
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
                  {currentDoc?.title || "RAVENVAULT V9.0"}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => toggleIncognito()}
                className={`p-1.5 rounded transition-all ${
                  isIncognito
                    ? "bg-indigo-600 text-white shadow-[0_0_15px_rgba(79,70,229,0.5)]"
                    : "text-gray-600 hover:text-white"
                }`}
                title="Incognito Mode"
              >
                <EyeOff size={14} />
              </button>
              <button
                onClick={() => {
                  if (
                    selectedScene &&
                    currentDoc?.manuscript?.[selectedScene.chapterIdx]?.scenes?.[selectedScene.sceneIdx]
                  ) {
                    const scene =
                      currentDoc.manuscript[selectedScene.chapterIdx].scenes[selectedScene.sceneIdx];
                    setAlchemyModal({
                      visible: true,
                      scene,
                      chapterIdx: selectedScene.chapterIdx,
                      sceneIdx: selectedScene.sceneIdx,
                    });
                  }
                }}
                disabled={!selectedScene}
                className={`p-1.5 rounded transition-all ${
                  selectedScene
                    ? "text-indigo-400 hover:text-indigo-300 hover:bg-indigo-900/30"
                    : "text-gray-700 cursor-not-allowed"
                }`}
                title={selectedScene ? "Scene Alchemy Settings" : "Select a scene first"}
              >
                <FlaskConical size={14} />
              </button>
              <button
                onClick={() => setModals({ active: "export", data: null })}
                className="p-1.5 text-gray-600 hover:text-white transition-all"
                title="Export"
              >
                <Download size={14} />
              </button>
              <button
                onClick={saveCurrentDoc}
                disabled={saveStatus === "saving"}
                className={`px-4 py-1 rounded-lg text-[9px] font-black transition-all flex items-center gap-1.5 ${
                  saveStatus === "saving"
                    ? "bg-gray-600 text-white cursor-wait"
                    : saveStatus === "success"
                      ? "bg-green-600 text-white"
                      : saveStatus === "error"
                        ? "bg-red-600 text-white"
                        : "bg-white text-black hover:bg-gray-200"
                }`}
              >
                {saveStatus === "saving" && <RefreshCw size={10} className="animate-spin" />}
                {saveStatus === "success" && <CheckCircle2 size={10} />}
                {saveStatus === "error" && <AlertCircle size={10} />}
                {saveStatus === "saving"
                  ? "SAVING"
                  : saveStatus === "success"
                    ? "SAVED"
                    : saveStatus === "error"
                      ? "ERROR"
                      : "SAVE"}
              </button>
            </div>
          </header>
        )}

        <div className="flex-1 flex overflow-hidden">
          <div
            className={`flex-1 overflow-y-auto custom-scrollbar bg-[#18181b] ${
              activeTab === "writing" || activeTab === "research" || activeTab === "canvas"
                ? "p-0"
                : "p-12"
            }`}
          >
            <ErrorBoundary resetKey={activeTab}>
              <Suspense
                fallback={
                  <div className="flex items-center justify-center h-full min-h-[50vh]">
                    <div className="text-center space-y-4 animate-pulse">
                      <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
                      <p className="text-xs text-gray-500 font-mono uppercase tracking-widest">
                        Loading Module...
                      </p>
                    </div>
                  </div>
                }
              >
                {activeTab === "home" && (
                  <HomePage openDocument={openDocument} updateDocumentById={updateDocumentById} />
                )}

                {activeTab === "tags" && (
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

                {activeTab === "writing" && (
                  <WriterPage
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
                )}

                {activeTab === "library" && <LibraryPage dbLibrary={dbLibrary} setModals={setModals} />}

                {activeTab === "atlas_page" && (
                  <AtlasPage dbAtlas={dbAtlas} setModals={setModals} insertText={insertText} />
                )}

                {activeTab === "characters" && <CharactersPage setModals={setModals} />}

                {activeTab === "places" && <PlacesPage setModals={setModals} />}

                {activeTab === "research" && <ResearchPage />}

                {activeTab === "canvas" && (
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
    </>
  );
};

export default AppMainLayout;
