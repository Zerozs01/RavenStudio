import React from "react";
import AppPageContent from "./app-main-layout/AppPageContent";
import AppSidebar from "./app-main-layout/AppSidebar";
import WritingHeader from "./app-main-layout/WritingHeader";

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

      <AppSidebar
        isSidebarOpen={isSidebarOpen}
        setSidebarOpen={setSidebarOpen}
        activeTab={activeTab}
        handleTabSwitch={handleTabSwitch}
        currentDoc={currentDoc}
      />

      <main className="flex-1 flex flex-col bg-[#050505] relative overflow-hidden">
        {activeTab === "writing" && (
          <WritingHeader
            hasUnsavedChanges={hasUnsavedChanges}
            isEditingTitle={isEditingTitle}
            editingTitleValue={editingTitleValue}
            setEditingTitleValue={setEditingTitleValue}
            setEditingTitle={setEditingTitle}
            updateDocumentById={updateDocumentById}
            currentDoc={currentDoc}
            toggleIncognito={toggleIncognito}
            isIncognito={isIncognito}
            selectedScene={selectedScene}
            setAlchemyModal={setAlchemyModal}
            setModals={setModals}
            saveCurrentDoc={saveCurrentDoc}
            saveStatus={saveStatus}
          />
        )}

        <div className="flex-1 flex overflow-hidden">
          <AppPageContent
            activeTab={activeTab}
            openDocument={openDocument}
            updateDocumentById={updateDocumentById}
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
            showContextMenu={showContextMenu}
            dbIdeas={dbIdeas}
            dbCanvases={dbCanvases}
            saveVaultItem={saveVaultItem}
            deleteVaultItem={deleteVaultItem}
            getFullVaultItem={getFullVaultItem}
            getAllProjectsTrash={getAllProjectsTrash}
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
    </>
  );
};

export default AppMainLayout;
