import React from 'react';
import { Layers, Book as BookIcon, Wind, Activity, StickyNote, Settings } from 'lucide-react';
import SceneInfoTab from './inspector/SceneInfoTab';
import SceneMetricsTab from './inspector/SceneMetricsTab';
import VocabularyTab from './inspector/VocabularyTab';
import SceneSupportTab from './inspector/SceneSupportTab';

const TOOLKIT_TABS = [
  { key: 'scene', title: 'Scene Info', icon: Layers },
  { key: 'metrics', title: 'Scene Metrics', icon: Activity },
  { key: 'vocab', title: 'Vocabulary', icon: BookIcon },
  { key: 'body', title: 'Poses + Aftermath', icon: Wind },
];


const RightInspector = ({
  rightSidebarWidth,
  onRightSidebarResizeStart,
  isResizingRightSidebar,
  toolkitTab,
  setToolkitTab,
  selectedScene,
  getSelectedSceneObj,
  getManuscript,
  updateSceneMetadata,
  content,
  // Vocabulary
  isRawMode,
  toggleRawMode,
  wordCat,
  setWordCat,
  insertText,
  vocabManagerOpen,
  setVocabManagerOpen,
  // Poses
  atlasCat,
  setAtlasCat,
  dbAtlas,
  // Aftermath
  selectedAftermath,
  setSelectedAftermath,
  // Notes
  notesPanelHeight,
  onNotesResizeStart,
  isResizingNotes,
  docNotes,
  setDocNotes,
  setModals,
}) => {
  const normalizedToolkitTab =
    toolkitTab === 'pose' || toolkitTab === 'aftermath' ? 'body' : toolkitTab;
  const activeToolkitTab = TOOLKIT_TABS.some((tab) => tab.key === normalizedToolkitTab)
    ? normalizedToolkitTab
    : 'scene';

  return (
    <div 
      className="bg-[#0a0a0a] border-l border-[#1a1a1a] flex flex-col h-full animate-in slide-in-from-right duration-300 relative"
      style={{ width: rightSidebarWidth }}
    >
      {/* Resize Handle (Left Edge) */}
      <div 
        className={`absolute left-0 top-0 bottom-0 w-1 cursor-col-resize z-50 transition-colors ${
          isResizingRightSidebar ? 'bg-indigo-500' : 'hover:bg-indigo-500/50'
        }`}
        onMouseDown={onRightSidebarResizeStart}
      />
      
      {/* Tab Icons Row */}
      <div className="h-9 flex items-center justify-center gap-1 px-2 border-b border-[#1a1a1a] bg-[#080808]">
        {TOOLKIT_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setToolkitTab(tab.key)}
              className={`p-1.5 rounded transition-all ${
                activeToolkitTab === tab.key
                  ? 'bg-[#1a1a1a] text-white'
                  : 'text-gray-600 hover:text-white'
              }`}
              title={tab.title}
            >
              <Icon size={14} />
            </button>
          );
        })}
        {activeToolkitTab === 'body' && (
          <button
            onClick={() => setModals?.({ active: 'atlasManager', data: null })}
            className="ml-2 p-1.5 rounded text-violet-300 hover:text-violet-100 hover:bg-violet-950/30 transition-all"
            title="Pose + Aftermath Settings"
          >
            <Settings size={14} />
          </button>
        )}
      </div>
      
      {/* Upper Section: Tools Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-3">
        {/* Scene Tab */}
        {activeToolkitTab === 'scene' && (
          <SceneInfoTab
            selectedScene={selectedScene}
            getSelectedSceneObj={getSelectedSceneObj}
            getManuscript={getManuscript}
            updateSceneMetadata={updateSceneMetadata}
            content={content}
          />
        )}

        {/* Scene Metrics Tab */}
        {activeToolkitTab === 'metrics' && (
          <SceneMetricsTab
            selectedScene={selectedScene}
            getSelectedSceneObj={getSelectedSceneObj}
            getManuscript={getManuscript}
            updateSceneMetadata={updateSceneMetadata}
          />
        )}
        
        {/* Vocabulary Tab */}
        {activeToolkitTab === 'vocab' && (
          <VocabularyTab
            isRawMode={isRawMode}
            toggleRawMode={toggleRawMode}
            wordCat={wordCat}
            setWordCat={setWordCat}
            insertText={insertText}
            setVocabManagerOpen={setVocabManagerOpen}
          />
        )}
        
        {/* Support Tab */}
        {activeToolkitTab === 'body' && (
          <SceneSupportTab
            atlasCat={atlasCat}
            setAtlasCat={setAtlasCat}
            dbAtlas={dbAtlas}
            insertText={insertText}
            selectedAftermath={selectedAftermath}
            setSelectedAftermath={setSelectedAftermath}
          />
        )}
      </div>
      
      {/* Lower Section: Notes Panel */}
      <div className="border-t border-[#1a1a1a] flex flex-col" style={{ flexShrink: 0 }}>
        {/* Resize Handle / Header */}
        <div 
          className={`px-3 py-2 flex items-center justify-between bg-[#080808] cursor-ns-resize select-none transition-colors ${
            isResizingNotes ? 'bg-indigo-950/30' : 'hover:bg-[#0c0c0c]'
          }`}
          onMouseDown={onNotesResizeStart}
        >
          <div className="flex items-center gap-2">
            <div className="flex flex-col gap-0.5 opacity-40">
              <div className="w-4 h-0.5 bg-gray-500 rounded-full"></div>
              <div className="w-4 h-0.5 bg-gray-500 rounded-full"></div>
            </div>
            <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest">Notes</span>
          </div>
          <StickyNote size={12} className="text-gray-600"/>
        </div>
        <div className="bg-amber-950/10 overflow-hidden" style={{ height: notesPanelHeight }}>
          <textarea
            value={docNotes}
            onChange={(e) => setDocNotes(e.target.value)}
            placeholder="Add notes for this document..."
            className="w-full h-full bg-transparent text-[10px] text-gray-300 p-3 outline-none resize-none placeholder:text-gray-700"
          />
        </div>
      </div>
    </div>
  );
};

export default RightInspector;
