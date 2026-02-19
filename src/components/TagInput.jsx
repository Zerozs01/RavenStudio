import React, { useState, useRef, useEffect } from 'react';
import { Hash, X, ChevronDown, Plus, Check } from 'lucide-react';

/**
 * TagInput Component with Autocomplete
 * - Shows existing tags as suggestions when typing
 * - Creates new tag automatically if not found
 * - Syncs with global tag database
 */
export const TagInputWithAutocomplete = ({ 
  value = [], 
  onChange, 
  allTags = [], 
  onCreateTag,
  placeholder = "Add tags..." 
}) => {
  const [inputValue, setInputValue] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const inputRef = useRef(null);
  const containerRef = useRef(null);

  // Filter tags based on input
  const filteredTags = allTags.filter(tag => 
    tag.title.toLowerCase().includes(inputValue.toLowerCase()) &&
    !value.includes(tag.id)
  );

  // Check if exact match exists
  const exactMatchExists = allTags.some(tag => 
    tag.title.toLowerCase() === inputValue.toLowerCase()
  );

  // Handle keyboard navigation
  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex(prev => 
        Math.min(prev + 1, filteredTags.length - 1 + (inputValue && !exactMatchExists ? 1 : 0))
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && inputValue) {
      e.preventDefault();
      // If highlighting "Create new" option
      if (!exactMatchExists && highlightedIndex === filteredTags.length) {
        handleCreateNewTag();
      } else if (filteredTags[highlightedIndex]) {
        handleSelectTag(filteredTags[highlightedIndex]);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    } else if (e.key === 'Backspace' && !inputValue && value.length > 0) {
      // Remove last tag
      onChange(value.slice(0, -1));
    }
  };

  // Select existing tag
  const handleSelectTag = (tag) => {
    onChange([...value, tag.id]);
    setInputValue('');
    setHighlightedIndex(0);
    inputRef.current?.focus();
  };

  // Create new tag
  const handleCreateNewTag = async () => {
    if (!inputValue.trim()) return;
    
    const newTag = await onCreateTag({
      title: inputValue.trim(),
      color: '#6366f1', // Default color
      parentId: null, // Root level for quick-created tags
    });
    
    if (newTag) {
      onChange([...value, newTag.id]);
    }
    setInputValue('');
    setHighlightedIndex(0);
  };

  // Remove tag
  const handleRemoveTag = (tagId) => {
    onChange(value.filter(id => id !== tagId));
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      {/* Selected Tags + Input */}
      <div 
        className="flex flex-wrap gap-2 p-4 bg-black border border-white/10 rounded-2xl min-h-[60px] cursor-text"
        onClick={() => inputRef.current?.focus()}
      >
        {/* Selected Tags */}
        {value.map(tagId => {
          const tag = allTags.find(t => t.id === tagId);
          if (!tag) return null;
          return (
            <span 
              key={tagId}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold"
              style={{ 
                backgroundColor: (tag.color || '#6366f1') + '20',
                color: tag.color || '#6366f1',
                border: `1px solid ${tag.color || '#6366f1'}30`
              }}
            >
              <Hash size={10} />
              {tag.title}
              <button 
                onClick={(e) => { e.stopPropagation(); handleRemoveTag(tagId); }}
                className="ml-1 hover:opacity-70"
              >
                <X size={12} />
              </button>
            </span>
          );
        })}
        
        {/* Input */}
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            setIsOpen(true);
            setHighlightedIndex(0);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={value.length === 0 ? placeholder : 'Type to add more...'}
          className="flex-1 min-w-[120px] bg-transparent text-white text-sm outline-none placeholder:text-gray-600"
        />
      </div>

      {/* Dropdown */}
      {isOpen && (inputValue || filteredTags.length > 0) && (
        <div className="absolute z-50 w-full mt-2 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl overflow-hidden max-h-48 overflow-y-auto">
          {/* Show all tags when empty input */}
          {!inputValue && filteredTags.length === 0 && allTags.filter(t => !value.includes(t.id)).length > 0 && (
            allTags.filter(t => !value.includes(t.id)).map((tag, index) => (
              <button
                key={tag.id}
                onClick={() => handleSelectTag(tag)}
                className={`w-full flex items-center gap-2 px-4 py-2.5 text-left text-sm transition-colors ${
                  index === highlightedIndex ? 'bg-white/10 text-white' : 'text-gray-400 hover:bg-white/5'
                }`}
              >
                <span 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: tag.color || '#6366f1' }}
                />
                <span>{tag.title}</span>
              </button>
            ))
          )}

          {/* Existing Tags matching search */}
          {filteredTags.map((tag, index) => (
            <button
              key={tag.id}
              onClick={() => handleSelectTag(tag)}
              className={`w-full flex items-center gap-2 px-4 py-2.5 text-left text-sm transition-colors ${
                index === highlightedIndex ? 'bg-white/10 text-white' : 'text-gray-400 hover:bg-white/5'
              }`}
            >
              <span 
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: tag.color || '#6366f1' }}
              />
              <span>{tag.title}</span>
              {tag.parentId && (
                <span className="text-[9px] text-gray-600 ml-auto">
                  in {allTags.find(t => t.id === tag.parentId)?.title || 'Root'}
                </span>
              )}
            </button>
          ))}

          {/* Create New Option */}
          {inputValue && !exactMatchExists && (
            <button
              onClick={handleCreateNewTag}
              className={`w-full flex items-center gap-2 px-4 py-2.5 text-left text-sm border-t border-white/5 ${
                highlightedIndex === filteredTags.length ? 'bg-indigo-900/30 text-indigo-300' : 'text-gray-400 hover:bg-white/5'
              }`}
            >
              <Plus size={14} className="text-indigo-500" />
              <span>Create "<strong className="text-white">{inputValue}</strong>" and add to All Tags</span>
            </button>
          )}

          {/* Empty State when there's input but no matches */}
          {inputValue && filteredTags.length === 0 && exactMatchExists && (
            <div className="px-4 py-3 text-xs text-gray-600 italic text-center">
              Tag already added
            </div>
          )}
        </div>
      )}

      {/* Show available tags hint */}
      {!isOpen && value.length === 0 && allTags.length > 0 && (
        <div className="mt-2 text-[10px] text-gray-600">
          {allTags.length} tags available. Start typing to search.
        </div>
      )}
    </div>
  );
};

