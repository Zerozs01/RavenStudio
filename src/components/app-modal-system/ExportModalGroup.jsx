import React from "react";
import { Book, FileText } from "lucide-react";
import ExportOptionsModal from "../ExportOptionsModal";

const ExportModalGroup = ({
  modals,
  closeModals,
  executeExport,
  exportToGoogleDoc,
  handleExport,
}) => {
  if (modals.active === "exportOptions") {
    return (
      <ExportOptionsModal
        onClose={closeModals}
        onExport={executeExport}
        onGoogleDocExport={exportToGoogleDoc}
      />
    );
  }

  if (modals.active === "export") {
    return (
      <div className="space-y-12 animate-in zoom-in-95 py-10">
        <div className="grid grid-cols-2 gap-10">
          <button
            onClick={handleExport}
            className="p-12 bg-black border border-white/5 rounded-[4rem] flex flex-col items-center gap-8 hover:border-indigo-500 transition-all group shadow-2xl"
          >
            <div className="p-8 bg-indigo-900/20 rounded-full text-indigo-500 group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-xl">
              <FileText size={56} />
            </div>
            <div className="text-center">
              <span className="text-2xl font-black text-white block italic mb-2 uppercase tracking-tighter">
                Markdown (.md)
              </span>
              <span className="text-[11px] text-gray-600 font-bold uppercase tracking-widest">
                Universal AI Context
              </span>
            </div>
          </button>
          <button className="p-12 bg-black border border-white/5 rounded-[4rem] flex flex-col items-center gap-8 opacity-20 cursor-not-allowed">
            <div className="p-8 bg-purple-900/20 rounded-full text-purple-500">
              <Book size={56} />
            </div>
            <div className="text-center">
              <span className="text-2xl font-black text-white block italic mb-2 uppercase tracking-tighter">
                Archive (.pdf)
              </span>
              <span className="text-[11px] text-gray-600 font-bold uppercase tracking-widest">
                Portable Book
              </span>
            </div>
          </button>
        </div>
        <div className="p-10 bg-indigo-950/10 border border-indigo-900/30 rounded-[3rem] shadow-inner text-center">
          <p className="text-sm text-gray-500 italic leading-relaxed">
            AI Transfer Protocol Active: Bundle All Character Sheets + Atlas Data
          </p>
        </div>
      </div>
    );
  }

  return null;
};

export default ExportModalGroup;
