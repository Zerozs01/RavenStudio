import React from 'react';
import { Layers, Book as BookIcon, Wind, Activity, StickyNote, Flame, Maximize2 } from 'lucide-react';
import { VOCABULARY_DATABASE, CATEGORY_DEFINITIONS } from '../../data/vocabularyData';

// Aftermath tags data
const AFTERMATH_TAGS = [
  { label: 'Physical Exhaustion', value: 'ร่างกายของเธออ่อนล้า หายใจไม่ทัน' },
  { label: 'Emotional Collapse', value: 'น้ำตาไหลพราก ไม่สามารถควบคุมอารมณ์ได้' },
  { label: 'Trembling', value: 'ตัวสั่นเทา ไม่สามารถหยุดได้' },
  { label: 'Lingering Pleasure', value: 'คลื่นความสุขที่ยังคงซ่านไปทั่วร่าง' },
  { label: 'Surrender', value: 'ยอมจำนนอย่างสิ้นเชิง ไม่มีแรงต่อต้าน' },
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

/**
 * SceneInfoTab - Scene metadata editing
 */
const SceneInfoTab = ({
  selectedScene,
  getSelectedSceneObj,
  getManuscript,
  updateSceneMetadata,
  content,
}) => {
  if (!selectedScene) {
    return (
      <div className="text-center py-8 text-gray-600">
        <Layers size={32} className="mx-auto mb-3 opacity-30"/>
        <p className="text-[10px]">Select a scene from the Binder</p>
      </div>
    );
  }

  const scene = getSelectedSceneObj();
  const chapter = getManuscript()[selectedScene.chapterIdx];

  return (
    <div className="space-y-4">
      {/* Scene Title */}
      <div className="text-center py-2 border-b border-white/5 mb-3">
        <p className="text-[10px] text-amber-500/70">{chapter?.title}</p>
        <p className="text-sm font-bold text-white">{scene?.title}</p>
      </div>
      
      {/* Synopsis */}
      <div>
        <h4 className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-2">Synopsis</h4>
        <textarea
          value={scene?.synopsis || ''}
          onChange={(e) => {
            updateSceneMetadata(selectedScene.chapterIdx, selectedScene.sceneIdx, { synopsis: e.target.value });
          }}
          placeholder="Write a brief summary of this scene..."
          className="w-full h-24 bg-[#111] border border-white/5 rounded-lg p-2 text-[11px] text-gray-300 outline-none resize-none placeholder:text-gray-700 focus:border-indigo-500/50 transition-colors"
        />
      </div>
      
      {/* Scene Info */}
      <div>
        <h4 className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-2">Scene Info</h4>
        <div className="space-y-2 text-[10px]">
          {/* Status */}
          <div className="flex justify-between">
            <span className="text-gray-600">Status</span>
            <select 
              value={scene?.status || 'todo'}
              onChange={(e) => {
                updateSceneMetadata(selectedScene.chapterIdx, selectedScene.sceneIdx, { status: e.target.value });
              }}
              className="bg-[#111] text-[9px] text-indigo-400 border border-white/10 rounded px-1 py-0.5 outline-none font-bold"
            >
              <option value="todo">TODO</option>
              <option value="in_progress">IN PROGRESS</option>
              <option value="first_draft">FIRST DRAFT</option>
              <option value="revised_draft">REVISED DRAFT</option>
              <option value="final_draft">FINAL DRAFT</option>
              <option value="done">DONE</option>
            </select>
          </div>
          
          {/* Label */}
          <div className="flex justify-between">
            <span className="text-gray-600">Label</span>
            <div className="flex gap-1">
              {[null, 'red', 'yellow', 'green', 'blue', 'purple'].map(color => (
                <button
                  key={color || 'none'}
                  onClick={() => {
                    updateSceneMetadata(selectedScene.chapterIdx, selectedScene.sceneIdx, { label: color });
                  }}
                  className={`w-4 h-4 rounded-full transition-all ${
                    color === null ? 'bg-gray-600' :
                    color === 'red' ? 'bg-red-500' :
                    color === 'yellow' ? 'bg-yellow-500' :
                    color === 'green' ? 'bg-green-500' :
                    color === 'blue' ? 'bg-blue-500' :
                    'bg-purple-500'
                  } ${scene?.label === color ? 'ring-2 ring-white ring-offset-1 ring-offset-[#0a0a0a]' : 'hover:scale-110'}`}
                />
              ))}
            </div>
          </div>
          
          {/* Word Count */}
          <div className="flex justify-between">
            <span className="text-gray-600">Word Count</span>
            <span className="text-white font-mono">{content.split(/\s+/).filter(Boolean).length}</span>
          </div>
          
          {/* Target */}
          <div className="flex justify-between">
            <span className="text-gray-600">Target</span>
            <input
              type="number"
              value={scene?.targetWords || 1000}
              onChange={(e) => {
                updateSceneMetadata(selectedScene.chapterIdx, selectedScene.sceneIdx, { targetWords: parseInt(e.target.value) || 1000 });
              }}
              className="w-16 bg-[#111] text-[9px] text-white border border-white/10 rounded px-1 py-0.5 outline-none text-right font-mono"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * VocabularyTab - Word palette for writing
 */
const VocabularyTab = ({
  isRawMode,
  toggleRawMode,
  wordCat,
  setWordCat,
  insertText,
  setVocabManagerOpen,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-[9px] font-black text-indigo-500 uppercase tracking-widest">Vocabulary</h4>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setVocabManagerOpen(true)}
            className="p-1 hover:bg-white/10 rounded transition-colors"
            title="Open Vocabulary Manager"
          >
            <Maximize2 size={12} className="text-gray-500 hover:text-indigo-400" />
          </button>
          <div 
            onClick={toggleRawMode} 
            className={`flex items-center gap-1 px-2 py-0.5 rounded-full cursor-pointer border text-[7px] font-black tracking-widest transition-all ${
              isRawMode ? 'bg-red-950/30 border-red-600 text-red-500' : 'bg-purple-950/30 border-purple-600 text-purple-400'
            }`}
          >
            <Flame size={8} /> {isRawMode ? 'IRON' : 'GOLD'}
          </div>
          <select 
            value={wordCat} 
            onChange={(e) => setWordCat(e.target.value)}
            className="bg-[#111] text-xs font-bold text-gray-400 border border-white/10 rounded-md px-2 py-1 outline-none hover:border-indigo-500/50 transition-colors cursor-pointer"
          >
            {Object.entries(CATEGORY_DEFINITIONS).map(([key, cat]) => (
              <option key={cat.id} value={cat.id}>{cat.icon} {cat.label.toUpperCase()}</option>
            ))}
          </select>
        </div>
      </div>
      
      <div className="flex flex-wrap gap-1.5">
        {(() => {
          const catData = VOCABULARY_DATABASE[wordCat];
          if (!catData) return <span className="text-[8px] text-gray-600">No data for this category</span>;
          
          const toneKey = isRawMode ? 'iron' : 'gold';
          let allWords = [];
          
          for (const [subType, items] of Object.entries(catData)) {
            if (!Array.isArray(items)) continue;
            
            const filtered = items.filter(item => {
              if (item.tone) {
                return item.tone === toneKey || item.tone === 'neutral';
              }
              if (subType === 'gold' || subType === 'iron') {
                return subType === toneKey;
              }
              return true;
            });
            
            allWords.push(...filtered);
          }
          
          const uniqueWords = allWords.filter((item, idx, arr) => 
            arr.findIndex(i => i.word === item.word) === idx
          );
          
          if (uniqueWords.length === 0) {
            return <span className="text-[8px] text-gray-600">No words for {toneKey.toUpperCase()} mode</span>;
          }
          
          return uniqueWords.slice(0, 24).map((item, idx) => {
            const word = typeof item === 'string' ? item : item.word;
            const intensity = typeof item === 'object' ? item.intensity : 1;
            const itemTone = item.tone || 'neutral';
            return (
              <button 
                key={word + idx}
                onClick={() => insertText(word)}
                className={`px-3 py-1.5 bg-[#151515] hover:bg-indigo-900/20 rounded-md text-xs border transition-all font-medium ${
                  intensity >= 4 
                    ? 'text-red-400 border-red-900/30 hover:border-red-500/50' 
                    : itemTone === 'iron' 
                      ? 'text-orange-400 border-white/5 hover:border-orange-500/50'
                      : 'text-gray-400 hover:text-white border-white/5 hover:border-indigo-500/50'
                }`}
                title={`Intensity: ${intensity} | Tone: ${itemTone}`}
              >
                {word}
              </button>
            );
          });
        })()}
      </div>
    </div>
  );
};

/**
 * PosesTab - Physical poses palette
 */
const PosesTab = ({
  atlasCat,
  setAtlasCat,
  dbAtlas,
  insertText,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-[9px] font-black text-purple-500 uppercase tracking-widest">Poses</h4>
        <select 
          value={atlasCat} 
          onChange={(e) => setAtlasCat(e.target.value)}
          className="bg-[#111] text-[8px] text-gray-400 border border-white/10 rounded px-1 py-0.5 outline-none"
        >
          <option value="standing">STANDING</option>
          <option value="sitting">SITTING</option>
          <option value="laying_down">LAYING</option>
        </select>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {(dbAtlas[atlasCat] || []).map(pose => (
          <button 
            key={pose.id || pose.name}
            onClick={() => insertText(`[ท่า ${pose.name}]`)}
            className="aspect-square flex flex-col items-center justify-center bg-[#151515] hover:bg-purple-900/20 border border-white/5 hover:border-purple-500/50 rounded-lg group transition-all"
            title={pose.name}
          >
            <span className="text-lg group-hover:scale-110 transition-transform">{pose.icon}</span>
          </button>
        ))}
        {(dbAtlas[atlasCat] || []).length === 0 && (
          <span className="text-[8px] text-gray-600 col-span-4 text-center py-2">No poses found</span>
        )}
      </div>
    </div>
  );
};

/**
 * AftermathTab - Aftermath tags palette
 */
const AftermathTab = ({
  insertText,
  selectedAftermath,
  setSelectedAftermath,
}) => {
  return (
    <div className="space-y-2">
      <h4 className="text-[9px] font-black text-red-500 uppercase tracking-widest mb-2">Aftermath</h4>
      {AFTERMATH_TAGS.map(tag => (
        <button 
          key={tag.label}
          onClick={() => {
            insertText(tag.value);
            setSelectedAftermath([...selectedAftermath, tag.label]);
          }}
          className="w-full text-left p-2 bg-[#111] hover:bg-red-900/10 border border-white/5 hover:border-red-900/30 rounded-lg group transition-all"
        >
          <span className="text-[9px] font-black text-gray-300 block group-hover:text-red-400">{tag.label}</span>
          <span className="text-[8px] text-gray-600 line-clamp-1 group-hover:text-gray-400">{tag.value}</span>
        </button>
      ))}
    </div>
  );
};



export default RightInspector;
