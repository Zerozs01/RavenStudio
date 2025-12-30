import React from 'react';
import { Download, FileText, Book, X } from 'lucide-react';

const ExportOptionsModal = ({ onClose, onExport }) => {
  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[200] flex items-center justify-center p-6 animate-in fade-in duration-200">
      <div className="bg-[#0f0f0f] border border-white/10 rounded-[3rem] p-10 max-w-2xl w-full relative shadow-2xl">
        <button 
          onClick={onClose}
          className="absolute top-8 right-8 text-gray-500 hover:text-white transition-colors"
        >
          <X size={24} />
        </button>

        <h2 className="text-3xl font-black text-white mb-2 uppercase tracking-tight flex items-center gap-3">
          <Download className="text-indigo-500" /> Export Options
        </h2>
        <p className="text-gray-500 mb-10 text-sm">Select the scope of your export dossier.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Mode 1: Focus Beam */}
          <button 
            onClick={() => onExport('focus')}
            className="group flex flex-col items-start p-8 rounded-[2.5rem] bg-black border border-white/5 hover:border-indigo-500/50 hover:bg-white/5 transition-all text-left relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
              <FileText size={100} />
            </div>
            <div className="p-4 bg-indigo-500/20 text-indigo-400 rounded-2xl mb-6 group-hover:bg-indigo-500 group-hover:text-white transition-colors">
              <FileText size={32} />
            </div>
            <h3 className="text-xl font-black text-white mb-2 group-hover:text-indigo-400 transition-colors">
              FOCUS BEAM
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed group-hover:text-gray-300">
              Export only the <strong>current active scene</strong> context. Best for quick editing, spell-checking, or continuing a specific scene.
            </p>
          </button>

          {/* Mode 2: Grand Narrative */}
          <button 
            onClick={() => onExport('book')}
            className="group flex flex-col items-start p-8 rounded-[2.5rem] bg-black border border-white/5 hover:border-emerald-500/50 hover:bg-white/5 transition-all text-left relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
              <Book size={100} />
            </div>
            <div className="p-4 bg-emerald-500/20 text-emerald-400 rounded-2xl mb-6 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
              <Book size={32} />
            </div>
            <h3 className="text-xl font-black text-white mb-2 group-hover:text-emerald-400 transition-colors">
              GRAND NARRATIVE
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed group-hover:text-gray-300">
              Export the <strong>entire project</strong> including all chapters and scenes organized by folders. Best for full analysis or backup.
            </p>
          </button>
        </div>

        <div className="mt-8 pt-8 border-t border-white/5 flex justify-center text-[10px] text-gray-600 uppercase tracking-widest font-mono">
          Raven Studio Dossier Protocol v1.0
        </div>
      </div>
    </div>
  );
};

export default ExportOptionsModal;
