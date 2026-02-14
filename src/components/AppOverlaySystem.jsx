import React from "react";
import {
  EyeOff,
  MapPin,
  Share2,
  Trash2,
  User,
} from "lucide-react";
import CharacterProfileModal from "./CharacterProfileModal";
import SceneAlchemyModal from "./SceneAlchemyModal";
import AppContextMenu from "./AppContextMenu";
import AppModalSystem from "./AppModalSystem";
import ResearchBrowserModal from "./ResearchBrowserModal";
import VocabularyManager from "./VocabularyManager";
import BinderContextMenu from "./writing/BinderContextMenu";
import {
  GlobalSearchModal,
  ImportCharacterModal,
  ImportPlaceModal,
  DeleteEntityConfirmModal,
  DeleteGlobalItemModal,
} from "./ui";

const AppOverlaySystem = ({
  binderContextMenu,
  hideBinderContextMenu,
  addChapter,
  addScene,
  getManuscript,
  setRenameValue,
  setIsRenamingBinder,
  deleteChapter,
  selectScene,
  deleteScene,
  deleteConfirm,
  setDeleteConfirm,
  confirmDelete,
  modals,
  closeModals,
  saveToVault,
  setDbTags,
  dbTags,
  currentDoc,
  updateDocumentById,
  setQuickViewPlace,
  openDocument,
  currentPath,
  applyFormat,
  handleExport,
  executeExport,
  contextMenu,
  hideContextMenu,
  setModals,
  updateContextMenuTarget,
  setCurrentPath,
  vocabManagerOpen,
  setVocabManagerOpen,
  insertText,
  isRawMode,
  editingProjectChar,
  setEditingProjectChar,
  exportToGlobalCharacter,
  addProjectCharacter,
  editProjectCharacter,
  showImportCharModal,
  activeGlobalCharacters,
  importGlobalCharacter,
  setShowImportCharModal,
  showImportPlaceModal,
  activeGlobalPlaces,
  importGlobalPlace,
  setShowImportPlaceModal,
  deleteCharConfirm,
  setDeleteCharConfirm,
  deleteProjectCharacter,
  deleteGlobalCharConfirm,
  setDeleteGlobalCharConfirm,
  deleteGlobalCharacterAction,
  deleteGlobalPlaceConfirm,
  setDeleteGlobalPlaceConfirm,
  deleteGlobalPlaceAction,
  deleteProjectPlaceConfirm,
  setDeleteProjectPlaceConfirm,
  removePlaceFromProject,
  deleteModalTarget,
  deleteModalUsageCount,
  deleteInputName,
  setDeleteInputName,
  handleConfirmDeleteGlobal,
  researchBrowserModal,
  setResearchBrowserModal,
  alchemyModal,
  setAlchemyModal,
  isSearchOpen,
  setIsSearchOpen,
  setActiveTab,
  ipcRenderer,
}) => {
  return (
    <>
      <BinderContextMenu
        binderContextMenu={binderContextMenu}
        hideBinderContextMenu={hideBinderContextMenu}
        addChapter={addChapter}
        addScene={addScene}
        getManuscript={getManuscript}
        setRenameValue={setRenameValue}
        setIsRenamingBinder={setIsRenamingBinder}
        deleteChapter={deleteChapter}
        selectScene={selectScene}
        deleteScene={deleteScene}
      />

      {deleteConfirm.show && (
        <>
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[250]"
            onClick={() =>
              setDeleteConfirm({ show: false, type: null, chapterIdx: null, sceneIdx: null })
            }
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[251] bg-[#0d0d0d] border border-[#2a2a2a] rounded-2xl shadow-2xl shadow-black/80 p-8 min-w-[400px] animate-in zoom-in fade-in duration-200">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-red-900/30 rounded-xl">
                <Trash2 size={24} className="text-red-500" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white">Move to Trash?</h3>
                <p className="text-sm text-gray-500">
                  {deleteConfirm.type === "chapter"
                    ? `Chapter "${getManuscript()[deleteConfirm.chapterIdx]?.title}" and all its scenes`
                    : `Scene "${getManuscript()[deleteConfirm.chapterIdx]?.scenes?.[deleteConfirm.sceneIdx]?.title}"`}
                </p>
              </div>
            </div>

            <p className="text-xs text-gray-600 mb-6 bg-yellow-900/10 border border-yellow-800/30 rounded-lg p-3">
              💡 This item will be moved to Project Trash. You can restore it later.
            </p>

            <div className="flex gap-3 justify-end">
              <button
                onClick={() =>
                  setDeleteConfirm({ show: false, type: null, chapterIdx: null, sceneIdx: null })
                }
                className="px-5 py-2.5 text-sm font-bold text-gray-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-5 py-2.5 text-sm font-bold bg-red-600 hover:bg-red-500 text-white rounded-lg transition-colors flex items-center gap-2"
              >
                <Trash2 size={14} /> Move to Trash
              </button>
            </div>
          </div>
        </>
      )}

      <AppModalSystem
        modals={modals}
        closeModals={closeModals}
        saveToVault={saveToVault}
        setDbTags={setDbTags}
        dbTags={dbTags}
        currentDoc={currentDoc}
        updateDocumentById={updateDocumentById}
        setQuickViewPlace={setQuickViewPlace}
        openDocument={openDocument}
        currentPath={currentPath}
        applyFormat={applyFormat}
        handleExport={handleExport}
        executeExport={executeExport}
      />

      <AppContextMenu
        contextMenu={contextMenu}
        hideContextMenu={hideContextMenu}
        setModals={setModals}
        updateDocumentById={updateDocumentById}
        dbTags={dbTags}
        saveToVault={saveToVault}
        updateContextMenuTarget={updateContextMenuTarget}
        currentPath={currentPath}
        setCurrentPath={setCurrentPath}
      />

      <VocabularyManager
        isOpen={vocabManagerOpen}
        onClose={() => setVocabManagerOpen(false)}
        onInsertWord={(word) => {
          insertText(word);
          setVocabManagerOpen(false);
        }}
        initialTone={isRawMode ? "iron" : "gold"}
      />

      {editingProjectChar && (
        <>
          <div
            className="fixed inset-0 bg-black/95 backdrop-blur-md z-[300]"
            onClick={() => {
              setEditingProjectChar(null);
              setTimeout(() => window.focus(), 100);
            }}
          />
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[301] bg-[#0d0d0d] border border-white/10 max-w-2xl w-full rounded-3xl p-8 shadow-2xl max-h-[85vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-black text-white uppercase tracking-wider">
                {editingProjectChar.isNew
                  ? "➕ สร้างตัวละครใหม่"
                  : `✏️ แก้ไข: ${editingProjectChar.name}`}
              </h2>
              <div className="flex items-center gap-2">
                {!editingProjectChar.isNew && (
                  <button
                    onClick={async () => {
                      const exported = await exportToGlobalCharacter(editingProjectChar);
                      if (exported) {
                        console.log("Export success:", exported.name);
                        setEditingProjectChar(null);
                      }
                    }}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold rounded-lg flex items-center gap-1"
                    title="Export ไปยัง Global Database"
                  >
                    <Share2 size={12} />
                    Export
                  </button>
                )}
                <button
                  onClick={() => {
                    setEditingProjectChar(null);
                    setTimeout(() => window.focus(), 100);
                  }}
                  className="text-gray-600 hover:text-white"
                >
                  <EyeOff size={20} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              <CharacterProfileModal
                initialData={editingProjectChar.isNew ? {} : editingProjectChar}
                onClose={() => {
                  setEditingProjectChar(null);
                  setTimeout(() => window.focus(), 100);
                }}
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

      <DeleteGlobalItemModal
        isOpen={modals.active === "deleteItem" && !!deleteModalTarget}
        target={deleteModalTarget}
        usageCount={deleteModalUsageCount}
        inputValue={deleteInputName}
        onInputChange={setDeleteInputName}
        onCancel={() => {
          setModals({ active: null, data: null });
          setDeleteInputName("");
        }}
        onConfirm={handleConfirmDeleteGlobal}
      />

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

export default AppOverlaySystem;
