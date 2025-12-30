import React, { useState } from 'react';
import { 
  User, Search, Heart, Shield, Activity, Link as LinkIcon, 
  MapPin, Hash, Sparkles, Volume2, Fingerprint, Eye, 
  Flame, AlertTriangle, Cloud, Layers, Camera
} from 'lucide-react';

const CharacterProfileModal = ({ initialData, onClose, onSave }) => {
  const [activeTab, setActiveTab] = useState('identity');
  const [formData, setFormData] = useState({
    id: initialData?.id,
    
    // Tab 1: Identity
    name: initialData?.name || '',
    aliases: initialData?.aliases || '',
    age: initialData?.age || '',
    gender: initialData?.gender || '',
    role: initialData?.role || '',
    desire: initialData?.desire || '',
    wound: initialData?.wound || '',
    avatar: initialData?.avatar || '',

    // Tab 2: Vessel
    appearance: initialData?.appearance || '',
    marks: initialData?.marks || '',
    scent: initialData?.scent || '',
    voice: initialData?.voice || '',
    sensitivity: initialData?.sensitivity || '',

    // Tab 3: Shadow
    libido: initialData?.libido || 'Normal',
    orientation: initialData?.orientation || '',
    kinks: initialData?.kinks || [], // Array of strings (will join using comma)
    limits: initialData?.limits || [],
    arousal: initialData?.arousal || '',
    defense: initialData?.defense || '',

    // Tab 4: Relationships
    // For now simple text area or basic JSON structure can be used, 
    // but improving UI for relationships is key. We'll start with simple JSON-like list logic or specialized inputs.
    // Let's keep it simple for MVP as text for now or simple array if needed.
    relationships: initialData?.relationships || [] 
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...formData,
      kinks: Array.isArray(formData.kinks) ? formData.kinks : formData.kinks.split(',').map(s=>s.trim()).filter(Boolean),
      limits: Array.isArray(formData.limits) ? formData.limits : formData.limits.split(',').map(s=>s.trim()).filter(Boolean),
    });
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <form onSubmit={handleSubmit} className="h-full flex flex-col animate-in slide-in-from-bottom-4 duration-500">
      
      {/* TABS HEADER */}
      <div className="flex items-center gap-2 mb-8 bg-black/40 p-1.5 rounded-full border border-white/5 w-fit mx-auto">
        <button 
          type="button"
          onClick={() => setActiveTab('identity')}
          className={`px-6 py-2 rounded-full text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 ${activeTab === 'identity' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-gray-500 hover:text-white'}`}
        >
          <User size={14}/> Identity
        </button>
        <button 
          type="button"
          onClick={() => setActiveTab('vessel')}
          className={`px-6 py-2 rounded-full text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 ${activeTab === 'vessel' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-gray-500 hover:text-white'}`}
        >
          <Fingerprint size={14}/> Vessel
        </button>
        <button 
          type="button"
          onClick={() => setActiveTab('shadow')}
          className={`px-6 py-2 rounded-full text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 ${activeTab === 'shadow' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-gray-500 hover:text-white'}`}
        >
          <Flame size={14}/> Shadow
        </button>
        <button 
          type="button"
          onClick={() => setActiveTab('relationships')}
          className={`px-6 py-2 rounded-full text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 ${activeTab === 'relationships' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-gray-500 hover:text-white'}`}
        >
          <LinkIcon size={14}/> Links
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar px-2">
        
        {/* TAB 1: IDENTITY */}
        {activeTab === 'identity' && (
          <div className="space-y-6 animate-in fade-in zoom-in duration-300">
             <div className="flex gap-8">
                {/* Avatar Placeholder */}
                <div className="w-1/3 aspect-[3/4] bg-[#050505] border-2 border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center text-gray-700 hover:border-indigo-500 hover:text-indigo-500 transition-all cursor-pointer group relative overflow-hidden">
                   {formData.avatar ? (
                     <img src={formData.avatar} alt="Avatar" className="w-full h-full object-cover" />
                   ) : (
                     <>
                       <Camera size={48} className="mb-4 opacity-50 group-hover:opacity-100 transition-opacity"/>
                       <span className="text-[10px] font-black uppercase tracking-widest">Upload Avatar</span>
                     </>
                   )}
                   <input 
                      type="text" 
                      placeholder="Image URL..." 
                      className="absolute bottom-0 left-0 right-0 bg-black/80 text-[10px] text-white p-2 text-center outline-none border-t border-white/10 opacity-0 group-hover:opacity-100 transition-all"
                      value={formData.avatar}
                      onChange={(e) => handleChange('avatar', e.target.value)}
                   />
                </div>

                <div className="flex-1 space-y-6">
                   <div>
                     <label className="text-[10px] font-black text-gray-600 block mb-2 uppercase tracking-[0.2em]">True Name</label>
                     <input 
                        value={formData.name} 
                        onChange={(e) => handleChange('name', e.target.value)} 
                        className="w-full bg-black border border-white/5 rounded-2xl p-4 text-white outline-none focus:border-indigo-600 shadow-inner text-xl font-black" 
                        placeholder="Enter full name..."
                        required 
                      />
                   </div>
                   
                   <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-black text-gray-600 block mb-2 uppercase tracking-[0.2em]">Age</label>
                        <input value={formData.age} onChange={(e) => handleChange('age', e.target.value)} className="w-full bg-black border border-white/5 rounded-2xl p-4 text-white outline-none focus:border-indigo-600 shadow-inner text-sm font-bold" />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-gray-600 block mb-2 uppercase tracking-[0.2em]">Gender</label>
                        <input value={formData.gender} onChange={(e) => handleChange('gender', e.target.value)} className="w-full bg-black border border-white/5 rounded-2xl p-4 text-white outline-none focus:border-indigo-600 shadow-inner text-sm font-bold" />
                      </div>
                   </div>

                   <div>
                      <label className="text-[10px] font-black text-gray-600 block mb-2 uppercase tracking-[0.2em]">Aliases / Nicknames</label>
                      <input value={formData.aliases} onChange={(e) => handleChange('aliases', e.target.value)} className="w-full bg-black border border-white/5 rounded-2xl p-4 text-gray-300 outline-none focus:border-indigo-600 shadow-inner text-sm font-mono" placeholder='"The Kid", "Sweetheart"...' />
                   </div>
                </div>
             </div>

             <div className="grid grid-cols-2 gap-6 pt-4 border-t border-white/5">
                <div>
                   <label className="text-[10px] font-black text-gray-600 block mb-2 uppercase tracking-[0.2em] flex items-center gap-2"><Activity size={12}/> Core Desire</label>
                   <textarea value={formData.desire} onChange={(e) => handleChange('desire', e.target.value)} className="w-full bg-black border border-white/5 rounded-2xl p-4 text-white outline-none focus:border-indigo-600 h-24 resize-none shadow-inner text-sm" placeholder="What do they want most?" />
                </div>
                <div>
                   <label className="text-[10px] font-black text-gray-600 block mb-2 uppercase tracking-[0.2em] flex items-center gap-2"><AlertTriangle size={12}/> The Wound</label>
                   <textarea value={formData.wound} onChange={(e) => handleChange('wound', e.target.value)} className="w-full bg-black border border-white/5 rounded-2xl p-4 text-white outline-none focus:border-indigo-600 h-24 resize-none shadow-inner text-sm" placeholder="Past trauma or weakness..." />
                </div>
             </div>
             
             <div>
                <label className="text-[10px] font-black text-gray-600 block mb-2 uppercase tracking-[0.2em]">Archetype / Role</label>
                <input value={formData.role} onChange={(e) => handleChange('role', e.target.value)} className="w-full bg-black border border-white/5 rounded-2xl p-4 text-indigo-300 outline-none focus:border-indigo-600 shadow-inner text-sm font-bold tracking-wide" placeholder="e.g. The Reluctant Hero" />
             </div>
          </div>
        )}

        {/* TAB 2: VESSEL */}
        {activeTab === 'vessel' && (
          <div className="space-y-6 animate-in fade-in zoom-in duration-300">
             <div className="grid grid-cols-2 gap-6">
                <div className="col-span-2">
                   <label className="text-[10px] font-black text-gray-600 block mb-2 uppercase tracking-[0.2em]">Appearance Description</label>
                   <textarea value={formData.appearance} onChange={(e) => handleChange('appearance', e.target.value)} className="w-full bg-black border border-white/5 rounded-2xl p-4 text-white outline-none focus:border-indigo-600 h-32 resize-none shadow-inner text-sm leading-relaxed" placeholder="Describe their physical form..." />
                </div>
                
                <div>
                   <label className="text-[10px] font-black text-gray-600 block mb-2 uppercase tracking-[0.2em] flex items-center gap-2"><Search size={12}/> Distinguishing Marks</label>
                   <input value={formData.marks} onChange={(e) => handleChange('marks', e.target.value)} className="w-full bg-black border border-white/5 rounded-2xl p-4 text-white outline-none focus:border-indigo-600 shadow-inner text-sm" placeholder="Tattoos, scars, moles..." />
                </div>
                
                <div>
                   <label className="text-[10px] font-black text-gray-600 block mb-2 uppercase tracking-[0.2em] flex items-center gap-2"><Cloud size={12}/> Scent Profile</label>
                   <input value={formData.scent} onChange={(e) => handleChange('scent', e.target.value)} className="w-full bg-black border border-white/5 rounded-2xl p-4 text-white outline-none focus:border-indigo-600 shadow-inner text-sm" placeholder="e.g. Vanilla, Old Books, Rain..." />
                </div>

                <div>
                   <label className="text-[10px] font-black text-gray-600 block mb-2 uppercase tracking-[0.2em] flex items-center gap-2"><Volume2 size={12}/> Voice Texture</label>
                   <input value={formData.voice} onChange={(e) => handleChange('voice', e.target.value)} className="w-full bg-black border border-white/5 rounded-2xl p-4 text-white outline-none focus:border-indigo-600 shadow-inner text-sm" placeholder="e.g. Husky, Clear, Deep..." />
                </div>

                <div>
                   <label className="text-[10px] font-black text-gray-600 block mb-2 uppercase tracking-[0.2em] flex items-center gap-2"><Sparkles size={12}/> Zone of Sensitivity</label>
                   <input value={formData.sensitivity} onChange={(e) => handleChange('sensitivity', e.target.value)} className="w-full bg-black border border-white/5 rounded-2xl p-4 text-white outline-none focus:border-indigo-600 shadow-inner text-sm" placeholder="e.g. Nape, Ears, lower back..." />
                </div>
             </div>
          </div>
        )}

        {/* TAB 3: SHADOW */}
        {activeTab === 'shadow' && (
          <div className="space-y-6 animate-in fade-in zoom-in duration-300">
             <div className="p-4 bg-red-900/10 border border-red-900/30 rounded-2xl mb-6">
                <h3 className="text-red-400 text-xs font-black uppercase tracking-widest flex items-center gap-2 mb-2"><Flame size={14}/> Crow's Territory (NSFW)</h3>
                <p className="text-[10px] text-red-400/60">This section handles intimate and psychological details.</p>
             </div>

             <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="text-[10px] font-black text-gray-600 block mb-2 uppercase tracking-[0.2em]">Libido Level</label>
                  <select value={formData.libido} onChange={(e) => handleChange('libido', e.target.value)} className="w-full bg-black border border-white/5 rounded-2xl p-4 text-white outline-none focus:border-red-600 shadow-inner text-sm font-bold">
                    <option>Low</option>
                    <option>Moderate</option>
                    <option>High</option>
                    <option>Insatiable</option>
                    <option>Variable</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-600 block mb-2 uppercase tracking-[0.2em]">Orientation / Position</label>
                  <input value={formData.orientation} onChange={(e) => handleChange('orientation', e.target.value)} className="w-full bg-black border border-white/5 rounded-2xl p-4 text-white outline-none focus:border-red-600 shadow-inner text-sm" placeholder="e.g. Switch, Dom, Sub..." />
                </div>
             </div>

             <div>
                <label className="text-[10px] font-black text-gray-600 block mb-2 uppercase tracking-[0.2em]">Kinks / Fetishes (Tag Style)</label>
                <input value={Array.isArray(formData.kinks) ? formData.kinks.join(', ') : formData.kinks} onChange={(e) => handleChange('kinks', e.target.value)} className="w-full bg-black border border-white/5 rounded-2xl p-4 text-pink-300 outline-none focus:border-red-600 shadow-inner text-sm font-mono" placeholder="Comma separated..." />
             </div>

             <div>
                <label className="text-[10px] font-black text-gray-600 block mb-2 uppercase tracking-[0.2em] text-red-500">Hard Limits</label>
                <input value={Array.isArray(formData.limits) ? formData.limits.join(', ') : formData.limits} onChange={(e) => handleChange('limits', e.target.value)} className="w-full bg-red-950/20 border border-red-900/30 rounded-2xl p-4 text-red-300 outline-none focus:border-red-600 shadow-inner text-sm font-mono" placeholder="What strictly never happens..." />
             </div>

             <div className="grid grid-cols-2 gap-6">
                 <div>
                    <label className="text-[10px] font-black text-gray-600 block mb-2 uppercase tracking-[0.2em]">Arousal Indicators</label>
                    <textarea value={formData.arousal} onChange={(e) => handleChange('arousal', e.target.value)} className="w-full bg-black border border-white/5 rounded-2xl p-4 text-white outline-none focus:border-red-600 h-24 resize-none shadow-inner text-sm" placeholder="Flushed skin, trembling..." />
                 </div>
                 <div>
                    <label className="text-[10px] font-black text-gray-600 block mb-2 uppercase tracking-[0.2em]"><Shield size={12} className="inline mr-1"/> Emotional Armor</label>
                    <textarea value={formData.defense} onChange={(e) => handleChange('defense', e.target.value)} className="w-full bg-black border border-white/5 rounded-2xl p-4 text-white outline-none focus:border-red-600 h-24 resize-none shadow-inner text-sm" placeholder="Behavior when hurt/defensive..." />
                 </div>
             </div>
          </div>
        )}

        {/* TAB 4: RELATIONSHIPS */}
        {activeTab === 'relationships' && (
          <div className="space-y-6 animate-in fade-in zoom-in duration-300">
             <div className="flex items-center justify-between mb-4">
               <h3 className="text-gray-400 text-xs font-black uppercase tracking-widest">Network Blueprint</h3>
               <button type="button" className="text-[10px] bg-[#1a1a1a] px-3 py-1 rounded text-white hover:bg-white hover:text-black transition-colors">Add Link</button>
             </div>
             
             {/* Mock Relationship List for MVP */}
             <div className="space-y-3">
               {(!formData.relationships || formData.relationships.length === 0) && (
                 <div className="text-center py-10 text-gray-700 text-xs italic">
                   No relationships defined yet.
                 </div>
               )}
               {/* Note: Ideally implementation handles dynamic adding. For MVP we use a simple text area for Notes or JSON editing */}
               <textarea 
                  value={typeof formData.relationships === 'string' ? formData.relationships : JSON.stringify(formData.relationships, null, 2)}
                  onChange={(e) => {
                    // Try to keep it flexible
                    handleChange('relationships', e.target.value);
                  }}
                  className="w-full bg-black border border-white/5 rounded-2xl p-4 text-indigo-300 outline-none focus:border-indigo-600 min-h-[300px] resize-none shadow-inner text-xs font-mono"
                  placeholder="[JSON Format or Notes]&#10;[{ 'target': 'Name', 'type': 'Lover', 'note': 'Complicated' }]"
               />
               <p className="text-[10px] text-gray-600 text-center">Pro-tip: Use this space to draft the social web until the Graph View is ready.</p>
             </div>
          </div>
        )}

      </div>

      {/* FOOTER ACTIONS */}
      <div className="mt-6 pt-6 border-t border-white/5 flex gap-4">
         <button type="button" onClick={onClose} className="flex-1 py-4 rounded-xl text-gray-500 font-bold hover:text-white hover:bg-white/5 transition-colors text-sm uppercase tracking-wider">Cancel</button>
         <button type="submit" className="flex-[2] bg-indigo-600 text-white font-black py-4 rounded-xl shadow-xl shadow-indigo-900/20 uppercase tracking-widest hover:bg-indigo-500 transition-all text-sm flex items-center justify-center gap-3">
           <SaveIcon size={18}/> Update Blueprint
         </button>
      </div>
    </form>
  );
};

const SaveIcon = ({size}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
);

export default CharacterProfileModal;
