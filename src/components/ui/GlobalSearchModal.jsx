/** @format */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, X, FileText, User, MapPin, FlaskConical, Loader2, Database, Command, Tag } from 'lucide-react';
import { searchItems } from '../../utils/storageAdapter';
import { useVaultStore } from '../../stores';

/**
 * GlobalSearchModal - Full-text search across all vault items
 * Uses SQLite FTS5 when enabled, falls back to client-side filtering
 * 
 * Features:
 * - Keyboard shortcut (Ctrl+K / Cmd+K)
 * - Category filtering
 * - Debounced search (300ms)
 * - Result highlighting
 */
const GlobalSearchModal = ({ isOpen, onClose, onSelectResult }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [category, setCategory] = useState('all');
  const [selectedTag, setSelectedTag] = useState('all');
  const inputRef = useRef(null);
  const searchTimerRef = useRef(null);
  
  const dbTags = useVaultStore(state => state.dbTags || []);

  // Focus input on open
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
      setQuery('');
      setResults([]);
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Debounced search
  const performSearch = useCallback(async (searchQuery) => {
    if (!searchQuery.trim()) {
      setResults([]);
      return;
    }

    setIsLoading(true);
    try {
      // Use storage adapter which auto-switches between SQLite and JSON
      const searchResults = await searchItems(searchQuery, category === 'all' ? null : category);
      
      // Group and limit results
      let grouped = searchResults.map(item => ({
        ...item,
        _category: item._category || item._source || item.type || 'documents'
      }));
      
      // Secondary filter: Tags (Client-side)
      if (selectedTag !== 'all') {
        grouped = grouped.filter(item => {
          if (!item.tags) return false;
          // tags could be a string or array depending on SQLite parsing or JSON
          const tagsArray = Array.isArray(item.tags) 
            ? item.tags 
            : typeof item.tags === 'string' 
              ? item.tags.split(',').map(t => t.trim()) 
              : [];
          return tagsArray.includes(selectedTag);
        });
      }
      
      setResults(grouped.slice(0, 50));
      setSelectedIndex(0);
    } catch (error) {
      console.error('Search error:', error);
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  }, [category, selectedTag]);

  // Re-run search if selectedTag changes
  useEffect(() => {
    if (isOpen && query) {
      performSearch(query);
    }
  }, [selectedTag]);

  // Handle input change with debounce
  const handleInputChange = (e) => {
    const value = e.target.value;
    setQuery(value);

    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
    }

    searchTimerRef.current = setTimeout(() => {
      performSearch(value);
    }, 300);
  };

  // Keyboard navigation
  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      handleSelectResult(results[selectedIndex]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  // Handle result selection
  const handleSelectResult = (result) => {
    if (onSelectResult) {
      onSelectResult(result);
    }
    onClose();
  };

  // Get icon for result type
  const getResultIcon = (result) => {
    const category = result._category || result.type;
    switch (category) {
      case 'characters':
        return <User className="w-4 h-4 text-amber-400" />;
      case 'places':
        return <MapPin className="w-4 h-4 text-emerald-400" />;
      case 'research':
        return <FlaskConical className="w-4 h-4 text-purple-400" />;
      case 'documents':
      default:
        return <FileText className="w-4 h-4 text-blue-400" />;
    }
  };

  // Highlight matching text
  const highlightMatch = (text, searchQuery) => {
    if (!text || !searchQuery) return text;
    
    const regex = new RegExp(`(${searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, i) => 
      regex.test(part) ? (
        <mark key={i} className="bg-amber-500/30 text-amber-200 rounded px-0.5">{part}</mark>
      ) : part
    );
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-2xl bg-zinc-900 rounded-xl shadow-2xl border border-zinc-700/50 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-800">
          {isLoading ? (
            <Loader2 className="w-5 h-5 text-zinc-400 animate-spin" />
          ) : (
            <Search className="w-5 h-5 text-zinc-400" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Search documents, characters, places..."
            className="flex-1 bg-transparent border-none outline-none text-zinc-100 placeholder-zinc-500"
          />
          {query && (
            <button 
              onClick={() => { setQuery(''); setResults([]); }}
              className="p-1 hover:bg-zinc-800 rounded"
            >
              <X className="w-4 h-4 text-zinc-400" />
            </button>
          )}
          <kbd className="hidden sm:flex items-center gap-1 px-2 py-1 bg-zinc-800 rounded text-xs text-zinc-400">
            <Command className="w-3 h-3" />K
          </kbd>
        </div>

        {/* Category Filters */}
        <div className="flex items-center gap-2 px-4 py-2 border-b border-zinc-800/50">
          {[
            { id: 'all', label: 'All' },
            { id: 'documents', label: 'Documents' },
            { id: 'characters', label: 'Characters' },
            { id: 'places', label: 'Places' },
            { id: 'research', label: 'Research' },
          ].map(cat => (
            <button
              key={cat.id}
              onClick={() => { setCategory(cat.id); performSearch(query); }}
              className={`px-2 py-1 text-xs rounded transition-colors ${
                category === cat.id 
                  ? 'bg-amber-500/20 text-amber-400' 
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
              }`}
            >
              {cat.label}
            </button>
          ))}

          {/* Tag Filter Dropdown */}
          <div className="ml-auto flex items-center gap-2">
            <Tag className="w-3.5 h-3.5 text-zinc-500" />
            <select
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
              className="bg-zinc-800 text-xs text-zinc-300 border border-zinc-700/50 rounded px-2 py-1 outline-none focus:border-amber-500/50"
            >
              <option value="all">Any Tag</option>
              {dbTags.map(tag => (
                <option key={tag.id} value={tag.id}>
                  {tag.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Results List */}
        <div className="max-h-[50vh] overflow-y-auto">
          {results.length === 0 && query && !isLoading && (
            <div className="flex flex-col items-center justify-center py-12 text-zinc-500">
              <Search className="w-12 h-12 mb-4 opacity-30" />
              <p>No results found for "{query}"</p>
              <p className="text-sm mt-1">Try different keywords</p>
            </div>
          )}

          {results.length === 0 && !query && (
            <div className="flex flex-col items-center justify-center py-12 text-zinc-500">
              <Database className="w-12 h-12 mb-4 opacity-30" />
              <p>Start typing to search</p>
              <p className="text-sm mt-1">Search across all your vault items</p>
            </div>
          )}

          {results.map((result, index) => (
            <button
              key={result.id || index}
              onClick={() => handleSelectResult(result)}
              className={`w-full flex items-start gap-3 px-4 py-3 text-left transition-colors ${
                selectedIndex === index 
                  ? 'bg-zinc-800' 
                  : 'hover:bg-zinc-800/50'
              }`}
            >
              <div className="mt-0.5">
                {getResultIcon(result)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-zinc-100 truncate">
                  {highlightMatch(result.title || result.name || 'Untitled', query)}
                </div>
                {result.content && (
                  <div className="text-sm text-zinc-400 truncate mt-0.5">
                    {highlightMatch(
                      (result.content || '').replace(/<[^>]*>/g, '').slice(0, 100),
                      query
                    )}
                  </div>
                )}
                {result.synopsis && (
                  <div className="text-sm text-zinc-500 truncate mt-0.5">
                    {highlightMatch(result.synopsis.slice(0, 80), query)}
                  </div>
                )}
              </div>
              <span className="text-xs text-zinc-500 capitalize">
                {result._category || 'document'}
              </span>
            </button>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-zinc-800 text-xs text-zinc-500">
          <div className="flex items-center gap-4">
            <span>↑↓ Navigate</span>
            <span>↵ Open</span>
            <span>Esc Close</span>
          </div>
          {results.length > 0 && (
            <span>{results.length} result{results.length !== 1 ? 's' : ''}</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default GlobalSearchModal;
