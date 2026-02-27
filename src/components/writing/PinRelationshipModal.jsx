/**
 * PinRelationshipModal — Popup สำหรับจัดการตัวละครใน Chapter และบันทึก Snapshot
 * 
 * หน้าที่หลัก:
 * 1. กำหนดตัวละครที่อยู่ในบทนี้ (บันทึกลง chapter.characters)
 * 2. สรุปภาพรวมของบท (บันทึกลง chapter.relationshipSummary)
 * 3. บันทึก Snapshot ความสัมพันธ์ของตัวละครแต่ละตัว ณ บทนี้ (db:relTimeline:save)
 */

import React, { useState, useEffect, useMemo } from 'react';
import { X, Pin, Save, Users, ChevronDown, ChevronRight, Search, UserPlus, Check } from 'lucide-react';
import { useBinderStore, useCharacterStore, useVaultStore } from '../../stores';

const ipc = window.ravenElectron?.ipcRenderer;

const PinRelationshipModal = ({ 
  isOpen, 
  onClose, 
  chapterIdx, 
  chapterTitle, 
  characters = [], // project characters
  projectId 
}) => {
  const getManuscript = useBinderStore(state => state.getManuscript);
  const updateChapterMetadata = useBinderStore(state => state.updateChapterMetadata);
  const importGlobalCharacter = useCharacterStore(state => state.importGlobalCharacter);
  
  // Use Vault Store for global characters fallback
  const dbCharacters = useVaultStore(state => state.dbCharacters);

  const [summaryNote, setSummaryNote] = useState('');
  const [charNotes, setCharNotes] = useState({});
  const [assignedCharIds, setAssignedCharIds] = useState(new Set());
  const [expandedChar, setExpandedChar] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Available characters logic:
  // If project has characters, suggest those. If project is empty, suggest global chars.
  const activeProjectChars = useMemo(() => characters.filter(c => !c.isTrashed), [characters]);
  const activeGlobalChars = useMemo(() => dbCharacters.filter(c => !c.isTrashed && c.id), [dbCharacters]);
  
  const isProjectEmpty = activeProjectChars.length === 0;
  const availableChars = isProjectEmpty ? activeGlobalChars : activeProjectChars;

  const filteredChars = useMemo(() => {
    return availableChars.filter(c => {
      const q = searchQuery.toLowerCase();
      return (c.name || '').toLowerCase().includes(q) || (c.role || '').toLowerCase().includes(q);
    });
  }, [availableChars, searchQuery]);

  // Load existing chapter data & snapshots on open
  useEffect(() => {
    if (isOpen && chapterIdx !== null) {
      const manuscript = getManuscript();
      const chapter = manuscript[chapterIdx];
      
      setSummaryNote(chapter?.relationshipSummary || '');
      setAssignedCharIds(new Set(chapter?.characters || []));
      setCharNotes({});
      setExpandedChar(null);
      setSaved(false);
      setSearchQuery('');
      
      // Load existing snapshots to prefill textareas
      const fetchData = async () => {
        if (!ipc || !projectId) return;
        setLoadingHistory(true);
        const chapterKey = `ch_${chapterIdx}`;
        const prevNotes = {};
        
        // Ensure we load history for characters already saved in chapter.characters
        const targetIds = chapter?.characters || [];
        for (const charId of targetIds) {
           // We might be looking up by sourceGlobalId, but relTimeline uses project char id.
           try {
             const existing = await ipc.invoke('db:relTimeline:list', { characterId: charId, projectId });
             const forThisChap = (existing || []).find(e => e.chapter_key === chapterKey);
             if (forThisChap && forThisChap.diffNote) {
               prevNotes[charId] = forThisChap.diffNote;
             }
           } catch(e) {}
        }
        setCharNotes(prevNotes);
        setLoadingHistory(false);
      };
      fetchData();
    }
  }, [isOpen, chapterIdx, projectId]);

  const parseRelationships = (char) => {
    if (!char || !char.relationships) return [];
    if (Array.isArray(char.relationships)) return char.relationships;
    if (typeof char.relationships === 'string' && char.relationships.trim().startsWith('[')) {
      try { return JSON.parse(char.relationships); } catch { return []; }
    }
    return [];
  };

  const toggleCharAssignment = (charId) => {
    setAssignedCharIds(prev => {
      const next = new Set(prev);
      if (next.has(charId)) next.delete(charId);
      else next.add(charId);
      return next;
    });
  };

  const handleSave = async () => {
    if (!ipc || !projectId) return;
    setSaving(true);

    try {
      const finalCharIds = [];
      const chapterKey = `ch_${chapterIdx}`;
      
      // 1. Resolve character imports (if assigning global chars directly)
      for (const charId of assignedCharIds) {
        if (isProjectEmpty) {
          // It's a global char ID. We need to import it into the project first
          const gChar = activeGlobalChars.find(c => c.id === charId);
          if (gChar) {
            const imported = await importGlobalCharacter(gChar);
            if (imported) {
              finalCharIds.push(imported.id);
              // Migrate notes key just in case
              if (charNotes[charId]) {
                 charNotes[imported.id] = charNotes[charId];
              }
              continue;
            }
          }
        }
        finalCharIds.push(charId);
      }

      // 2. Update Chapter Metadata
      await updateChapterMetadata(chapterIdx, {
        relationshipSummary: summaryNote,
        characters: finalCharIds,
      });

      // 3. Save Relationship Snapshots
      // Use the resolved project characters list
      const currentProjChars = useBinderStore.getState().currentDoc?.characters || characters;
      
      for (const projCharId of finalCharIds) {
        const char = currentProjChars.find(c => c.id === projCharId);
        if (!char) continue;
        
        const currentRels = parseRelationships(char);
        const note = charNotes[projCharId] || null;
        
        // Skip saving empty snapshot if there's no relationships and no note
        if (currentRels.length === 0 && !note) continue;

        const existing = await window.ravenElectron?.ipcRenderer.invoke('db:relTimeline:list', {
          characterId: projCharId,
          projectId,
        });

        const existingForChapter = (existing || []).find(e => e.chapter_key === chapterKey);
        const entryId = existingForChapter?.id || `rel_${projCharId}_${chapterKey}_${Date.now()}`;

        await window.ravenElectron?.ipcRenderer.invoke('db:relTimeline:save', {
          id: entryId,
          data: {
            characterId: projCharId,
            projectId,
            chapterKey,
            chapterTitle: chapterTitle || `Chapter ${chapterIdx + 1}`,
            snapshot: currentRels,
            diffNote: note,
          },
        });
      }

      setSaved(true);
      setTimeout(() => onClose(), 1200);
    } catch (err) {
      console.error('[PinRels] Save error:', err);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  // Separate assigned VS unassigned for display
  const assignedList = availableChars.filter(c => assignedCharIds.has(c.id));

  return (
    <>
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[400]" onClick={onClose} />
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[401] bg-[#0d0d0d] border border-white/10 w-full max-w-lg rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex flex-shrink-0 items-center gap-3 px-5 py-4 border-b border-white/5 bg-gradient-to-r from-[#FF8705]/10 to-transparent">
          <Pin size={16} className="text-[#FF8705]" />
          <div className="flex-1">
            <h3 className="text-sm font-black text-white uppercase tracking-wider">
              📌 ตั้งค่าตัวละคร & ความสัมพันธ์
            </h3>
            <p className="text-[10px] text-gray-500 mt-0.5">
              {chapterTitle || `Chapter ${chapterIdx + 1}`} — สรุปความสำคัญและบันทึก Snapshot
            </p>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto custom-scrollbar p-5 space-y-5 flex-1">
          
          {/* Section 1: Overall Chapter Summary */}
          <div>
            <label className="text-[10px] font-black text-[#FF8705] uppercase tracking-widest block mb-2">
              สรุปภาพรวมในบทนี้
            </label>
            <textarea
              value={summaryNote}
              onChange={(e) => setSummaryNote(e.target.value)}
              placeholder="เช่น: บทนี้เป็นฉากที่มีการพบกันครั้งแรกของตัวเอก..."
              className="w-full bg-black border border-[#FF8705]/20 rounded-xl p-3 text-xs text-white outline-none focus:border-[#FF8705] min-h-[60px] resize-none"
              rows={3}
            />
          </div>

          <div className="h-px bg-white/5 w-full"></div>

          {/* Section 2: Character Assignment & Snapshots */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Users size={12} className="text-[#92AEFF]" />
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                  ตัวละครในบท ({assignedCharIds.size})
                </span>
              </div>
              
              {/* Search input for adding chars */}
              <div className="relative w-48">
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="text"
                  placeholder={isProjectEmpty ? "ค้นหาตัวละครทั้งหมด (Global)..." : "ค้นหาเพื่อเพิ่มในบท..."}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-full pl-7 pr-3 py-1.5 text-[10px] text-white outline-none focus:border-white/30"
                />
              </div>
            </div>

            {/* If searching, show search results panel */}
            {searchQuery && (
              <div className="mb-4 bg-black border border-white/10 rounded-xl max-h-[140px] overflow-y-auto custom-scrollbar p-1 shadow-inner shadow-black/50">
                {filteredChars.length === 0 ? (
                  <p className="text-[10px] text-gray-600 text-center py-4">ไม่พบตัวละครที่ค้นหา</p>
                ) : (
                  filteredChars.map(char => {
                    const isAssigned = assignedCharIds.has(char.id);
                    return (
                      <div 
                        key={char.id}
                        onClick={() => toggleCharAssignment(char.id)}
                        className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                          isAssigned ? 'bg-[#92AEFF]/10 hover:bg-[#92AEFF]/20' : 'hover:bg-white/5'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {char.avatar ? (
                            <img src={char.avatar} alt={char.name} className="w-6 h-6 rounded-full object-cover" />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-white/5 flex items-center justify-center text-[10px]">👤</div>
                          )}
                          <span className={`text-xs font-bold ${isAssigned ? 'text-[#92AEFF]' : 'text-gray-300'}`}>
                            {char.name}
                          </span>
                        </div>
                        {isAssigned ? (
                          <Check size={14} className="text-[#92AEFF] mr-2" />
                        ) : (
                          <UserPlus size={14} className="text-gray-500 mr-2" />
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            )}

            {/* List of assigned characters */}
            {assignedCharIds.size === 0 ? (
              <div className="bg-[#111] border border-white/5 rounded-xl p-6 text-center">
                <Users size={24} className="text-gray-700 mx-auto mb-2" />
                <p className="text-xs text-gray-500 mb-1">ยังไม่มีตัวละครในบทนี้</p>
                <p className="text-[10px] text-gray-600">
                  {isProjectEmpty 
                    ? "ใช้ช่องค้นหาด้านบน เพื่อเลือกตัวละครจากคลัง Global เพื่อนำเข้า" 
                    : "ใช้ช่องค้นหาด้านบน เพื่อเลือกตัวละครเข้ามา"}
                </p>
              </div>
            ) : (
              <div className="space-y-2 relative">
                {loadingHistory && (
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-10 flex items-center justify-center rounded-xl">
                    <span className="text-xs text-white font-bold animate-pulse">Loading histories...</span>
                  </div>
                )}
                {assignedList.map(char => {
                  const rels = parseRelationships(char);
                  const isExpanded = expandedChar === char.id;

                  return (
                    <div key={char.id} className="border border-white/5 rounded-xl overflow-hidden bg-[#111]">
                      {/* Character header */}
                      <div
                        className="flex items-center gap-2 px-3 py-2 cursor-pointer hover:bg-white/5 transition-colors"
                        onClick={() => setExpandedChar(isExpanded ? null : char.id)}
                      >
                        {isExpanded ? <ChevronDown size={12} className="text-gray-500" /> : <ChevronRight size={12} className="text-gray-500" />}
                        
                        {char.avatar ? (
                          <img src={char.avatar} alt={char.name} className="w-6 h-6 rounded-full object-cover border border-white/10" />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-blue-900/30 text-[10px] flex items-center justify-center text-blue-300">👤</div>
                        )}

                        <span className="text-[11px] font-bold text-white flex-1">{char.name}</span>
                        
                        {/* Remove from chapter button */}
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCharAssignment(char.id);
                          }}
                          className="px-2 py-1 bg-red-900/20 text-red-400 hover:bg-red-900/50 rounded-md text-[9px] font-bold opacity-0 hover:opacity-100 transition-opacity"
                          title="นำออกจากบทนี้"
                        >
                          Remove
                        </button>
                        
                        <span className="text-[9px] text-[#92AEFF] bg-[#92AEFF]/10 px-1.5 py-0.5 rounded-full font-bold ml-1">
                          {rels.length > 0 ? `${rels.length} rels` : '0 rels'}
                        </span>
                      </div>

                      {/* Expanded: show rels + per-char note   */}
                      {isExpanded && (
                        <div className="px-3 pb-3 space-y-2 border-t border-white/5 bg-black/30">
                          {/* Current relationships readonly list */}
                          {rels.length > 0 ? (
                            <div className="bg-black border border-white/5 rounded-lg p-2 mt-2 max-h-32 overflow-y-auto custom-scrollbar">
                              {rels.map((rel, rIdx) => (
                                <div key={rIdx} className="flex items-center gap-2 text-[10px] py-0.5">
                                  <span className="text-white font-bold">{rel.target || '?'}</span>
                                  <span className="text-gray-600">→</span>
                                  <span className="text-[#92AEFF]">{rel.type || '?'}</span>
                                  {rel.note && <span className="text-gray-600 italic text-[9px]">({rel.note})</span>}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[9px] text-gray-600 italic mt-2 px-2">ยังไม่มีสายสัมพันธ์ที่กำหนดไว้ใน Profile</p>
                          )}

                          {/* Per-character note (Snapshot diffNote) */}
                          <textarea
                            value={charNotes[char.id] || ''}
                            onChange={(e) => setCharNotes(prev => ({ ...prev, [char.id]: e.target.value }))}
                            placeholder={`บันทึกความเคลื่อนไหวของ ${char.name} ในบทนี้ (เฉพาะเจาะจง)...`}
                            className="w-full bg-black border border-white/5 rounded-lg p-2 text-xs text-white outline-none focus:border-[#92AEFF] resize-none"
                            rows={3}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 flex items-center justify-between px-5 py-3 border-t border-white/5 bg-[#080808]">
          <button
            onClick={onClose}
            className="text-[10px] text-gray-500 hover:text-white uppercase tracking-wider font-bold px-4 py-2 hover:bg-white/5 rounded-lg transition-colors"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleSave}
            disabled={saving || saved || (assignedCharIds.size === 0 && !summaryNote)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-lg ${
              saved 
                ? 'bg-emerald-600 shadow-emerald-900/40 text-white' 
                : 'bg-[#FF8705] hover:bg-[#FF8705]/90 hover:scale-[1.02] shadow-[#FF8705]/20 text-black'
            } disabled:opacity-50 disabled:hover:scale-100`}
          >
            {saved ? (
              <>✓ บันทึกสำเร็จ</>
            ) : saving ? (
              <>กำลังบันทึก...</>
            ) : (
              <><Save size={14} /> บันทึกและตั้งค่าบทนี้</>
            )}
          </button>
        </div>

      </div>
    </>
  );
};

export default PinRelationshipModal;
