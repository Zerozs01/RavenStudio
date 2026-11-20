import React from "react";
import AppPageContent from "./app-main-layout/AppPageContent";
import AppSidebar from "./app-main-layout/AppSidebar";
import WritingHeader from "./app-main-layout/WritingHeader";
import "./AppMainLayout.css";

const AppMainLayout = ({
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
  executeExport,
  exportToGoogleDoc,
  saveCurrentDoc,
  saveStatus,
  saveToVault,
  setActiveTab,
  openDocument,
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
  loadVault,
  navigateToSceneFromCanvas,
  notifyVaultChange,
}) => {
  return (
    <div className="flex flex-col w-full h-full overflow-hidden">
      <WritingHeader
        activeTab={activeTab}
        executeExport={executeExport}
        exportToGoogleDoc={exportToGoogleDoc}
      />

      <div className="flex-1 flex overflow-hidden">
        <AppSidebar
          handleTabSwitch={handleTabSwitch}
        />

        <main className="flex-1 flex flex-col bg-[#050505] relative overflow-hidden">
          <div className="flex-1 flex overflow-hidden">
            <AppPageContent
            activeTab={activeTab}
            openDocument={openDocument}
            updateDocumentById={updateDocumentById}
            saveToVault={saveToVault}
            loadVault={loadVault}
            setModals={setModals}
            setActiveTab={setActiveTab}
            saveVaultItem={saveVaultItem}
            deleteVaultItem={deleteVaultItem}
            getFullVaultItem={getFullVaultItem}
            getAllProjectsTrash={getAllProjectsTrash}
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
            deleteResearchFile={deleteResearchFile}
            insertResearchImage={insertResearchImage}
            ipcRenderer={ipcRenderer}
            isIncognito={isIncognito}
            setResearchBrowserModal={setResearchBrowserModal}
            dbLibrary={dbLibrary}
            currentDoc={currentDoc}
            navigateToSceneFromCanvas={navigateToSceneFromCanvas}
            notifyVaultChange={notifyVaultChange}
          />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AppMainLayout;