/**
 * RenameTagModal Component
 */
export const RenameTagModal = ({ tag, onSubmit, onClose }) => {
  const [title, setTitle] = useState(tag?.title || '');

  useEffect(() => {
    setTitle(tag?.title || '');
  }, [tag?.id, tag?.title]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (title.trim()) {
      onSubmit({ ...tag, title: title.trim() });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 animate-in slide-in-from-bottom-4">
      <div>
        <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">
          Tag Name
        </label>
        <input 
          type="text" 
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full bg-black border border-white/5 rounded-2xl p-6 text-white outline-none focus:border-purple-600 shadow-inner text-lg font-black" 
          required 
          autoFocus
        />
      </div>
      <button 
        type="submit" 
        className="w-full bg-purple-600 text-white font-black py-5 rounded-[2rem] shadow-2xl shadow-purple-900/40 uppercase tracking-widest text-lg hover:bg-purple-500 transition-all"
      >
        Rename Tag
      </button>
    </form>
  );
};

/**
 * IdeaFormModal - Add/Edit Idea with Tag Autocomplete
 */
export const IdeaFormModal = ({ 
  idea, 
  allTags, 
  onSubmit, 
  onCreateTag,
  onClose 
}) => {
  const [title, setTitle] = useState(idea?.title || '');
  const [desc, setDesc] = useState(idea?.desc || '');
  const [selectedTags, setSelectedTags] = useState(idea?.tags || []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onSubmit({
      id: idea?.id || 'idea_' + Date.now(),
      title,
      desc,
      tags: selectedTags,
      createdAt: idea?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 animate-in slide-in-from-bottom-4">
      <div>
        <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">
          Idea Title
        </label>
        <input 
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What's the concept?"
          className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-yellow-600 shadow-inner text-lg font-black" 
          required 
        />
      </div>

      <div>
        <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">
          Details / Concept
        </label>
        <textarea 
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder="Describe your idea..."
          className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-yellow-600 h-40 resize-none shadow-inner text-sm" 
        />
      </div>

      <div>
        <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">
          Tags
        </label>
        <TagInputWithAutocomplete
          value={selectedTags}
          onChange={setSelectedTags}
          allTags={allTags}
          onCreateTag={onCreateTag}
          placeholder="Search or create tags..."
        />
      </div>

      <button 
        type="submit" 
        className="w-full bg-yellow-600 text-black font-black py-5 rounded-[2.5rem] shadow-2xl uppercase tracking-widest text-lg hover:bg-yellow-500 transition-all"
      >
        Save Idea
      </button>
    </form>
  );
};

export default TagInputWithAutocomplete;
