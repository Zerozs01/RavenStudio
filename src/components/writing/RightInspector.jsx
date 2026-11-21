import React from 'react';
import { Layers, Book as BookIcon, Wind, Activity, Tag, Users } from 'lucide-react';
import SceneInfoTab from './inspector/SceneInfoTab';
import SceneMetricsTab from './inspector/SceneMetricsTab';
import SceneSymbolicBombsTab from './inspector/SceneSymbolicBombsTab';
import SceneCharacterArcSection from './inspector/SceneCharacterArcSection';
import VocabularyTab from './inspector/VocabularyTab';
import SceneSupportTab from './inspector/SceneSupportTab';

const TOOLKIT_TABS = [
  { key: 'scene', title: 'Scene Info', icon: Layers },
  { key: 'body', title: 'Poses', icon: Wind },
  { key: 'symbols', title: 'Symbolic Bombs', icon: Tag },
  { key: 'arc', title: 'Character Arc', icon: Users },
  { key: 'vocab', title: 'Vocabulary', icon: BookIcon },
  { key: 'metrics', title: 'Scene Metrics', icon: Activity },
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
            docNotes={docNotes}
            setDocNotes={setDocNotes}
          />
        )}

        {/* Scene Metrics Tab */}
        {activeToolkitTab === 'metrics' && (
          <SceneMetricsTab
            selectedScene={selectedScene}
            getSelectedSceneObj={getSelectedSceneObj}
            getManuscript={getManuscript}
            updateSceneMetadata={updateSceneMetadata}
            content={content}
          />
        )}

        {activeToolkitTab === 'symbols' && (
          <SceneSymbolicBombsTab
            selectedScene={selectedScene}
            getSelectedSceneObj={getSelectedSceneObj}
            getManuscript={getManuscript}
            updateSceneMetadata={updateSceneMetadata}
          />
        )}

        {activeToolkitTab === 'arc' && (
          <SceneCharacterArcSection
            selectedScene={selectedScene}
            scene={getSelectedSceneObj?.()}
            chapter={selectedScene ? getManuscript()?.[selectedScene.chapterIdx] : null}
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
            selectedAftermath={selectedAftermath}
            setSelectedAftermath={setSelectedAftermath}
          />
        )}
        
        {/* Support Tab */}
        {activeToolkitTab === 'body' && (
          <SceneSupportTab
            atlasCat={atlasCat}
            setAtlasCat={setAtlasCat}
            dbAtlas={dbAtlas}
            insertText={insertText}
            setModals={setModals}
          />
        )}
      </div>
    </div>
  );
};

export default RightInspector;
