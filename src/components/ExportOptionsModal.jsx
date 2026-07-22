import React from 'react';
import { Download, FileText, Book, ExternalLink, X } from 'lucide-react';

const ExportOptionsModal = ({ onClose, onExport, onGoogleDocExport }) => {
  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[200] flex items-center justify-center p-6 animate-in fade-in duration-200">
      <div className="bg-[#0f0f0f] border border-white/10 rounded-[3rem] p-10 max-w-3xl w-full relative shadow-2xl">
        <button 
          onClick={onClose}
          className="absolute top-8 right-8 text-gray-500 hover:text-white transition-colors"
        >
          <X size={24} />
        </button>

        <h2 className="text-3xl font-black text-white mb-2 uppercase tracking-tight flex items-center gap-3">
          <Download className="text-indigo-500" /> Export Options
        </h2>
        <p className="text-gray-500 mb-10 text-sm">Select the scope and destination for your export dossier.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Scope 1: Focus Beam (Current Scene) */}
          <div 
            className="group flex flex-col justify-between p-8 rounded-[2.5rem] bg-black border border-white/5 hover:border-indigo-500/50 transition-all text-left relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity pointer-events-none">
              <FileText size={100} />
            </div>
            <div>
              <div className="p-4 bg-indigo-500/20 text-indigo-400 rounded-2xl mb-6 inline-block">
                <FileText size={32} />
              </div>
              <h3 className="text-xl font-black text-white mb-2 group-hover:text-indigo-400 transition-colors">
                FOCUS BEAM
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed mb-6">
                Export only the <strong>current active scene</strong> context. Best for quick editing or sharing a specific scene.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 w-full pt-4 border-t border-white/10 z-10">
              <button
                onClick={() => onExport('focus')}
                className="w-full py-3 px-4 rounded-xl bg-white/5 hover:bg-indigo-600 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md active:scale-95"
              >
                <Download size={14} /> Download Markdown (.md)
              </button>
              <button
                onClick={() => (onGoogleDocExport ? onGoogleDocExport('focus') : onExport('focus'))}
                className="w-full py-3 px-4 rounded-xl bg-blue-500/10 hover:bg-blue-600 text-blue-400 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition-all border border-blue-500/20 shadow-md active:scale-95"
              >
                <ExternalLink size={14} /> Send to Google Doc
              </button>
            </div>
          </div>

          {/* Scope 2: Grand Narrative (Full Project) */}
          <div 
            className="group flex flex-col justify-between p-8 rounded-[2.5rem] bg-black border border-white/5 hover:border-emerald-500/50 transition-all text-left relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity pointer-events-none">
              <Book size={100} />
            </div>
            <div>
              <div className="p-4 bg-emerald-500/20 text-emerald-400 rounded-2xl mb-6 inline-block">
                <Book size={32} />
              </div>
              <h3 className="text-xl font-black text-white mb-2 group-hover:text-emerald-400 transition-colors">
                GRAND NARRATIVE
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed mb-6">
                Export the <strong>entire project</strong> including all chapters and scenes organized by folders.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 w-full pt-4 border-t border-white/10 z-10">
              <button
                onClick={() => onExport('book')}
                className="w-full py-3 px-4 rounded-xl bg-white/5 hover:bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md active:scale-95"
              >
                <Download size={14} /> Download Markdown (.md)
              </button>
              <button
                onClick={() => (onGoogleDocExport ? onGoogleDocExport('book') : onExport('book'))}
                className="w-full py-3 px-4 rounded-xl bg-blue-500/10 hover:bg-blue-600 text-blue-400 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition-all border border-blue-500/20 shadow-md active:scale-95"
              >
                <ExternalLink size={14} /> Send to Google Doc
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-white/5 flex justify-center text-[10px] text-gray-600 uppercase tracking-widest font-mono">
          Raven Studio Dossier Protocol v1.1
        </div>
      </div>
    </div>
  );
};

export default ExportOptionsModal;
