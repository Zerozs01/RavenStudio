/**
 * ╔═══════════════════════════════════════════════════════════════════════════╗
 * ║               VOCABULARY MANAGER COMPONENT                                 ║
 * ║           Add, Edit, and Browse The Alchemist's Lexicon                   ║
 * ╚═══════════════════════════════════════════════════════════════════════════╝
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, X, Search, Filter, ChevronDown, ChevronRight,
  Flame, Sparkles, Volume2, Wind, Zap, MessageCircle, Moon, Crown,
  Save, Trash2, Edit3, Copy, Check
} from 'lucide-react';
import {
  TONE_TYPES,
  INTENSITY_LEVELS,
  CATEGORY_DEFINITIONS,
  VOCABULARY_DATABASE,
  getVocabularyByCategory,
  searchVocabulary,
  getByIntensity,
  getAutoTags
} from '../data/vocabularyData';
import { showAlert } from '../utils/dialogs';

const CUSTOM_WORDS_STORAGE_KEY = 'raven:vocabulary:custom_words';

// ═══════════════════════════════════════════════════════════════════════════
// CATEGORY ICONS MAPPING
// ═══════════════════════════════════════════════════════════════════════════

const CATEGORY_ICONS = {
  anatomy: Flame,
  sensory: Volume2,
  actions: Zap,
  dialogue: MessageCircle,
  atmosphere: Moon,
  response: Sparkles,
  power_dynamics: Crown
};

// ═══════════════════════════════════════════════════════════════════════════
// INTENSITY COLORS
// ═══════════════════════════════════════════════════════════════════════════

const INTENSITY_COLORS = {
  1: 'bg-green-500',
  2: 'bg-lime-500',
  3: 'bg-yellow-500',
  4: 'bg-orange-500',
  5: 'bg-red-500'
};

const INTENSITY_LABELS = {
  1: 'Subtle',
  2: 'Mild',
  3: 'Moderate',
  4: 'Intense',
  5: 'Extreme'
};

// ═══════════════════════════════════════════════════════════════════════════
// VOCABULARY MANAGER COMPONENT
// ═══════════════════════════════════════════════════════════════════════════

const VocabularyManager = ({ 
  isOpen, 
  onClose, 
  onInsertWord,
  initialCategory = 'actions',
  initialTone = 'gold'
}) => {
  // === STATE ===
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [activeTone, setActiveTone] = useState(initialTone);
  const [searchQuery, setSearchQuery] = useState('');
  const [maxIntensity, setMaxIntensity] = useState(5);
  const [expandedSubTypes, setExpandedSubTypes] = useState({});
  const [copiedWord, setCopiedWord] = useState(null);
  
  // Add/Edit Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingWord, setEditingWord] = useState(null);
  const [newWord, setNewWord] = useState({
    word: '',
    tone: 'gold',
    intensity: 3,
    category: 'actions',
    subType: 'gold',
    tags: []
  });
  const [customWords, setCustomWords] = useState([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(CUSTOM_WORDS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        setCustomWords(parsed);
      }
    } catch (err) {
      console.error('Failed to load custom vocabulary words', err);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(CUSTOM_WORDS_STORAGE_KEY, JSON.stringify(customWords));
    } catch (err) {
      console.error('Failed to persist custom vocabulary words', err);
    }
  }, [customWords]);

  // === COMPUTED DATA ===
  const categories = useMemo(() => Object.entries(CATEGORY_DEFINITIONS), []);
  
  const filteredVocabulary = useMemo(() => {
    if (searchQuery.trim()) {
      const builtInResults = searchVocabulary(searchQuery, {
        tone: activeTone !== 'all' ? activeTone : undefined,
        intensity: maxIntensity
      });

      const queryLower = searchQuery.toLowerCase();
      const customResults = customWords
        .filter((item) => item.word?.toLowerCase().includes(queryLower))
        .filter((item) => {
          if (maxIntensity < 5 && item.intensity > maxIntensity) return false;
          if (activeTone !== 'all') {
            const tone = item.tone || item.subType;
            if (tone !== activeTone && tone !== 'neutral' && item.subType !== activeTone) {
              return false;
            }
          }
          return true;
        })
        .map((item) => ({
          ...item,
          tone: item.tone || item.subType || 'gold'
        }));

      return [...builtInResults, ...customResults];
    }
    
    const categoryData = VOCABULARY_DATABASE[activeCategory] || {};
    const customCategoryWords = customWords.filter((item) => item.category === activeCategory);
    const customBySubType = customCategoryWords.reduce((acc, item) => {
      const subType = item.subType || item.tone || 'general';
      if (!acc[subType]) acc[subType] = [];
      acc[subType].push(item);
      return acc;
    }, {});

    const subTypes = Array.from(
      new Set([...Object.keys(categoryData), ...Object.keys(customBySubType)])
    );
    if (subTypes.length === 0) return [];
    
    let results = [];
    for (const subType of subTypes) {
      const items = [
        ...(categoryData[subType] || []),
        ...(customBySubType[subType] || []),
      ];

      const filtered = items.filter((item) => {
        if (maxIntensity < 5 && item.intensity > maxIntensity) return false;
        if (activeTone !== 'all') {
          if (item.tone && item.tone !== activeTone && item.tone !== 'neutral') return false;
          if (!item.tone && subType !== activeTone) return false;
        }
        return true;
      });
      
      results.push({
        subType,
        label: subType.charAt(0).toUpperCase() + subType.slice(1).replace('_', ' '),
        items: filtered
      });
    }
    
    return results.filter(group => group.items.length > 0);
  }, [activeCategory, activeTone, searchQuery, maxIntensity, customWords]);

  // === HANDLERS ===
  const handleWordClick = (word) => {
    if (onInsertWord) {
      onInsertWord(word);
    }
  };

  const handleCopyWord = (word, e) => {
    e.stopPropagation();
    navigator.clipboard.writeText(word);
    setCopiedWord(word);
    setTimeout(() => setCopiedWord(null), 1500);
  };

  const toggleSubType = (subType) => {
    setExpandedSubTypes(prev => ({
      ...prev,
      [subType]: !prev[subType]
    }));
  };

  const handleAddNew = () => {
    setEditingWord(null);
    setNewWord({
      word: '',
      tone: activeTone === 'all' ? 'gold' : activeTone,
      intensity: 3,
      category: activeCategory,
      subType: activeTone === 'all' ? 'gold' : activeTone,
      tags: []
    });
    setIsAddModalOpen(true);
  };

  const handleSaveWord = async () => {
    const cleanedWord = newWord.word.trim();
    if (!cleanedWord) return;

    const now = new Date().toISOString();
    const normalizedWord = {
      ...newWord,
      id: editingWord?.id || `custom_vocab_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      word: cleanedWord,
      tags: Array.isArray(newWord.tags)
        ? newWord.tags.map((tag) => String(tag).trim()).filter(Boolean)
        : [],
      intensity: Number(newWord.intensity) || 3,
      source: 'custom',
      createdAt: editingWord?.createdAt || now,
      updatedAt: now,
    };

    setCustomWords((prev) => {
      if (editingWord?.id) {
        return prev.map((item) => (item.id === editingWord.id ? normalizedWord : item));
      }
      return [normalizedWord, ...prev];
    });

    setIsAddModalOpen(false);
    setEditingWord(null);
    await showAlert({
      title: 'Lexicon Updated',
      message: `"${cleanedWord}" has been saved to your custom vocabulary.`,
      type: 'info',
    });
  };

  // === RENDER ===
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#0d0d0d] border border-white/10 rounded-2xl shadow-2xl w-[900px] max-h-[85vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-gradient-to-r from-indigo-900/20 to-purple-900/20">
          <div>
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Sparkles size={20} className="text-amber-400" />
              The Alchemist's Lexicon
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">คลังคำศัพท์สำหรับนักเขียน</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleAddNew}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-colors"
            >
              <Plus size={14} />
              Add New
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/5 rounded-lg transition-colors"
            >
              <X size={18} className="text-gray-400" />
            </button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-4 px-6 py-3 border-b border-white/5 bg-black/30">
          {/* Search */}
          <div className="relative flex-1 max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              placeholder="ค้นหาคำศัพท์..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-black/50 border border-white/10 rounded-lg text-xs text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Tone Selector */}
          <div className="flex items-center gap-1 bg-black/30 rounded-lg p-1">
            {[
              { id: 'gold', label: 'Gold', color: 'text-amber-400 bg-amber-900/30' },
              { id: 'iron', label: 'Iron', color: 'text-red-400 bg-red-900/30' },
              { id: 'all', label: 'All', color: 'text-gray-400 bg-gray-800/50' }
            ].map(tone => (
              <button
                key={tone.id}
                onClick={() => setActiveTone(tone.id)}
                className={`px-3 py-1.5 text-[10px] font-bold rounded-md transition-all ${
                  activeTone === tone.id 
                    ? tone.color + ' ring-1 ring-white/20' 
                    : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                {tone.label}
              </button>
            ))}
          </div>

          {/* Intensity Filter */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-gray-500 uppercase font-bold">Max Intensity:</span>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map(level => (
                <button
                  key={level}
                  onClick={() => setMaxIntensity(level)}
                  className={`w-6 h-6 rounded-full text-[10px] font-bold transition-all ${
                    level <= maxIntensity 
                      ? `${INTENSITY_COLORS[level]} text-white` 
                      : 'bg-gray-800 text-gray-600'
                  }`}
                  title={INTENSITY_LABELS[level]}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar - Categories */}
          <div className="w-48 border-r border-white/5 overflow-y-auto custom-scrollbar bg-black/20">
            <div className="p-2 space-y-0.5">
              {categories.map(([key, cat]) => {
                const Icon = CATEGORY_ICONS[cat.id] || Sparkles;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-left transition-all ${
                      activeCategory === cat.id
                        ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                        : 'text-gray-400 hover:bg-white/5 hover:text-white border border-transparent'
                    }`}
                  >
                    <span className="text-lg">{cat.icon}</span>
                    <div>
                      <div className="text-xs font-bold">{cat.label}</div>
                      <div className="text-[9px] text-gray-600 line-clamp-1">{cat.description}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Vocabulary Grid */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
            {searchQuery && filteredVocabulary.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-500">
                <Search size={40} className="mb-3 opacity-30" />
                <p className="text-sm">ไม่พบคำศัพท์ที่ค้นหา</p>
              </div>
            ) : searchQuery ? (
              // Search Results
              <div className="space-y-2">
                <h3 className="text-xs text-gray-500 uppercase font-bold mb-3">
                  ผลการค้นหา ({filteredVocabulary.length} รายการ)
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {filteredVocabulary.map((item, idx) => (
                    <VocabWordCard
                      key={idx}
                      item={item}
                      onInsert={() => handleWordClick(item.word)}
                      onCopy={(e) => handleCopyWord(item.word, e)}
                      isCopied={copiedWord === item.word}
                    />
                  ))}
                </div>
              </div>
            ) : (
              // Category View
              <div className="space-y-4">
                {filteredVocabulary.map((group) => (
                  <div key={group.subType} className="bg-black/20 rounded-xl border border-white/5 overflow-hidden">
                    <button
                      onClick={() => toggleSubType(group.subType)}
                      className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/5 transition-colors"
                    >
                      <span className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                        {group.label} ({group.items.length})
                      </span>
                      {expandedSubTypes[group.subType] === false ? (
                        <ChevronRight size={14} className="text-gray-500" />
                      ) : (
                        <ChevronDown size={14} className="text-gray-500" />
                      )}
                    </button>
                    
                    {expandedSubTypes[group.subType] !== false && (
                      <div className="px-3 pb-3">
                        <div className="flex flex-wrap gap-2">
                          {group.items.map((item, idx) => (
                            <VocabWordCard
                              key={idx}
                              item={item}
                              compact
                              onInsert={() => handleWordClick(item.word)}
                              onCopy={(e) => handleCopyWord(item.word, e)}
                              isCopied={copiedWord === item.word}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-white/5 bg-black/30 flex items-center justify-between">
          <p className="text-[10px] text-gray-600">
            คลิกที่คำเพื่อแทรกลงในเอกสาร • คลิกขวาเพื่อคัดลอก
          </p>
          <div className="flex items-center gap-4 text-[10px] text-gray-500">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span> Gold (สละสลวย)
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-red-500"></span> Iron (ดิบเถื่อน)
            </span>
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {isAddModalOpen && (
        <AddWordModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          word={newWord}
          onChange={setNewWord}
          onSave={handleSaveWord}
          isEditing={!!editingWord}
        />
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
// VOCABULARY WORD CARD COMPONENT
// ═══════════════════════════════════════════════════════════════════════════

const VocabWordCard = ({ item, compact = false, onInsert, onCopy, isCopied }) => {
  const toneColor = item.tone === 'iron' || item.subType === 'iron' 
    ? 'border-red-500/30 bg-red-900/10' 
    : item.tone === 'gold' || item.subType === 'gold'
    ? 'border-amber-500/30 bg-amber-900/10'
    : 'border-white/10 bg-white/5';

  if (compact) {
    return (
      <button
        onClick={onInsert}
        onContextMenu={(e) => { e.preventDefault(); onCopy(e); }}
        className={`group relative px-3 py-1.5 rounded-lg border text-xs font-medium transition-all hover:scale-105 ${toneColor} ${
          item.intensity >= 4 ? 'text-red-300' : 'text-gray-300'
        }`}
        title={`Intensity: ${item.intensity} | Tags: ${(item.tags || []).join(', ')}`}
      >
        {item.word}
        <span className={`absolute -top-1 -right-1 w-3 h-3 rounded-full text-[7px] font-bold flex items-center justify-center ${INTENSITY_COLORS[item.intensity]} text-white`}>
          {item.intensity}
        </span>
        {isCopied && (
          <span className="absolute inset-0 flex items-center justify-center bg-green-600 rounded-lg text-white text-[10px]">
            <Check size={12} />
          </span>
        )}
      </button>
    );
  }

  return (
    <div
      onClick={onInsert}
      onContextMenu={(e) => { e.preventDefault(); onCopy(e); }}
      className={`group p-3 rounded-xl border cursor-pointer transition-all hover:scale-[1.02] ${toneColor}`}
    >
      <div className="flex items-start justify-between mb-1">
        <span className={`text-sm font-bold ${item.intensity >= 4 ? 'text-red-300' : 'text-white'}`}>
          {item.word}
        </span>
        <span className={`w-5 h-5 rounded-full text-[9px] font-bold flex items-center justify-center ${INTENSITY_COLORS[item.intensity]} text-white`}>
          {item.intensity}
        </span>
      </div>
      <div className="flex flex-wrap gap-1 mt-2">
        {(item.tags || []).slice(0, 3).map((tag, i) => (
          <span key={i} className="px-1.5 py-0.5 bg-black/30 rounded text-[8px] text-gray-500">
            #{tag}
          </span>
        ))}
      </div>
      {isCopied && (
        <div className="absolute inset-0 flex items-center justify-center bg-green-600/90 rounded-xl text-white text-xs">
          <Check size={16} className="mr-1" /> Copied!
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
// ADD WORD MODAL COMPONENT
// ═══════════════════════════════════════════════════════════════════════════

const AddWordModal = ({ isOpen, onClose, word, onChange, onSave, isEditing }) => {
  const [tagInput, setTagInput] = useState('');

  const handleAddTag = () => {
    if (tagInput.trim() && !word.tags.includes(tagInput.trim())) {
      onChange({ ...word, tags: [...word.tags, tagInput.trim()] });
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    onChange({ ...word, tags: word.tags.filter(t => t !== tagToRemove) });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70">
      <div className="bg-[#111] border border-white/10 rounded-2xl shadow-2xl w-[480px] overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            {isEditing ? <Edit3 size={16} /> : <Plus size={16} />}
            {isEditing ? 'Edit Word' : 'Add New Word'}
          </h3>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded">
            <X size={16} className="text-gray-400" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Word Input */}
          <div>
            <label className="text-[10px] text-gray-500 uppercase font-bold mb-1.5 block">Word/Phrase</label>
            <input
              type="text"
              value={word.word}
              onChange={(e) => onChange({ ...word, word: e.target.value })}
              placeholder="Enter vocabulary word..."
              className="w-full px-4 py-2.5 bg-black/50 border border-white/10 rounded-lg text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Tone Selector */}
          <div>
            <label className="text-[10px] text-gray-500 uppercase font-bold mb-1.5 block">Tone</label>
            <div className="flex gap-2">
              {[
                { id: 'gold', label: 'Gold (สละสลวย)', color: 'bg-amber-600' },
                { id: 'iron', label: 'Iron (ดิบเถื่อน)', color: 'bg-red-600' },
                { id: 'neutral', label: 'Neutral', color: 'bg-gray-600' }
              ].map(tone => (
                <button
                  key={tone.id}
                  onClick={() => onChange({ ...word, tone: tone.id })}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                    word.tone === tone.id 
                      ? `${tone.color} text-white ring-2 ring-white/30`
                      : 'bg-black/30 text-gray-400 hover:bg-white/5'
                  }`}
                >
                  {tone.label}
                </button>
              ))}
            </div>
          </div>

          {/* Intensity Slider */}
          <div>
            <label className="text-[10px] text-gray-500 uppercase font-bold mb-1.5 block">
              Intensity: <span className={`${INTENSITY_COLORS[word.intensity].replace('bg-', 'text-')}`}>{word.intensity} ({INTENSITY_LABELS[word.intensity]})</span>
            </label>
            <input
              type="range"
              min="1"
              max="5"
              value={word.intensity}
              onChange={(e) => onChange({ ...word, intensity: parseInt(e.target.value) })}
              className="w-full h-2 rounded-full appearance-none cursor-pointer"
              style={{
                background: `linear-gradient(to right, #22c55e, #84cc16, #eab308, #f97316, #ef4444)`
              }}
            />
            <div className="flex justify-between text-[9px] text-gray-600 mt-1">
              <span>Subtle</span>
              <span>Extreme</span>
            </div>
          </div>

          {/* Category & SubType */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] text-gray-500 uppercase font-bold mb-1.5 block">Category</label>
              <select
                value={word.category}
                onChange={(e) => onChange({ ...word, category: e.target.value })}
                className="w-full px-3 py-2 bg-black/50 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                {Object.entries(CATEGORY_DEFINITIONS).map(([key, cat]) => (
                  <option key={cat.id} value={cat.id}>{cat.icon} {cat.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-gray-500 uppercase font-bold mb-1.5 block">Sub-Type</label>
              <select
                value={word.subType}
                onChange={(e) => onChange({ ...word, subType: e.target.value })}
                className="w-full px-3 py-2 bg-black/50 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-indigo-500"
              >
                {CATEGORY_DEFINITIONS[word.category?.toUpperCase()]?.subTypes?.map(st => (
                  <option key={st} value={st}>{st}</option>
                )) || <option value="general">General</option>}
              </select>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="text-[10px] text-gray-500 uppercase font-bold mb-1.5 block">Tags</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
                placeholder="Add tag..."
                className="flex-1 px-3 py-2 bg-black/50 border border-white/10 rounded-lg text-xs text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={handleAddTag}
                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {word.tags.map((tag, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-600/20 text-indigo-300 rounded text-[10px]"
                >
                  #{tag}
                  <button onClick={() => handleRemoveTag(tag)} className="hover:text-red-400">
                    <X size={10} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-white/10 bg-black/20">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs text-gray-400 hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onSave}
            disabled={!word.word.trim()}
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-700 disabled:text-gray-500 text-white text-xs font-bold rounded-lg transition-colors"
          >
            <Save size={14} />
            {isEditing ? 'Update' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default VocabularyManager;
