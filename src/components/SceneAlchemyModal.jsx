/** @format */

import React, { useState, useEffect } from 'react';
import { 
  X, Save, FlaskConical, Palette, Eye, Users,
  Flame, Sparkles, Heart, Brain, Zap
} from 'lucide-react';

/**
 * Scene Alchemy Settings Modal
 * Controls AI prompt engineering parameters for scene export
 */
const SceneAlchemyModal = ({ 
  isOpen, 
  onClose, 
  onSave, 
  sceneData, 
  characters = [] 
}) => {
  const [settings, setSettings] = useState({
    pov: 'third',           // 'first' | 'third' | 'omniscient'
    povCharacter: '',       // Character ID for first-person POV
    toneMode: 'hybrid',     // 'gold' | 'iron' | 'hybrid'
    intensity: 3,           // 1-5 scale
    narrativeFocus: 'sensory', // 'sensory' | 'psychological' | 'action'
    internalMonologue: 'medium' // 'high' | 'medium' | 'low'
  });

  // Load existing settings from scene
  useEffect(() => {
    if (sceneData) {
      setSettings(prev => ({
        ...prev,
        pov: sceneData.pov || 'third',
        povCharacter: sceneData.povCharacter || '',
        toneMode: sceneData.toneMode || 'hybrid',
        intensity: sceneData.intensity || 3,
        narrativeFocus: sceneData.narrativeFocus || 'sensory',
        internalMonologue: sceneData.internalMonologue || 'medium'
      }));
    }
  }, [sceneData]);

  const handleChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSubmit = () => {
    onSave(settings);
    onClose();
  };

  if (!isOpen) return null;

  const toneModes = [
    { 
      id: 'gold', 
      label: 'GOLD', 
      desc: 'Poetic & Romantic', 
      icon: Sparkles,
      color: 'amber',
      example: 'หรูหรา ละมุนละไม เปรียบเทียบสวยงาม'
    },
    { 
      id: 'iron', 
      label: 'IRON', 
      desc: 'Raw & Explicit', 
      icon: Flame,
      color: 'red',
      example: 'ดิบเถื่อน หยาบโลน ตรงไปตรงมา'
    },
    { 
      id: 'hybrid', 
      label: 'HYBRID', 
      desc: 'Balanced Mix', 
      icon: Heart,
      color: 'purple',
      example: 'ผสมผสานตามบริบท'
    }
  ];

  const focusModes = [
    { id: 'sensory', label: 'Sensory', icon: Eye, desc: 'เน้นรูป รส กลิ่น เสียง สัมผัส' },
    { id: 'psychological', label: 'Psychological', icon: Brain, desc: 'เน้นความคิด อารมณ์ ความขัดแย้งภายใน' },
    { id: 'action', label: 'Action', icon: Zap, desc: 'เน้นการกระทำ ความเร็ว ความตื่นเต้น' }
  ];

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[250] flex items-center justify-center p-6 animate-in fade-in duration-200">
      <div className="bg-[#0d0d0d] border border-indigo-500/30 rounded-[2.5rem] p-8 max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-600 rounded-2xl">
              <FlaskConical size={24} className="text-white" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white">Scene Alchemy</h2>
              <p className="text-xs text-gray-500">Configure AI prompt parameters</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl text-gray-500 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Scene Title Reference */}
        {sceneData?.title && (
          <div className="bg-black/50 border border-white/5 rounded-xl p-3 mb-6">
            <span className="text-[10px] text-gray-500 uppercase tracking-widest">Editing Settings For:</span>
            <p className="text-white font-bold">{sceneData.title}</p>
          </div>
        )}

        {/* === TONE MODE === */}
        <div className="mb-6">
          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 block flex items-center gap-2">
            <Palette size={12} /> Tone Mode (ระดับภาษา)
          </label>
          <div className="grid grid-cols-3 gap-3">
            {toneModes.map(mode => {
              const IconComp = mode.icon;
              const isActive = settings.toneMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => handleChange('toneMode', mode.id)}
                  className={`p-4 rounded-2xl border transition-all text-left group ${
                    isActive 
                      ? `bg-${mode.color}-900/30 border-${mode.color}-500/50 ring-2 ring-${mode.color}-500/30` 
                      : 'bg-black border-white/10 hover:border-white/30'
                  }`}
                  style={isActive ? { 
                    backgroundColor: mode.color === 'amber' ? '#78350f20' : mode.color === 'red' ? '#7f1d1d20' : '#581c8720',
                    borderColor: mode.color === 'amber' ? '#f59e0b50' : mode.color === 'red' ? '#ef444450' : '#a855f750'
                  } : {}}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <IconComp size={16} className={isActive ? (mode.color === 'amber' ? 'text-amber-400' : mode.color === 'red' ? 'text-red-400' : 'text-purple-400') : 'text-gray-500'} />
                    <span className={`font-black text-xs ${isActive ? 'text-white' : 'text-gray-400'}`}>{mode.label}</span>
                  </div>
                  <p className={`text-[10px] ${isActive ? 'text-gray-300' : 'text-gray-600'}`}>{mode.desc}</p>
                  <p className={`text-[9px] mt-1 ${isActive ? 'text-gray-400' : 'text-gray-700'}`}>{mode.example}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* === INTENSITY SLIDER === */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
              <Flame size={12} /> Intensity Level (ความเข้ม)
            </label>
            <span className="text-white font-black">{settings.intensity}/5</span>
          </div>
          <input 
            type="range"
            min="1"
            max="5"
            step="1"
            value={settings.intensity}
            onChange={(e) => handleChange('intensity', parseInt(e.target.value))}
            className="w-full h-2 bg-black rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
          <div className="flex justify-between text-[9px] text-gray-600 mt-1 font-mono uppercase">
            <span>Mild</span>
            <span>Moderate</span>
            <span>Intense</span>
            <span>Extreme</span>
            <span>Brutal</span>
          </div>
        </div>

        {/* === POV SETTINGS === */}
        <div className="mb-6">
          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 block flex items-center gap-2">
            <Eye size={12} /> Point of View (มุมมอง)
          </label>
          <div className="grid grid-cols-3 gap-3 mb-3">
            {['first', 'third', 'omniscient'].map(pov => (
              <button
                key={pov}
                type="button"
                onClick={() => handleChange('pov', pov)}
                className={`py-3 px-4 rounded-xl border font-bold text-xs transition-all ${
                  settings.pov === pov 
                    ? 'bg-indigo-600 border-indigo-500 text-white' 
                    : 'bg-black border-white/10 text-gray-400 hover:border-white/30'
                }`}
              >
                {pov === 'first' ? 'First Person' : pov === 'third' ? 'Third Person' : 'Omniscient'}
              </button>
            ))}
          </div>
          
          {/* POV Character Selector (only for first person) */}
          {settings.pov === 'first' && (
            <div className="bg-black/50 border border-white/10 rounded-xl p-3">
              <label className="text-[9px] text-gray-500 block mb-2 flex items-center gap-2">
                <Users size={10} /> เล่าผ่านมุมมองของใคร?
              </label>
              <select
                value={settings.povCharacter}
                onChange={(e) => handleChange('povCharacter', e.target.value)}
                className="w-full bg-black border border-white/10 rounded-lg px-3 py-2 text-white text-sm outline-none focus:border-indigo-500"
              >
                <option value="">-- เลือกตัวละคร --</option>
                {characters.map(char => (
                  <option key={char.id} value={char.id}>{char.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* === NARRATIVE FOCUS === */}
        <div className="mb-6">
          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 block flex items-center gap-2">
            <Brain size={12} /> Narrative Focus (จุดเน้น)
          </label>
          <div className="grid grid-cols-3 gap-3">
            {focusModes.map(mode => {
              const IconComp = mode.icon;
              const isActive = settings.narrativeFocus === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => handleChange('narrativeFocus', mode.id)}
                  className={`p-3 rounded-xl border transition-all text-center ${
                    isActive 
                      ? 'bg-indigo-900/30 border-indigo-500/50' 
                      : 'bg-black border-white/10 hover:border-white/30'
                  }`}
                >
                  <IconComp size={18} className={`mx-auto mb-2 ${isActive ? 'text-indigo-400' : 'text-gray-500'}`} />
                  <p className={`font-bold text-xs ${isActive ? 'text-white' : 'text-gray-400'}`}>{mode.label}</p>
                  <p className={`text-[9px] mt-1 ${isActive ? 'text-gray-400' : 'text-gray-600'}`}>{mode.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* === INTERNAL MONOLOGUE === */}
        <div className="mb-8">
          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 block">
            Internal Monologue (ระดับเสียงในหัว)
          </label>
          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'low', label: 'Low', desc: 'น้อยมาก เน้น action' },
              { id: 'medium', label: 'Medium', desc: 'ปานกลาง สมดุล' },
              { id: 'high', label: 'High', desc: 'เยอะมาก เน้นจิตใจ' }
            ].map(level => (
              <button
                key={level.id}
                type="button"
                onClick={() => handleChange('internalMonologue', level.id)}
                className={`py-3 px-4 rounded-xl border transition-all ${
                  settings.internalMonologue === level.id 
                    ? 'bg-cyan-900/30 border-cyan-500/50 text-white' 
                    : 'bg-black border-white/10 text-gray-400 hover:border-white/30'
                }`}
              >
                <p className="font-bold text-xs">{level.label}</p>
                <p className="text-[9px] text-gray-500 mt-1">{level.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* === ACTIONS === */}
        <div className="flex gap-3">
          <button 
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-xl text-gray-500 font-bold hover:text-white hover:bg-white/5 transition-colors"
          >
            Cancel
          </button>
          <button 
            type="button"
            onClick={handleSubmit}
            className="flex-[2] py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            <Save size={16} /> Save Alchemy Settings
          </button>
        </div>
      </div>
    </div>
  );
};

export default SceneAlchemyModal;
