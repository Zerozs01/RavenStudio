import React from 'react';
import { Download, FileText, Book, ExternalLink, FolderArchive, X } from 'lucide-react';

const ExportOptionsModal = ({ onClose, onExport, onGoogleDocExport }) => {
  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[200] flex items-center justify-center p-6 animate-in fade-in duration-200">
      <div className="bg-[#0f0f0f] border border-white/10 rounded-[3rem] p-8 max-w-4xl w-full relative shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <button 
          onClick={onClose}
          className="absolute top-8 right-8 text-gray-500 hover:text-white transition-colors z-20"
        >
          <X size={24} />
        </button>

        <h2 className="text-3xl font-black text-white mb-2 uppercase tracking-tight flex items-center gap-3">
          <Download className="text-indigo-500" /> Export Options
        </h2>
        <p className="text-gray-500 mb-8 text-sm">เลือกรูปแบบการส่งออกไฟล์ต้นฉบับ (.md, .txt รายหน้า/รายฉาก หรือส่งไปยัง Google Doc)</p>

        <div className="overflow-y-auto pr-2 custom-scrollbar grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Scope 1: Focus Beam (Current Scene) */}
          <div 
            className="group flex flex-col justify-between p-6 rounded-[2.5rem] bg-black border border-white/5 hover:border-indigo-500/50 transition-all text-left relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity pointer-events-none">
              <FileText size={80} />
            </div>
            <div>
              <div className="p-3.5 bg-indigo-500/20 text-indigo-400 rounded-2xl mb-4 inline-block">
                <FileText size={28} />
              </div>
              <h3 className="text-lg font-black text-white mb-2 group-hover:text-indigo-400 transition-colors uppercase tracking-wide">
                Focus Beam
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed mb-6">
                ส่งออกเฉพาะ <strong>ฉาก/หน้าที่เปิดอยู่ปัจจุบัน</strong> เหมาะสำหรับการแก้ไขด่วนหรือแชร์เฉพาะบทสั้นๆ
              </p>
            </div>

            <div className="flex flex-col gap-2 w-full pt-4 border-t border-white/10 z-10">
              <button
                onClick={() => onExport({ mode: 'focus', format: 'md' })}
                className="w-full py-2.5 px-3 rounded-xl bg-white/5 hover:bg-indigo-600 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md active:scale-95"
              >
                <Download size={14} /> Markdown (.md)
              </button>
              <button
                onClick={() => onExport({ mode: 'focus', format: 'txt' })}
                className="w-full py-2.5 px-3 rounded-xl bg-amber-500/10 hover:bg-amber-600 text-amber-300 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition-all border border-amber-500/20 shadow-md active:scale-95"
              >
                <Download size={14} /> Plain Text (.txt)
              </button>
              <button
                onClick={() => (onGoogleDocExport ? onGoogleDocExport('focus') : onExport('focus'))}
                className="w-full py-2.5 px-3 rounded-xl bg-blue-500/10 hover:bg-blue-600 text-blue-400 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition-all border border-blue-500/20 shadow-md active:scale-95"
              >
                <ExternalLink size={14} /> Send to Google Doc
              </button>
            </div>
          </div>

          {/* Scope 2: Grand Narrative (Full Project Single File) */}
          <div 
            className="group flex flex-col justify-between p-6 rounded-[2.5rem] bg-black border border-white/5 hover:border-emerald-500/50 transition-all text-left relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity pointer-events-none">
              <Book size={80} />
            </div>
            <div>
              <div className="p-3.5 bg-emerald-500/20 text-emerald-400 rounded-2xl mb-4 inline-block">
                <Book size={28} />
              </div>
              <h3 className="text-lg font-black text-white mb-2 group-hover:text-emerald-400 transition-colors uppercase tracking-wide">
                Grand Narrative
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed mb-6">
                ส่งออก <strong>ทั้งโปรเจกต์รวมเป็นไฟล์เดียว</strong> ประกอบด้วยเนื้อหาทุกบทและทุกฉากตามลำดับ
              </p>
            </div>

            <div className="flex flex-col gap-2 w-full pt-4 border-t border-white/10 z-10">
              <button
                onClick={() => onExport({ mode: 'book', format: 'md' })}
                className="w-full py-2.5 px-3 rounded-xl bg-white/5 hover:bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md active:scale-95"
              >
                <Download size={14} /> Markdown (.md)
              </button>
              <button
                onClick={() => onExport({ mode: 'book', format: 'txt' })}
                className="w-full py-2.5 px-3 rounded-xl bg-amber-500/10 hover:bg-amber-600 text-amber-300 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition-all border border-amber-500/20 shadow-md active:scale-95"
              >
                <Download size={14} /> Plain Text (.txt)
              </button>
              <button
                onClick={() => (onGoogleDocExport ? onGoogleDocExport('book') : onExport('book'))}
                className="w-full py-2.5 px-3 rounded-xl bg-blue-500/10 hover:bg-blue-600 text-blue-400 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition-all border border-blue-500/20 shadow-md active:scale-95"
              >
                <ExternalLink size={14} /> Send to Google Doc
              </button>
            </div>
          </div>

          {/* Scope 3: Per-Scene Split Files (.txt) */}
          <div 
            className="group flex flex-col justify-between p-6 rounded-[2.5rem] bg-black border border-white/5 hover:border-violet-500/50 transition-all text-left relative overflow-hidden border-violet-500/20"
          >
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity pointer-events-none">
              <FolderArchive size={80} />
            </div>
            <div>
              <div className="p-3.5 bg-violet-500/20 text-violet-400 rounded-2xl mb-4 inline-block">
                <FolderArchive size={28} />
              </div>
              <h3 className="text-lg font-black text-white mb-2 group-hover:text-violet-400 transition-colors uppercase tracking-wide">
                Split Pages / Scenes
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed mb-6">
                ส่งออก <strong>แยกเป็นไฟล์ .txt รายหน้า/รายฉาก</strong> ใส่โฟลเดอร์ตามโครงสร้างบท สะดวกต่อการนำไปใช้งานต่อ
              </p>
            </div>

            <div className="flex flex-col gap-2 w-full pt-4 border-t border-white/10 z-10">
              <button
                onClick={() => onExport({ mode: 'splitPages', format: 'txt' })}
                className="w-full py-3 px-3 rounded-xl bg-violet-600/20 hover:bg-violet-600 text-violet-200 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition-all border border-violet-500/30 shadow-lg active:scale-95"
              >
                <FolderArchive size={16} /> Batch Export .txt Folder
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-white/5 flex justify-center text-[10px] text-gray-600 uppercase tracking-widest font-mono">
          Raven Studio Dossier & Multi-Format Protocol v1.2
        </div>
      </div>
    </div>
  );
};

export default ExportOptionsModal;
