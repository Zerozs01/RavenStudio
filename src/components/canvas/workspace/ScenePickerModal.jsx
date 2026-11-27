import React, { useState, useMemo } from 'react';
import { Film, X, FolderOpen, Folder, ChevronRight, ChevronDown, Search } from 'lucide-react';

const ScenePickerModal = ({ scenePicker, scenes = [], onClose, onSelectScene }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedProjects, setExpandedProjects] = useState({});
  const [expandedChapters, setExpandedChapters] = useState({});

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return scenes;
    return scenes
      .map((project) => {
        const projectMatch = (project.projectTitle || '').toLowerCase().includes(q);
        const chapters = (project.chapters || [])
          .map((chapter) => {
            const chapterMatch = (chapter.title || '').toLowerCase().includes(q);
            const matchedScenes = (chapter.scenes || []).filter((scene) =>
              (scene.title || '').toLowerCase().includes(q)
            );
            if (projectMatch || chapterMatch || matchedScenes.length > 0) {
              return {
                ...chapter,
                scenes: projectMatch || chapterMatch ? chapter.scenes : matchedScenes,
              };
            }
            return null;
          })
          .filter(Boolean);

        if (projectMatch || chapters.length > 0) {
          return { ...project, chapters };
        }
        return null;
      })
      .filter(Boolean);
  }, [scenes, searchQuery]);

  if (!scenePicker) {
    return null;
  }

  const toggleProject = (projectId) =>
    setExpandedProjects((prev) => ({
      ...prev,
      [projectId]: prev[projectId] === false,
    }));

  const toggleChapter = (chapterKey) =>
    setExpandedChapters((prev) => ({
      ...prev,
      [chapterKey]: prev[chapterKey] === false,
    }));

  return (
    <>
      <div className="fixed inset-0 bg-black/80 z-[200]" onClick={onClose} />
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[201] bg-[#0d0d0d] border border-amber-500/30 rounded-2xl p-5 w-full max-w-md shadow-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-black text-white flex items-center gap-2 uppercase tracking-wider">
            <Film size={16} className="text-amber-500" />
            เลือก Scene จาก Project
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-white/10 rounded-lg text-gray-500 hover:text-white transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        <div className="relative mb-3">
          <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหา Project / Chapter / Scene..."
            className="w-full bg-black/60 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white outline-none focus:border-amber-500/60 placeholder:text-gray-600"
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar pr-1">
          {filteredProjects.length === 0 ? (
            <div className="text-center py-8 text-gray-600">
              <Film size={28} className="mx-auto mb-2 opacity-50" />
              <p className="text-xs">ไม่พบ Scene ในระบบ</p>
            </div>
          ) : (
            filteredProjects.map((project) => {
              const isProjOpen = searchQuery.trim()
                ? true
                : expandedProjects[project.projectId] !== false;
              const chapters = project.chapters || [];

              return (
                <div
                  key={project.projectId}
                  className="border border-white/10 rounded-xl overflow-hidden bg-[#121214]"
                >
                  <button
                    type="button"
                    onClick={() => toggleProject(project.projectId)}
                    className="w-full flex items-center gap-2 px-3 py-2 bg-indigo-950/25 hover:bg-indigo-950/40 transition-colors text-left"
                  >
                    {isProjOpen ? (
                      <ChevronDown size={13} className="text-indigo-400 shrink-0" />
                    ) : (
                      <ChevronRight size={13} className="text-indigo-400 shrink-0" />
                    )}
                    {isProjOpen ? (
                      <FolderOpen size={13} className="text-indigo-400 shrink-0" />
                    ) : (
                      <Folder size={13} className="text-indigo-400 shrink-0" />
                    )}
                    <span className="text-xs font-bold text-indigo-200 flex-1 truncate">
                      {project.projectTitle}
                    </span>
                    <span className="text-[9px] text-gray-500 font-mono">
                      {chapters.length} ch
                    </span>
                  </button>

                  {isProjOpen && (
                    <div className="p-1.5 pl-3 space-y-1 border-t border-white/5">
                      {chapters.length === 0 ? (
                        <p className="text-[10px] text-gray-600 italic px-2 py-1.5">
                          ไม่มี Chapter ในโปรเจกต์นี้
                        </p>
                      ) : (
                        chapters.map((chapter) => {
                          const chKey = `${project.projectId}:${chapter.chapterIdx}`;
                          const isChOpen = searchQuery.trim()
                            ? true
                            : expandedChapters[chKey] !== false;
                          const chScenes = chapter.scenes || [];

                          return (
                            <div
                              key={chapter.chapterIdx}
                              className="rounded-lg overflow-hidden border border-white/5 bg-black/30"
                            >
                              <button
                                type="button"
                                onClick={() => toggleChapter(chKey)}
                                className="w-full flex items-center gap-1.5 px-2.5 py-1.5 hover:bg-white/5 transition-colors text-left"
                              >
                                {isChOpen ? (
                                  <ChevronDown size={11} className="text-amber-400 shrink-0" />
                                ) : (
                                  <ChevronRight size={11} className="text-amber-400 shrink-0" />
                                )}
                                <Folder size={11} className="text-amber-400/80 shrink-0" />
                                <span className="text-[10px] font-bold text-amber-300 flex-1 truncate">
                                  {chapter.title}
                                </span>
                                <span className="text-[9px] text-gray-600 font-mono">
                                  {chScenes.length}
                                </span>
                              </button>

                              {isChOpen && (
                                <div className="pl-4 pr-1 py-1 space-y-0.5 border-t border-white/5">
                                  {chScenes.length === 0 ? (
                                    <p className="text-[9px] text-gray-600 italic px-2 py-1">
                                      ไม่มี Scene
                                    </p>
                                  ) : (
                                    chScenes.map((scene) => (
                                      <button
                                        key={scene.id}
                                        type="button"
                                        onClick={() => onSelectScene(project, chapter, scene)}
                                        className="w-full flex items-center gap-2 px-2 py-1.5 text-left hover:bg-amber-500/15 rounded-md transition-colors"
                                      >
                                        <Film size={10} className="text-amber-400 shrink-0" />
                                        <span className="text-[10px] text-gray-200 flex-1 truncate">
                                          {scene.title}
                                        </span>
                                        <span className="text-[8px] text-gray-500 uppercase font-mono">
                                          {scene.status}
                                        </span>
                                      </button>
                                    ))
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="pt-3 border-t border-white/5 mt-3">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-1.5 text-gray-400 hover:text-white text-xs font-bold hover:bg-white/5 rounded-lg transition-colors"
          >
            ยกเลิก
          </button>
        </div>
      </div>
    </>
  );
};

export default ScenePickerModal;
