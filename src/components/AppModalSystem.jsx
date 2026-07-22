import React from "react";
import { EyeOff, X } from "lucide-react";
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
    atlasManager: "Atlas Studio",
    knowledgeArchive: "Knowledge Archive",
    addWorldTemplate: "New World Template",
    editWorldTemplate: "Edit World Template",
    addPose: "New Pose",
    editPose: "Edit Pose",
  };
  const title = modalTitleMap[modals.active] || String(modals.active).replace(/([A-Z])/g, " $1").trim();
  const isWideManagerModal =
    modals.active === "atlasManager" || modals.active === "knowledgeArchive";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(5,6,10,0.94)] backdrop-blur-md p-6 animate-in fade-in duration-500">
      <div className={`relative w-full overflow-hidden shadow-[0_40px_140px_rgba(0,0,0,0.88)] ${
        isWideManagerModal
          ? "max-w-6xl rounded-[2.2rem] p-6 bg-[linear-gradient(180deg,rgba(15,16,22,0.985),rgba(8,9,13,0.985))] border border-[#252933]"
          : "max-w-2xl rounded-[4rem] p-12 bg-[#0d0d0d] border border-white/10"
      }`}>
        <div className={`pointer-events-none absolute -right-32 -top-32 h-72 w-72 blur-[120px] ${
          isWideManagerModal ? "bg-violet-600/10" : "bg-indigo-600/10"
        }`}></div>
        {isWideManagerModal && (
          <>
            <div className="pointer-events-none absolute -left-20 top-1/3 h-56 w-56 rounded-full bg-cyan-500/6 blur-[120px]" />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(78,86,102,0.18),transparent)]" />
          </>
        )}
        <button
          onClick={closeModals}
          className={`absolute z-20 rounded-full text-gray-500 transition-colors hover:text-white ${
            isWideManagerModal
              ? "top-5 right-5 border border-[#343946] bg-[linear-gradient(180deg,rgba(19,21,29,0.96),rgba(10,11,15,0.98))] p-2.5 hover:border-[#454c5b] hover:bg-violet-500/10"
              : "top-12 right-12 border border-white/10 bg-black/30"
          } ${
            isWideManagerModal
              ? ""
              : "top-12 right-12 border border-white/10 bg-black/30"
          }`}
        >
          {isWideManagerModal ? <X size={18} /> : <EyeOff size={32} />}
        </button>
        {isWideManagerModal ? (
          <div className="mb-5 flex items-center gap-3 border-b border-[#232733] pb-4">
            <div className="h-2 w-2 rounded-full bg-violet-400 shadow-[0_0_12px_rgba(167,139,250,0.55)]" />
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.28em] text-violet-200/90">
                Writer Tools
              </p>
              <h2 className="text-lg font-black uppercase tracking-[0.14em] text-white">
                {title}
              </h2>
            </div>
          </div>
        ) : (
          <h2 className="text-5xl font-black italic mb-12 border-b border-white/5 pb-8 text-white tracking-tighter uppercase flex items-center gap-5">
            {title}
          </h2>
        )}

        <div className={`overflow-y-auto custom-scrollbar ${isWideManagerModal ? "max-h-[72vh] pr-2" : "max-h-[60vh] pr-6"}`}>
          <WriterKnowledgeArchivePanel
            modals={modals}
            closeModals={closeModals}
            dbLibrary={dbLibrary}
            loadVault={loadVault}
            saveVaultItem={saveVaultItem}
            deleteVaultItem={deleteVaultItem}
          />

          <WriterAtlasManagerPanel
            modals={modals}
            closeModals={closeModals}
            dbAtlas={dbAtlas}
            loadVault={loadVault}
            deleteVaultItem={deleteVaultItem}
            setModals={setModals}
            insertText={insertText}
          />

          <EntityModalGroup
            modals={modals}
            closeModals={closeModals}
            saveToVault={saveToVault}
            currentDoc={currentDoc}
            updateDocumentById={updateDocumentById}
            setQuickViewPlace={setQuickViewPlace}
          />

          <TagModalGroup
            modals={modals}
            closeModals={closeModals}
            saveToVault={saveToVault}
            setDbTags={setDbTags}
            dbTags={dbTags}
          />

          <DocumentModalGroup
            modals={modals}
            closeModals={closeModals}
            saveToVault={saveToVault}
            openDocument={openDocument}
            currentPath={currentPath}
            updateDocumentById={updateDocumentById}
            applyFormat={applyFormat}
          />

          <AtlasModalGroup
            modals={modals}
            closeModals={closeModals}
            saveToVault={saveToVault}
          />

          <ExportModalGroup
            modals={modals}
            closeModals={closeModals}
            executeExport={executeExport}
            exportToGoogleDoc={exportToGoogleDoc}
            handleExport={handleExport}
          />
        </div>
      </div>
    </div>
  );
};

export default AppModalSystem;
