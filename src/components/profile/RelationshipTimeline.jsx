/**
 * RelationshipTimeline — แสดงไทม์ไลน์การเปลี่ยนแปลงความสัมพันธ์ตัวละครแบบ per-chapter
 * 
 * ใช้ใน CharacterProfileModal แท็บ "สายสัมพันธ์"
 * แสดง snapshot ที่เคย pin ไว้ พร้อม diff note
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Clock, ChevronDown, ChevronRight, Trash2, Pin } from 'lucide-react';
import { requireIpcRenderer } from '../../utils/electronBridge';

const ipc = requireIpcRenderer();

const RelationshipTimeline = ({ characterId, projectId }) => {
  const [entries, setEntries] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadTimeline = useCallback(async () => {
    if (!characterId || !projectId || !ipc) return;
    setIsLoading(true);
    try {
      const data = await ipc.invoke('db:relTimeline:list', { characterId, projectId });
      setEntries(data || []);
    } catch (err) {
      console.error('Failed to load relationship timeline:', err);
    } finally {
      setIsLoading(false);
    }
  }, [characterId, projectId]);

  useEffect(() => {
    loadTimeline();
  }, [loadTimeline]);

  const handleDelete = async (entryId) => {
    if (!ipc) return;
    try {
      await ipc.invoke('db:relTimeline:delete', { id: entryId });
      setEntries(prev => prev.filter(e => e.id !== entryId));
    } catch (err) {
      console.error('Failed to delete timeline entry:', err);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });
    } catch {
      return dateStr;
    }
  };

  const formatSnapshot = (snapshot) => {
    if (!snapshot) return 'ไม่มีข้อมูล';
    const rels = Array.isArray(snapshot) ? snapshot : [];
    if (rels.length === 0) return 'ไม่มีความสัมพันธ์';
    return rels.map(r => `${r.target || '?'} → ${r.type || '?'}`).join(', ');
  };

  if (entries.length === 0 && !isLoading) {
    return (
      <div className="mt-4 border border-dashed border-white/10 rounded-xl p-4">
        <div className="flex items-center gap-2 text-gray-600 text-[10px] font-black uppercase tracking-widest mb-2">
          <Clock size={12} />
          ไทม์ไลน์ความสัมพันธ์
        </div>
        <p className="text-[10px] text-gray-700 text-center py-3">
          ยังไม่มี snapshot — กด 📌 ที่ Chapter Header ในหน้า Writing เพื่อบันทึกสถานะความสัมพันธ์ ณ ตอนนั้น
        </p>
      </div>
    );
  }

  return (
    <div className="mt-4 border border-white/5 rounded-xl overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2.5 bg-[#0a0a0a] border-b border-white/5">
        <Clock size={12} className="text-[#FF8705]" />
        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex-1">
          ไทม์ไลน์ความสัมพันธ์
        </span>
        <span className="text-[9px] text-gray-600">{entries.length} snapshots</span>
      </div>

      <div className="max-h-[200px] overflow-y-auto custom-scrollbar">
        {entries.map((entry, idx) => {
          const isExpanded = expandedId === entry.id;
          return (
            <div
              key={entry.id}
              className={`border-b border-white/5 last:border-0 transition-colors ${
                isExpanded ? 'bg-[#111]' : 'hover:bg-white/[0.02]'
              }`}
            >
              <div
                className="flex items-center gap-2 px-4 py-2 cursor-pointer"
                onClick={() => setExpandedId(isExpanded ? null : entry.id)}
              >
                {isExpanded 
                  ? <ChevronDown size={10} className="text-gray-500" /> 
                  : <ChevronRight size={10} className="text-gray-500" />
                }
                <Pin size={10} className="text-[#FF8705]" />
                <span className="text-[11px] font-bold text-white flex-1 truncate">
                  {entry.chapter_title || entry.chapter_key || `Snapshot ${idx + 1}`}
                </span>
                {entry.diff_note && (
                  <span className="text-[9px] text-[#FF8705] bg-[#FF8705]/10 px-2 py-0.5 rounded-full truncate max-w-[140px]">
                    {entry.diff_note}
                  </span>
                )}
                <span className="text-[9px] text-gray-600 shrink-0">
                  {formatDate(entry.created_at)}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(entry.id);
                  }}
                  className="p-1 text-gray-700 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                  title="ลบ snapshot"
                >
                  <Trash2 size={10} />
                </button>
              </div>

              {isExpanded && (
                <div className="px-4 pb-3 animate-in fade-in duration-200">
                  <div className="bg-black/50 rounded-lg p-3 text-[10px] font-mono text-indigo-300 max-h-[120px] overflow-y-auto custom-scrollbar">
                    {Array.isArray(entry.snapshot) ? (
                      entry.snapshot.length > 0 ? (
                        <div className="space-y-1">
                          {entry.snapshot.map((rel, rIdx) => (
                            <div key={rIdx} className="flex items-center gap-2">
                              <span className="text-gray-500">•</span>
                              <span className="text-white font-bold">{rel.target || '?'}</span>
                              <span className="text-gray-600">→</span>
                              <span className="text-[#92AEFF]">{rel.type || '?'}</span>
                              {rel.note && <span className="text-gray-600 italic">({rel.note})</span>}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-gray-600">ไม่มีความสัมพันธ์ ณ จุดนี้</span>
                      )
                    ) : (
                      <pre className="whitespace-pre-wrap">{JSON.stringify(entry.snapshot, null, 2)}</pre>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default RelationshipTimeline;
