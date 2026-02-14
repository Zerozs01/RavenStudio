import React from "react";
import { Book } from "lucide-react";

const WriterEmptyState = () => {
  return (
    <div className="flex w-full h-[calc(100vh-2rem)] items-center justify-center bg-[#111]">
      <div className="text-center animate-in fade-in zoom-in duration-300">
        <div className="relative mx-auto mb-6 w-20 h-20 flex items-center justify-center rounded-full bg-gradient-to-tr from-indigo-900/20 to-purple-900/20 border border-white/5">
          <Book size={40} className="text-gray-700" />
          <div className="absolute inset-0 border border-white/5 rounded-full animate-ping opacity-20" />
        </div>
        <h2 className="text-2xl font-black text-gray-700 uppercase tracking-widest mb-3">
          Select a Project
        </h2>
        <p className="text-gray-500 mb-8 max-w-sm mx-auto text-xs leading-relaxed">
          Choose a document from the Home tab to start writing.
          <br />
          Each document is a separate project with its own manuscript, characters, places, and notes.
        </p>
      </div>
    </div>
  );
};

export default WriterEmptyState;
