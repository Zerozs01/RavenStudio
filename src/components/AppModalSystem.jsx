import React from "react";
import { EyeOff, X } from "lucide-react";
import AtlasModalGroup from "./app-modal-system/AtlasModalGroup";
import DocumentModalGroup from "./app-modal-system/DocumentModalGroup";
import EntityModalGroup from "./app-modal-system/EntityModalGroup";
import ExportModalGroup from "./app-modal-system/ExportModalGroup";
import TagModalGroup from "./app-modal-system/TagModalGroup";
import WriterAtlasManagerPanel from "./app-modal-system/WriterAtlasManagerPanel";
import WriterKnowledgeArchivePanel from "./app-modal-system/WriterKnowledgeArchivePanel";

const AppModalSystem = ({
  modals,
  closeModals,
  saveToVault,
  setDbTags,
  dbTags,
  currentDoc,
  updateDocumentById,
  dbLibrary,
  dbAtlas,
  loadVault,
  deleteVaultItem,
  saveVaultItem,
  setQuickViewPlace,
  openDocument,
  currentPath,
  applyFormat,
  handleExport,
  executeExport,
  setModals,
  insertText,
}) => {
  if (!modals.active) return null;

  const modalTitleMap = {
    atlasManager: "Pose + Aftermath Settings",
    knowledgeArchive: "Knowledge Archive",
  };
  const title = modalTitleMap[modals.active] || String(modals.active).replace(/([A-Z])/g, " $1").trim();
  const isWideManagerModal =
    modals.active === "atlasManager" || modals.active === "knowledgeArchive";

  return (
    <div className="fixed inset-0 bg-black/98 backdrop-blur-md z-[100] flex items-center justify-center p-6 animate-in fade-in duration-500">
      <div className={`bg-[#0d0d0d] border border-white/10 w-full shadow-2xl relative overflow-hidden shadow-[0_0_100px_rgba(0,0,0,1)] ${
        isWideManagerModal
          ? "max-w-6xl rounded-[2rem] p-6"
          : "max-w-2xl rounded-[4rem] p-12"
      }`}>
        <div className={`absolute -top-40 -right-40 w-80 h-80 blur-[120px] pointer-events-none ${
          isWideManagerModal ? "bg-violet-600/12" : "bg-indigo-600/10"
        }`}></div>
        <button
          onClick={closeModals}
          className={`absolute z-20 rounded-full border border-white/10 bg-black/30 text-gray-500 hover:text-white transition-colors ${
            isWideManagerModal ? "top-5 right-5 p-2" : "top-12 right-12"
          }`}
        >
          {isWideManagerModal ? <X size={18} /> : <EyeOff size={32} />}
        </button>
        {isWideManagerModal ? (
          <div className="mb-5 flex items-center gap-3 border-b border-white/5 pb-4">
            <div className="h-2 w-2 rounded-full bg-violet-400 shadow-[0_0_12px_rgba(167,139,250,0.7)]" />
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.28em] text-violet-300">
                Writer Tools
              </p>
              <h2 className="text-lg font-black text-white uppercase tracking-[0.14em]">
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
            handleExport={handleExport}
          />
        </div>
      </div>
    </div>
  );
};

export default AppModalSystem;
