import React, { useState, useRef } from 'react';
import { 
  User, Search, Heart, Shield, Activity, Link as LinkIcon, 
  MapPin, Hash, Sparkles, Volume2, Fingerprint, Eye, 
  Flame, AlertTriangle, Cloud, Layers, Camera, Upload, X
} from 'lucide-react';
import { showAlert } from '../utils/dialogs';

const CharacterProfileModal = ({ initialData, onClose, onSave }) => {
  const [activeTab, setActiveTab] = useState('identity');
  const fileInputRef = useRef(null);
  
  const [formData, setFormData] = useState({
    id: initialData?.id,
    
    // Tab 1: Identity (ตัวตน)
    name: initialData?.name || '',
    aliases: initialData?.aliases || '',
    age: initialData?.age || '',
    gender: initialData?.gender || '',
    role: initialData?.role || '',
    desire: initialData?.desire || '',
    wound: initialData?.wound || '',
    avatar: initialData?.avatar || '',

    // Tab 2: Vessel (สรีระ)
    appearance: initialData?.appearance || '',
    marks: initialData?.marks || '',
    scent: initialData?.scent || '',
    voice: initialData?.voice || '',
    sensitivity: initialData?.sensitivity || '',

    // Tab 3: Shadow (มุมมืด)
    libido: initialData?.libido || 'ปกติ',
    orientation: initialData?.orientation || '',
    kinks: initialData?.kinks || [],
    limits: initialData?.limits || [],
    arousal: initialData?.arousal || '',
    defense: initialData?.defense || '',

    // Tab 4: Relationships (ความสัมพันธ์)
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

  // Handle Avatar File Upload
  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
      void showAlert({ title: 'ไฟล์ไม่รองรับ', message: 'กรุณาเลือกไฟล์รูปภาพ', type: 'warning' });
      return;
    }
    
    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      void showAlert({ title: 'ไฟล์ใหญ่เกินไป', message: 'สูงสุด 5MB', type: 'warning' });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      handleChange('avatar', reader.result);
    };
    reader.readAsDataURL(file);
  };

  const clearAvatar = () => {
    handleChange('avatar', '');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <form onSubmit={handleSubmit} className="h-full flex flex-col animate-in slide-in-from-bottom-4 duration-500">
      
      {/* TABS HEADER */}
      <div className="flex items-center gap-1 mb-6 bg-black/40 p-1 rounded-2xl border border-white/5 w-fit mx-auto">
        <button 
          type="button"
          onClick={() => setActiveTab('identity')}
          className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${activeTab === 'identity' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-gray-500 hover:text-white'}`}
        >
          <User size={12}/> ตัวตน
        </button>
        <button 
          type="button"
          onClick={() => setActiveTab('vessel')}
          className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${activeTab === 'vessel' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-gray-500 hover:text-white'}`}
        >
          <Fingerprint size={12}/> สรีระ
        </button>
        <button 
          type="button"
          onClick={() => setActiveTab('shadow')}
          className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${activeTab === 'shadow' ? 'bg-red-600 text-white shadow-lg shadow-red-500/30' : 'text-gray-500 hover:text-white'}`}
        >
          <Flame size={12}/> มุมมืด
        </button>
        <button 
          type="button"
          onClick={() => setActiveTab('relationships')}
          className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${activeTab === 'relationships' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-gray-500 hover:text-white'}`}
        >
          <LinkIcon size={12}/> สายสัมพันธ์
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar px-2">
        
        {/* TAB 1: IDENTITY (ตัวตน) */}
        {activeTab === 'identity' && (
          <div className="space-y-5 animate-in fade-in zoom-in duration-300">
             <div className="flex gap-6">
                {/* Avatar Upload */}
                <div className="w-1/3 aspect-[3/4] bg-[#050505] border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center text-gray-700 hover:border-indigo-500 hover:text-indigo-500 transition-all cursor-pointer group relative overflow-hidden"
                     onClick={() => fileInputRef.current?.click()}
                >
                   {formData.avatar ? (
                     <>
                       <img src={formData.avatar} alt="Avatar" className="w-full h-full object-cover" />
                       <button 
                         type="button"
                         onClick={(e) => { e.stopPropagation(); clearAvatar(); }}
                         className="absolute top-2 right-2 p-1.5 bg-red-600 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500"
                       >
                         <X size={12}/>
                       </button>
                     </>
                   ) : (
                     <>
                       <Upload size={32} className="mb-3 opacity-50 group-hover:opacity-100 transition-opacity"/>
                       <span className="text-[10px] font-black uppercase tracking-widest text-center px-2">คลิกเพื่ออัปโหลด<br/>รูปโปรไฟล์</span>
                     </>
                   )}
                   <input 
                      ref={fileInputRef}
                      type="file" 
                      accept="image/*"
                      className="hidden"
                      onChange={handleAvatarUpload}
                   />
                </div>

                <div className="flex-1 space-y-4">
                   <div>
                     <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em]">ชื่อจริง</label>
                     <input 
                        value={formData.name} 
                        onChange={(e) => handleChange('name', e.target.value)} 
                        className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-indigo-600 shadow-inner text-lg font-black" 
                        placeholder="ใส่ชื่อตัวละคร..."
                        required 
                      />
                   </div>
                   
                   <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em]">อายุ</label>
                        <input value={formData.age} onChange={(e) => handleChange('age', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-indigo-600 shadow-inner text-sm font-bold" placeholder="เช่น 25 ปี" />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em]">เพศ</label>
                        <input value={formData.gender} onChange={(e) => handleChange('gender', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-indigo-600 shadow-inner text-sm font-bold" placeholder="ชาย / หญิง / อื่นๆ" />
                      </div>
                   </div>

                   <div>
                      <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em]">ชื่อเล่น / ฉายา</label>
                      <input value={formData.aliases} onChange={(e) => handleChange('aliases', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-gray-300 outline-none focus:border-indigo-600 shadow-inner text-sm" placeholder='"เด็กดี", "ไอ้หนุ่ม", "เจ้าชู้"...' />
                   </div>

                   <div>
                      <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em]">บทบาท / Archetype</label>
                      <input value={formData.role} onChange={(e) => handleChange('role', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-indigo-300 outline-none focus:border-indigo-600 shadow-inner text-sm font-bold" placeholder="เช่น พระเอก, ตัวร้าย, คนรัก..." />
                   </div>
                </div>
             </div>

             <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/5">
                <div>
                   <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em] flex items-center gap-2"><Activity size={10}/> สิ่งที่ต้องการ (Goal)</label>
                   <textarea value={formData.desire} onChange={(e) => handleChange('desire', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-indigo-600 h-20 resize-none shadow-inner text-sm" placeholder="สิ่งที่ตัวละครต้องการมากที่สุด..." />
                </div>
                <div>
                   <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em] flex items-center gap-2"><AlertTriangle size={10}/> ปมในอดีต (Wound)</label>
                   <textarea value={formData.wound} onChange={(e) => handleChange('wound', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-indigo-600 h-20 resize-none shadow-inner text-sm" placeholder="บาดแผลทางใจ, จุดอ่อน..." />
                </div>
             </div>
          </div>
        )}

        {/* TAB 2: VESSEL (สรีระ) */}
        {activeTab === 'vessel' && (
          <div className="space-y-5 animate-in fade-in zoom-in duration-300">
             <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                   <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em]">รูปลักษณ์ภายนอก</label>
                   <textarea value={formData.appearance} onChange={(e) => handleChange('appearance', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-indigo-600 h-28 resize-none shadow-inner text-sm leading-relaxed" placeholder="ผมสีน้ำตาล ตาสีดำ ผิวขาว สูง 175 ซม...." />
                </div>
                
                <div>
                   <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em] flex items-center gap-2"><Search size={10}/> จุดเด่น / รอยตำหนิ</label>
                   <input value={formData.marks} onChange={(e) => handleChange('marks', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-indigo-600 shadow-inner text-sm" placeholder="รอยสัก, แผลเป็น, ไฝ..." />
                </div>
                
                <div>
                   <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em] flex items-center gap-2"><Cloud size={10}/> กลิ่นกาย</label>
                   <input value={formData.scent} onChange={(e) => handleChange('scent', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-indigo-600 shadow-inner text-sm" placeholder="กลิ่นวานิลลา, กลิ่นบุหรี่..." />
                </div>

                <div>
                   <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em] flex items-center gap-2"><Volume2 size={10}/> น้ำเสียง</label>
                   <input value={formData.voice} onChange={(e) => handleChange('voice', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-indigo-600 shadow-inner text-sm" placeholder="แหบพร่า, ทุ้มนุ่ม, ใส..." />
                </div>

                <div>
                   <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em] flex items-center gap-2"><Sparkles size={10}/> จุดสัมผัสไว</label>
                   <input value={formData.sensitivity} onChange={(e) => handleChange('sensitivity', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-indigo-600 shadow-inner text-sm" placeholder="ท้ายทอย, ใบหู, เอว..." />
                </div>
             </div>
          </div>
        )}

        {/* TAB 3: SHADOW (มุมมืด - NSFW) */}
        {activeTab === 'shadow' && (
          <div className="space-y-5 animate-in fade-in zoom-in duration-300">
             <div className="p-3 bg-red-900/10 border border-red-900/30 rounded-xl mb-4">
                <h3 className="text-red-400 text-[10px] font-black uppercase tracking-widest flex items-center gap-2 mb-1"><Flame size={12}/> อาณาเขตของอีกา (เนื้อหาผู้ใหญ่)</h3>
                <p className="text-[9px] text-red-400/60">ส่วนนี้เก็บข้อมูลเชิงลึกด้านจิตใจและความใกล้ชิด</p>
             </div>

             <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em]">ระดับความต้องการ</label>
                  <select value={formData.libido} onChange={(e) => handleChange('libido', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-red-600 shadow-inner text-sm font-bold">
                    <option>ต่ำ</option>
                    <option>ปกติ</option>
                    <option>สูง</option>
                    <option>ไม่รู้จักพอ</option>
                    <option>ไม่แน่นอน</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em]">รสนิยม / ตำแหน่ง</label>
                  <input value={formData.orientation} onChange={(e) => handleChange('orientation', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-red-600 shadow-inner text-sm" placeholder="Dom / Sub / Switch..." />
                </div>
             </div>

             <div>
                <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em]">สิ่งที่ชอบ (Kinks)</label>
                <input value={Array.isArray(formData.kinks) ? formData.kinks.join(', ') : formData.kinks} onChange={(e) => handleChange('kinks', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-pink-300 outline-none focus:border-red-600 shadow-inner text-sm" placeholder="คั่นด้วยเครื่องหมายจุลภาค..." />
             </div>

             <div>
                <label className="text-[10px] font-black text-red-500 block mb-1.5 uppercase tracking-[0.15em]">เส้นแดง (Hard Limits)</label>
                <input value={Array.isArray(formData.limits) ? formData.limits.join(', ') : formData.limits} onChange={(e) => handleChange('limits', e.target.value)} className="w-full bg-red-950/20 border border-red-900/30 rounded-xl p-3 text-red-300 outline-none focus:border-red-600 shadow-inner text-sm" placeholder="สิ่งที่ห้ามทำเด็ดขาด..." />
             </div>

             <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em]">สัญญาณเมื่อตื่นตัว</label>
                    <textarea value={formData.arousal} onChange={(e) => handleChange('arousal', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-red-600 h-20 resize-none shadow-inner text-sm" placeholder="หน้าแดง, มือสั่น, กัดปาก..." />
                 </div>
                 <div>
                    <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em] flex items-center gap-1"><Shield size={10}/> เกราะป้องกันใจ</label>
                    <textarea value={formData.defense} onChange={(e) => handleChange('defense', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-red-600 h-20 resize-none shadow-inner text-sm" placeholder="พฤติกรรมเมื่อเจ็บปวด/ตั้งรับ..." />
                 </div>
             </div>
          </div>
        )}

        {/* TAB 4: RELATIONSHIPS (ความสัมพันธ์) */}
        {activeTab === 'relationships' && (
          <div className="space-y-4 animate-in fade-in zoom-in duration-300">
             <div className="flex items-center justify-between mb-3">
               <h3 className="text-gray-400 text-[10px] font-black uppercase tracking-widest">แผนผังความสัมพันธ์</h3>
               <button type="button" className="text-[9px] bg-[#1a1a1a] px-3 py-1.5 rounded-lg text-white hover:bg-indigo-600 transition-colors">+ เพิ่มสายสัมพันธ์</button>
             </div>
             
             <div className="space-y-3">
               {(!formData.relationships || formData.relationships.length === 0) && (
                 <div className="text-center py-8 text-gray-700 text-xs italic border border-dashed border-white/10 rounded-xl">
                   ยังไม่ได้กำหนดความสัมพันธ์
                 </div>
               )}
               <textarea 
                  value={typeof formData.relationships === 'string' ? formData.relationships : JSON.stringify(formData.relationships, null, 2)}
                  onChange={(e) => handleChange('relationships', e.target.value)}
                  className="w-full bg-black border border-white/5 rounded-xl p-3 text-indigo-300 outline-none focus:border-indigo-600 min-h-[200px] resize-none shadow-inner text-xs font-mono"
                  placeholder='[{ "target": "ชื่อ", "type": "คนรัก", "note": "ซับซ้อน" }]'
               />
               <p className="text-[9px] text-gray-600 text-center">เคล็ดลับ: ใช้พื้นที่นี้ร่างความสัมพันธ์จนกว่า Graph View จะพร้อม</p>
             </div>
          </div>
        )}

      </div>

      {/* FOOTER ACTIONS */}
      <div className="mt-5 pt-5 border-t border-white/5 flex gap-3">
         <button type="button" onClick={onClose} className="flex-1 py-3 rounded-xl text-gray-500 font-bold hover:text-white hover:bg-white/5 transition-colors text-sm">ยกเลิก</button>
         <button type="submit" className="flex-[2] bg-indigo-600 text-white font-black py-3 rounded-xl shadow-xl shadow-indigo-900/20 uppercase tracking-widest hover:bg-indigo-500 transition-all text-sm flex items-center justify-center gap-2">
           <SaveIcon size={16}/> บันทึกข้อมูล
         </button>
      </div>
    </form>
  );
};

const SaveIcon = ({size}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
);

export default CharacterProfileModal;
