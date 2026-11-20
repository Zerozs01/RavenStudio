import React, { useState } from "react";
import BinderCharactersSection from "./BinderCharactersSection";
import BinderManuscriptSection from "./BinderManuscriptSection";
import BinderPlacesSection from "./BinderPlacesSection";
import BinderResearchSection from "./BinderResearchSection";
import BinderTrashSection from "./BinderTrashSection";
import PinRelationshipModal from "./PinRelationshipModal";

const BinderSidebar = ({
  currentDoc,
  getManuscript,
  selectedScene,
  selectedChapter,
  expandedChapters,
  setExpandedChapters,
  selectScene,
  selectChapter,
  addChapter,
  addScene,
  renameChapter,
  renameScene,
  moveChapter,
  moveScene,
  isRenamingBinder,
  setIsRenamingBinder,
  renameValue,
  setRenameValue,
  showBinderContextMenu,
  // Characters
  setEditingProjectChar,
  setShowImportCharModal,
  hasGlobalBackup,
  removeFromProject,
  setDeleteCharConfirm,
  // Places
  setModals,
  setShowImportPlaceModal,
  quickViewPlace,
  setQuickViewPlace,
  hasGlobalPlaceBackup,
  canExportPlace,
  exportPlaceToGlobal,
  removePlaceFromProject,
  setDeleteProjectPlaceConfirm,
  // Research
  deleteResearchFile,
  insertResearchImage,
  // Trash
  restoreFromProjectTrash,
  deleteFromProjectTrash,
  ipcRenderer,
  handleAddResearch,
  onPreviewResearch,
  insertText,
}) => {
  // Pin Relationship Modal state
  const [pinModal, setPinModal] = useState({ isOpen: false, chapterIdx: null, chapterTitle: '' });

  const handleOpenPinModal = (chapterIdx, chapterTitle) => {
    setPinModal({ isOpen: true, chapterIdx, chapterTitle });
  };

  return (
    <div className="w-56 bg-[#0a0a0a] border-r border-[#1a1a1a] flex flex-col h-full flex-shrink-0 transition-all duration-300">
      <div className="flex-1 overflow-y-auto custom-scrollbar py-2">
        <BinderManuscriptSection
          defaultOpen={true}
          getManuscript={getManuscript}
          selectedScene={selectedScene}
          selectedChapter={selectedChapter}
          expandedChapters={expandedChapters}
          setExpandedChapters={setExpandedChapters}
          selectScene={selectScene}
          selectChapter={selectChapter}
          addChapter={addChapter}
          addScene={addScene}
          renameChapter={renameChapter}
          renameScene={renameScene}
          moveChapter={moveChapter}
          moveScene={moveScene}
          isRenamingBinder={isRenamingBinder}
          setIsRenamingBinder={setIsRenamingBinder}
          renameValue={renameValue}
          setRenameValue={setRenameValue}
          showBinderContextMenu={showBinderContextMenu}
          onPinRelationships={handleOpenPinModal}
        />

        <hr className="border-[#1a1a1a] my-2 mx-3" />

        <BinderCharactersSection
          defaultOpen={false}
          characters={currentDoc.characters || []}
          setEditingProjectChar={setEditingProjectChar}
          setShowImportCharModal={setShowImportCharModal}
          hasGlobalBackup={hasGlobalBackup}
          removeFromProject={removeFromProject}
          setDeleteCharConfirm={setDeleteCharConfirm}
          ipcRenderer={ipcRenderer}
          insertText={insertText}
        />

        <hr className="border-[#1a1a1a] my-2 mx-3" />

        <BinderPlacesSection
          defaultOpen={false}
          currentDoc={currentDoc}
          quickViewPlace={quickViewPlace}
          setQuickViewPlace={setQuickViewPlace}
          setModals={setModals}
          setShowImportPlaceModal={setShowImportPlaceModal}
          hasGlobalPlaceBackup={hasGlobalPlaceBackup}
          canExportPlace={canExportPlace}
          exportPlaceToGlobal={exportPlaceToGlobal}
          removePlaceFromProject={removePlaceFromProject}
          setDeleteProjectPlaceConfirm={setDeleteProjectPlaceConfirm}
        />

        <hr className="border-[#1a1a1a] my-2 mx-3" />

        <BinderResearchSection
          defaultOpen={false}
          researchItems={currentDoc.research || []}
          handleAddResearch={handleAddResearch}
          insertResearchImage={insertResearchImage}
          deleteResearchFile={deleteResearchFile}
          onPreviewResearch={onPreviewResearch}
        />

        <hr className="border-[#1a1a1a] my-2 mx-3" />

        <BinderTrashSection
          defaultOpen={false}
          trashItems={currentDoc.trash || []}
          restoreFromProjectTrash={restoreFromProjectTrash}
          deleteFromProjectTrash={deleteFromProjectTrash}
        />
      </div>

      {/* Pin Relationship Modal */}
      <PinRelationshipModal
        isOpen={pinModal.isOpen}
        onClose={() => setPinModal({ isOpen: false, chapterIdx: null, chapterTitle: '' })}
        chapterIdx={pinModal.chapterIdx}
        chapterTitle={pinModal.chapterTitle}
        characters={currentDoc?.characters || []}
        projectId={currentDoc?.id}
      />
    </div>
  );
};

export default BinderSidebar;
