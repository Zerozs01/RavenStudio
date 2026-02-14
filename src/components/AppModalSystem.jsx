import React from "react";
import { EyeOff } from "lucide-react";
import AtlasModalGroup from "./app-modal-system/AtlasModalGroup";
import DocumentModalGroup from "./app-modal-system/DocumentModalGroup";
import EntityModalGroup from "./app-modal-system/EntityModalGroup";
import ExportModalGroup from "./app-modal-system/ExportModalGroup";
import TagModalGroup from "./app-modal-system/TagModalGroup";

const AppModalSystem = ({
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
}) => {
  if (!modals.active) return null;

  return (
    <div className="fixed inset-0 bg-black/98 backdrop-blur-md z-[100] flex items-center justify-center p-6 animate-in fade-in duration-500">
      <div className="bg-[#0d0d0d] border border-white/10 max-w-2xl w-full rounded-[4rem] p-12 shadow-2xl relative overflow-hidden shadow-[0_0_100px_rgba(0,0,0,1)]">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-indigo-600/10 blur-[120px] pointer-events-none"></div>
        <button
          onClick={closeModals}
          className="absolute top-12 right-12 text-gray-600 hover:text-white transition-colors z-20"
        >
          <EyeOff size={32} />
        </button>
        <h2 className="text-5xl font-black italic mb-12 border-b border-white/5 pb-8 text-white tracking-tighter uppercase flex items-center gap-5">
          {String(modals.active).replace(/([A-Z])/g, " $1").trim()}
        </h2>

        <div className="max-h-[60vh] overflow-y-auto custom-scrollbar pr-6">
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
