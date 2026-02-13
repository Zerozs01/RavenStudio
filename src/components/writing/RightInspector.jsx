import React from 'react';
import { Layers, Book as BookIcon, Wind, Activity, StickyNote } from 'lucide-react';
import SceneInfoTab from './inspector/SceneInfoTab';
import VocabularyTab from './inspector/VocabularyTab';
import PosesTab from './inspector/PosesTab';
import AftermathTab from './inspector/AftermathTab';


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
}) => {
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
        <button 
          onClick={() => setToolkitTab('scene')}
          className={`p-1.5 rounded transition-all ${toolkitTab === 'scene' ? 'bg-[#1a1a1a] text-white' : 'text-gray-600 hover:text-white'}`}
          title="Scene Info"
        >
          <Layers size={14}/>
        </button>
        <button 
          onClick={() => setToolkitTab('vocab')}
          className={`p-1.5 rounded transition-all ${toolkitTab === 'vocab' ? 'bg-[#1a1a1a] text-white' : 'text-gray-600 hover:text-white'}`}
          title="Vocabulary"
        >
          <BookIcon size={14}/>
        </button>
        <button 
          onClick={() => setToolkitTab('pose')}
          className={`p-1.5 rounded transition-all ${toolkitTab === 'pose' ? 'bg-[#1a1a1a] text-white' : 'text-gray-600 hover:text-white'}`}
          title="Poses"
        >
          <Wind size={14}/>
        </button>
        <button 
          onClick={() => setToolkitTab('aftermath')}
          className={`p-1.5 rounded transition-all ${toolkitTab === 'aftermath' ? 'bg-[#1a1a1a] text-white' : 'text-gray-600 hover:text-white'}`}
          title="Aftermath"
        >
          <Activity size={14}/>
        </button>
      </div>
      
      {/* Upper Section: Tools Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-3">
        {/* Scene Tab */}
        {toolkitTab === 'scene' && (
          <SceneInfoTab
            selectedScene={selectedScene}
            getSelectedSceneObj={getSelectedSceneObj}
            getManuscript={getManuscript}
            updateSceneMetadata={updateSceneMetadata}
            content={content}
          />
        )}
        
        {/* Vocabulary Tab */}
        {toolkitTab === 'vocab' && (
          <VocabularyTab
            isRawMode={isRawMode}
            toggleRawMode={toggleRawMode}
            wordCat={wordCat}
            setWordCat={setWordCat}
            insertText={insertText}
            setVocabManagerOpen={setVocabManagerOpen}
          />
        )}
        
        {/* Poses Tab */}
        {toolkitTab === 'pose' && (
          <PosesTab
            atlasCat={atlasCat}
            setAtlasCat={setAtlasCat}
            dbAtlas={dbAtlas}
            insertText={insertText}
          />
        )}
        
        {/* Aftermath Tab */}
        {toolkitTab === 'aftermath' && (
          <AftermathTab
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
