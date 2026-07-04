import React, { useState, useEffect, useRef } from 'react';
import { Search, X, ChevronUp, ChevronDown, Check } from 'lucide-react';

/** Helper: safely clear search highlighting */
const clearSearch = (editor) => {
  if (!editor || editor.isDestroyed) return;
  try {
    editor.commands.setSearchTerm('');
    editor.commands.setReplaceTerm('');
  } catch {
    // extension not ready yet — silently ignore
  }
};

const EditorSearchWidget = ({ editor }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [replaceTerm, setReplaceTerm] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [resultCount, setResultCount] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);

  const inputRef = useRef(null);

  // Toggle widget visibility on Ctrl+F
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;

    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setIsOpen((prev) => {
          if (prev) {
            // Closing → clear search
            clearSearch(editor);
            setSearchTerm('');
          } else {
            setTimeout(() => inputRef.current?.focus(), 50);
          }
          return !prev;
        });
      }
      
      // Close on Escape if search is open
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
        clearSearch(editor);
        setSearchTerm('');
        editor?.commands.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, editor]);

  // Sync search state with extension
  useEffect(() => {
    if (!isOpen || !editor || editor.isDestroyed) return;
    // Guard: if the extension commands are not available yet, skip
    if (typeof editor.commands.setSearchTerm !== 'function') return;

    if (searchTerm) {
      editor.commands.setSearchTerm(searchTerm);
      if (typeof editor.commands.setCaseSensitive === 'function') {
        editor.commands.setCaseSensitive(matchCase);
      }
      
      // A small timeout to let the editor update its decorations
      setTimeout(() => {
        const results = editor.storage.searchAndReplace?.results || [];
        setResultCount(results.length);
        setCurrentIndex(editor.storage.searchAndReplace?.resultIndex || 0);
      }, 50);
    } else {
      clearSearch(editor);
      setResultCount(0);
      setCurrentIndex(0);
    }
  }, [searchTerm, matchCase, isOpen, editor]);

  if (!isOpen || !editor || editor.isDestroyed) return null;

  const updateIndex = () => {
    setTimeout(() => {
      setCurrentIndex(editor?.storage.searchAndReplace?.resultIndex || 0);
      setResultCount((editor?.storage.searchAndReplace?.results || []).length);
    }, 30);
  };

  const nextMatch = () => {
    editor?.commands.nextSearchResult();
    updateIndex();
  };

  const prevMatch = () => {
    editor?.commands.previousSearchResult();
    updateIndex();
  };

  const handleReplace = () => {
    if (editor) {
      editor.commands.replace();
      updateIndex();
    }
  };

  const handleReplaceAll = () => {
    if (editor) {
      editor.commands.replaceAll();
      setTimeout(() => {
        setResultCount(0);
        setCurrentIndex(0);
      }, 50);
    }
  };

  return (
    <div className="absolute top-4 right-8 z-[100] bg-[#1a1a1a] border border-white/20 rounded-xl shadow-2xl p-3 w-80 animate-in fade-in slide-in-from-top-4 duration-200">
      <div className="flex items-center justify-between mb-3 text-white">
        <h4 className="text-[11px] font-black uppercase tracking-wider text-[#96E7F9]">Search & Replace</h4>
        <button
          onClick={() => {
            setIsOpen(false);
            clearSearch(editor);
            setSearchTerm('');
          }}
          className="text-gray-400 hover:text-white transition-colors"
        >
          <X size={14} />
        </button>
      </div>

      <div className="space-y-2">
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input 
            ref={inputRef}
            type="text" 
            placeholder="ค้นหา..."
            className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg py-1.5 pl-8 pr-16 text-xs text-white outline-none focus:border-[#96E7F9]"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (e.shiftKey) prevMatch();
                else nextMatch();
              }
            }}
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center text-[10px] text-gray-500">
            {searchTerm ? `${resultCount > 0 ? currentIndex + 1 : 0}/${resultCount}` : ''}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <input 
            type="text" 
            placeholder="แทนที่ด้วย..."
            className="flex-1 bg-[#0a0a0a] border border-white/10 rounded-lg py-1.5 px-3 text-xs text-white outline-none focus:border-[#92AEFF]"
            value={replaceTerm}
            onChange={(e) => {
              setReplaceTerm(e.target.value);
              editor?.commands.setReplaceTerm(e.target.value);
            }}
          />
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/5 mt-1">
          <button 
            onClick={() => setMatchCase(!matchCase)}
            className={`flex items-center gap-1 text-[10px] uppercase font-bold px-2 py-1 rounded transition-colors ${
              matchCase ? 'bg-[#92AEFF]/20 text-[#92AEFF]' : 'text-gray-500 hover:text-white'
            }`}
          >
            <span className="font-serif italic font-bold">Aa</span> Case
          </button>

          <div className="flex items-center gap-1">
            <button 
              onClick={handleReplaceAll}
              className="text-[10px] bg-red-500/10 text-red-400 hover:bg-red-500/20 px-2 py-1 rounded transition-colors font-bold uppercase tracking-wider disabled:opacity-30"
              title="แทนที่ทั้งหมด"
              disabled={!searchTerm || resultCount === 0}
            >
              All
            </button>
            <button 
              onClick={handleReplace}
              className="text-[10px] bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 px-2 py-1 rounded transition-colors font-bold uppercase tracking-wider disabled:opacity-30"
              title="แทนที่อันปัจจุบัน"
              disabled={!searchTerm || resultCount === 0}
            >
              <Check size={12}/>
            </button>
            <button onClick={prevMatch} className="p-1 bg-white/5 hover:bg-white/10 text-white rounded ml-1 disabled:opacity-30" disabled={!searchTerm || resultCount === 0}>
              <ChevronUp size={12} />
            </button>
            <button onClick={nextMatch} className="p-1 bg-white/5 hover:bg-white/10 text-white rounded disabled:opacity-30" disabled={!searchTerm || resultCount === 0}>
              <ChevronDown size={12} />
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default EditorSearchWidget;
