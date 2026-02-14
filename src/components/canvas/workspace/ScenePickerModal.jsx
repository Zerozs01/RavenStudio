import React from 'react';
import { Film, X, FolderOpen } from 'lucide-react';

const ScenePickerModal = ({ scenePicker, scenes, onClose, onSelectScene }) => {
  if (!scenePicker) {
    return null;
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/80 z-[200]" onClick={onClose} />
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[201] bg-[#0d0d0d] border border-amber-500/30 rounded-2xl p-6 w-full max-w-md shadow-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-black text-white flex items-center gap-2">
            <Film size={20} className="text-amber-500" />
            เลือก Scene เพื่อเชื่อมโยง
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-lg text-gray-500 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <p className="text-[10px] text-gray-500 mb-4">
          เลือก Scene จากโปรเจกต์เพื่อเชื่อมโยงกับ Node นี้ เมื่อเชื่อมแล้วจะสามารถ Ctrl+Double-click เพื่อเปิด
          Editor ได้
        </p>

        <div className="flex-1 overflow-y-auto space-y-3">
          {scenes.length === 0 ? (
            <div className="text-center py-8 text-gray-600">
              <Film size={32} className="mx-auto mb-2 opacity-50" />
              <p className="text-sm">ไม่มี Scene ในระบบ</p>
              <p className="text-[10px]">สร้าง Project และ Scene ในหน้า Home/Editor ก่อน</p>
            </div>
          ) : (
            scenes.map((project) => (
              <div key={project.projectId} className="border border-indigo-900/30 rounded-xl overflow-hidden">
                <div className="flex items-center gap-2 px-3 py-2 bg-indigo-950/30 border-b border-white/5">
                  <FolderOpen size={14} className="text-indigo-400" />
                  <span className="text-xs font-bold text-indigo-300">{project.projectTitle}</span>
                </div>

                <div className="p-2 space-y-2">
                  {project.chapters?.map((chapter) => (
                    <div key={chapter.chapterIdx} className="bg-amber-950/10 rounded-lg overflow-hidden">
                      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-white/5">
                        <span className="text-[10px] font-bold text-amber-400">{chapter.title}</span>
                      </div>
                      <div className="p-1 space-y-0.5">
                        {chapter.scenes?.map((scene) => (
                          <button
                            key={scene.id}
                            onClick={() => onSelectScene(project, chapter, scene)}
                            className="w-full flex items-center gap-2 px-3 py-1.5 text-left hover:bg-amber-950/40 rounded transition-colors"
                          >
                            <Film size={10} className="text-amber-400" />
                            <span className="text-[10px] text-white flex-1 truncate">{scene.title}</span>
                            <span className="text-[8px] text-gray-600 uppercase">{scene.status}</span>
                          </button>
                        ))}
                        {(!chapter.scenes || chapter.scenes.length === 0) && (
                          <p className="text-[9px] text-gray-600 italic px-3 py-1">ไม่มี Scene</p>
                        )}
                      </div>
                    </div>
                  ))}
                  {(!project.chapters || project.chapters.length === 0) && (
                    <p className="text-[10px] text-gray-600 italic px-3 py-2">ไม่มี Chapter ในโปรเจกต์นี้</p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="pt-4 border-t border-white/5 mt-4">
          <button
            onClick={onClose}
            className="w-full py-2 text-gray-500 hover:text-white text-sm font-bold hover:bg-white/5 rounded-lg transition-colors"
          >
            ยกเลิก
          </button>
        </div>
      </div>
    </>
  );
};

export default ScenePickerModal;
