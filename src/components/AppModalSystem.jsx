import React from "react";
import { EyeOff, X, Sparkles } from "lucide-react";
import AtlasModalGroup from "./app-modal-system/AtlasModalGroup";
import DocumentModalGroup from "./app-modal-system/DocumentModalGroup";
import EntityModalGroup from "./app-modal-system/EntityModalGroup";
import ExportModalGroup from "./app-modal-system/ExportModalGroup";
import TagModalGroup from "./app-modal-system/TagModalGroup";
import WriterAtlasManagerPanel from "./app-modal-system/WriterAtlasManagerPanel";
import WriterKnowledgeArchivePanel from "./app-modal-system/WriterKnowledgeArchivePanel";
import { useUIStore, useVaultStore, useDocumentStore, usePlaceStore } from "../stores";

const AppModalSystem = ({
  openDocument,
  updateDocumentById,
  applyFormat,
  handleExport,
  executeExport,
  exportToGoogleDoc,
  insertText,
}) => {
  const { modals, closeModals, setModals } = useUIStore();
  const {
    dbLibrary,
    dbAtlas,
    dbTags,
    loadVault,
    saveToVault,
    deleteFromVault,
    saveToVault: saveVaultItem,
    setDbTags,
  } = useVaultStore();

  const currentDoc = useDocumentStore((state) => state.currentDoc);
  const currentPath = useDocumentStore((state) => state.currentPath);
  const setQuickViewPlace = usePlaceStore((state) => state.setQuickViewPlace);

  const deleteVaultItem = React.useCallback(async (category, id) => {
    await deleteFromVault(category, id);
  }, [deleteFromVault]);

  if (!modals.active) return null;

  const modalTitleMap = {
    customTemplate: "Custom Template Setup",
    changeCover: "Change Cover",
    atlasManager: "Atlas Studio",
    knowledgeArchive: "Knowledge Archive",
    addWorldTemplate: "New World Template",
    editWorldTemplate: "Edit World Template",
    addPose: "New Pose",
    editPose: "Edit Pose",
  };
  const title = modalTitleMap[modals.active] || String(modals.active).replace(/([A-Z])/g, " $1").trim();
  const isPlaceModal =
    modals.active === "addPlace" ||
    modals.active === "editPlace" ||
    modals.active === "placeProfile";
  const isWideManagerModal =
    modals.active === "atlasManager" || modals.active === "knowledgeArchive";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(5,6,10,0.92)] backdrop-blur-md p-3 md:p-6 animate-in fade-in duration-300">
      <div className={`relative w-full overflow-hidden shadow-[0_25px_90px_rgba(0,0,0,0.9)] flex flex-col ${
        isWideManagerModal
          ? "max-w-6xl h-[88vh] rounded-3xl p-6 bg-gradient-to-b from-[#141824] via-[#0f121d] to-[#0a0c13] border border-[#212638]"
          : isPlaceModal
          ? "max-w-5xl h-[88vh] rounded-3xl p-6 bg-gradient-to-b from-[#141824] via-[#0f121d] to-[#0a0c13] border border-[#212638]"
          : "max-w-2xl rounded-3xl p-6 md:p-8 bg-gradient-to-b from-[#141824] via-[#0f121d] to-[#0a0c13] border border-[#212638]"
      }`}>
        <div className={`pointer-events-none absolute -right-32 -top-32 h-72 w-72 blur-[120px] ${
          isWideManagerModal ? "bg-purple-600/10" : isPlaceModal ? "bg-cyan-500/10" : "bg-indigo-600/10"
        }`}></div>
        
        <button
          onClick={closeModals}
          className="absolute top-5 right-5 z-20 flex h-8 w-8 items-center justify-center rounded-xl border border-[#262c3e] bg-[#0d1017] text-gray-400 hover:text-white hover:border-indigo-500/50 hover:bg-indigo-500/10 transition-all shadow-md"
          title="ปิด"
        >
          <X size={16} />
        </button>

        {isWideManagerModal ? (
          <div className="mb-5 flex items-center gap-3 border-b border-[#1f2434] pb-4">
            <div className="h-2.5 w-2.5 rounded-full bg-purple-400 shadow-[0_0_12px_rgba(167,139,250,0.55)]" />
            <div>
              <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-purple-300">
                Writer Tools
              </p>
              <h2 className="text-lg font-black uppercase tracking-wider text-white">
                {title}
              </h2>
            </div>
          </div>
        ) : (
          <div className="mb-6 flex items-center gap-3 border-b border-[#1f2434] pb-4 pr-10">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.2)]">
              <Sparkles size={16} />
            </div>
            <div>
              <h2 className="text-lg font-black italic uppercase tracking-wider bg-gradient-to-r from-white via-indigo-100 to-indigo-300 bg-clip-text text-transparent">
                {title}
              </h2>
              <p className="text-[10px] text-gray-400 font-medium">
                จัดการรายละเอียดและคุณสมบัติข้อมูล
              </p>
            </div>
          </div>
        )}

        <div className={`overflow-y-auto custom-scrollbar ${isWideManagerModal ? "max-h-[72vh] pr-2" : "max-h-[72vh] pr-2"}`}>
          {modals.active === "knowledgeArchive" && (
            <WriterKnowledgeArchivePanel
              modals={modals}
              closeModals={closeModals}
              dbLibrary={dbLibrary}
              loadVault={loadVault}
              saveVaultItem={saveVaultItem}
              deleteVaultItem={deleteVaultItem}
            />
          )}

          {modals.active === "atlasManager" && (
            <WriterAtlasManagerPanel
              modals={modals}
              closeModals={closeModals}
              dbAtlas={dbAtlas}
              loadVault={loadVault}
              deleteVaultItem={deleteVaultItem}
              setModals={setModals}
              insertText={insertText}
            />
          )}

          {(modals.active === "editChar" ||
            modals.active === "addChar" ||
            modals.active === "editPlace" ||
            modals.active === "addPlace" ||
            modals.active === "characterProfile" ||
            modals.active === "placeProfile") && (
            <EntityModalGroup
              modals={modals}
              closeModals={closeModals}
              saveToVault={saveToVault}
              currentDoc={currentDoc}
              updateDocumentById={updateDocumentById}
              setQuickViewPlace={setQuickViewPlace}
            />
          )}

          {(modals.active === "addIdea" ||
            modals.active === "editIdea" ||
            modals.active === "renameTag" ||
            modals.active === "newTag" ||
            modals.active === "addTag" ||
            modals.active === "editTag" ||
            modals.active === "tagManager") && (
            <TagModalGroup
              modals={modals}
              closeModals={closeModals}
              saveToVault={saveToVault}
              setDbTags={setDbTags}
              dbTags={dbTags}
            />
          )}

          {(modals.active === "customTemplate" ||
            modals.active === "addWorldTemplate" ||
            modals.active === "editWorldTemplate" ||
            modals.active === "newFolder" ||
            modals.active === "newDocument" ||
            modals.active === "homeBanner" ||
            modals.active === "changeCover" ||
            modals.active === "addLibrary" ||
            modals.active === "renameItem" ||
            modals.active === "colorPicker" ||
            modals.active === "docSettings" ||
            modals.active === "createDocument" ||
            modals.active === "editDocument") && (
            <DocumentModalGroup
              modals={modals}
              closeModals={closeModals}
              saveToVault={saveToVault}
              openDocument={openDocument}
              currentPath={currentPath}
              updateDocumentById={updateDocumentById}
              applyFormat={applyFormat}
            />
          )}

          {(modals.active === "addPose" ||
            modals.active === "editPose" ||
            modals.active === "atlasItem" ||
            modals.active === "atlasLocation" ||
            modals.active?.startsWith("atlas")) && (
            <AtlasModalGroup
              modals={modals}
              closeModals={closeModals}
              saveToVault={saveToVault}
            />
          )}

          {(modals.active === "export" ||
            modals.active === "exportOptions" ||
            modals.active === "exportManuscript" ||
            modals.active === "compileManuscript") && (
            <ExportModalGroup
              modals={modals}
              closeModals={closeModals}
              executeExport={executeExport}
              exportToGoogleDoc={exportToGoogleDoc}
              handleExport={handleExport}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default AppModalSystem;
