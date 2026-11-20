/**
 * CharacterProfileModal — Character creation/editing form
 * 
 * v11.x Phase D2: Uses shared profile components.
 * - profile/useImageUpload.js — file validation + FileReader
 * - profile/ImageUploadArea.jsx — upload UI
 * - profile/ProfileTabHeader.jsx — tab switching
 * 
 * @format
 */

import React, { useState } from 'react';
import { 
  User, Search, Shield, Activity, Link as LinkIcon, 
  Sparkles, Volume2, Fingerprint, 
  Flame, AlertTriangle, Cloud, X
} from 'lucide-react';
import { useImageUpload } from './profile/useImageUpload';
import ImageUploadArea from './profile/ImageUploadArea';
import ProfileTabHeader from './profile/ProfileTabHeader';
import RelationshipTimeline from './profile/RelationshipTimeline';

const TABS = [
  { key: 'identity', label: 'ตัวตน', icon: <User size={12}/> },
  { key: 'vessel', label: 'สรีระ', icon: <Fingerprint size={12}/> },
  { key: 'shadow', label: 'มุมมืด', icon: <Flame size={12}/>, color: 'red' },
  { key: 'relationships', label: 'สายสัมพันธ์', icon: <LinkIcon size={12}/> },
];

const INPUT_CLASS = 'w-full bg-[#0d1017] border border-[#23293a] rounded-xl px-3.5 py-2 text-xs text-white placeholder-gray-500 outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/30 transition-all shadow-inner font-medium';
const LABEL_CLASS = 'text-[10px] font-mono font-bold text-indigo-300/80 block mb-1 uppercase tracking-wider flex items-center gap-1.5';

const CharacterProfileModal = ({ initialData, onClose, onSave, projectId }) => {
  const [activeTab, setActiveTab] = useState('identity');
  
  const [formData, setFormData] = useState({
    id: initialData?.id,
    name: initialData?.name || '',
    aliases: initialData?.aliases || '',
    age: initialData?.age || '',
    gender: initialData?.gender || '',
    folder: initialData?.folder || '',
    role: initialData?.role || '',
    desire: initialData?.desire || '',
    need: initialData?.need || '',
    wound: initialData?.wound || '',
    coreLie: initialData?.coreLie || '',
    coreTruth: initialData?.coreTruth || '',
    avatar: initialData?.avatar || '',
    appearance: initialData?.appearance || '',
    marks: initialData?.marks || '',
    scent: initialData?.scent || '',
    voice: initialData?.voice || '',
    sensitivity: initialData?.sensitivity || '',
    libido: initialData?.libido || 'ปกติ',
    orientation: initialData?.orientation || '',
    kinks: initialData?.kinks || [],
    limits: initialData?.limits || [],
    arousal: initialData?.arousal || '',
    defense: initialData?.defense || '',
    relationships: initialData?.relationships || [],
  });

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...formData,
      kinks: Array.isArray(formData.kinks) ? formData.kinks : formData.kinks.split(',').map(s=>s.trim()).filter(Boolean),
      limits: Array.isArray(formData.limits) ? formData.limits : formData.limits.split(',').map(s=>s.trim()).filter(Boolean),
    });
  };

  const { fileInputRef, triggerUpload, handleFileChange, clearImage } = useImageUpload({
    onUpload: (base64) => handleChange('avatar', base64),
    onClear: () => handleChange('avatar', ''),
  });

  return (
    <form onSubmit={handleSubmit} className="h-full flex flex-col animate-in slide-in-from-bottom-4 duration-500">
      
      <ProfileTabHeader tabs={TABS} activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="flex-1 overflow-y-auto custom-scrollbar px-2">
        
        {/* TAB 1: IDENTITY */}
        {activeTab === 'identity' && (
          <div className="space-y-5 animate-in fade-in zoom-in duration-300">
             <div className="flex gap-6">
                <ImageUploadArea
                  imageSrc={formData.avatar}
                  altText="Avatar"
                  uploadLabel="คลิกเพื่ออัปโหลด<br/>รูปโปรไฟล์"
                  onClickUpload={triggerUpload}
                  onClear={clearImage}
                  fileInputRef={fileInputRef}
                  onFileChange={handleFileChange}
                />

                <div className="flex-1 space-y-4">
                   <div>
                     <label className={LABEL_CLASS}>ชื่อจริง</label>
                     <input value={formData.name} onChange={(e) => handleChange('name', e.target.value)} className={`${INPUT_CLASS} text-lg font-black`} placeholder="ใส่ชื่อตัวละคร..." required />
                   </div>
                   
                   <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={LABEL_CLASS}>อายุ</label>
                        <input value={formData.age} onChange={(e) => handleChange('age', e.target.value)} className={`${INPUT_CLASS} font-bold`} placeholder="เช่น 25 ปี" />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>เพศ</label>
                        <input value={formData.gender} onChange={(e) => handleChange('gender', e.target.value)} className={`${INPUT_CLASS} font-bold`} placeholder="ชาย / หญิง / อื่นๆ" />
                      </div>
                   </div>

                   <div>
                      <label className={LABEL_CLASS}>ชื่อเล่น / ฉายา</label>
                      <input value={formData.aliases} onChange={(e) => handleChange('aliases', e.target.value)} className={`${INPUT_CLASS} text-gray-300`} placeholder='"เด็กดี", "ไอ้หนุ่ม", "เจ้าชู้"...' />
                   </div>

                   <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={LABEL_CLASS}>บทบาท / Archetype</label>
                        <input value={formData.role} onChange={(e) => handleChange('role', e.target.value)} className={`${INPUT_CLASS} text-indigo-300 font-bold`} placeholder="เช่น พระเอก, ตัวร้าย..." />
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>โฟลเดอร์ / เรื่อง</label>
                        <input value={formData.folder} onChange={(e) => handleChange('folder', e.target.value)} className={`${INPUT_CLASS} text-green-300 font-bold border-green-900/30 bg-green-900/10 focus:border-green-500`} placeholder="เช่น โปรเจกต์ลับ, จักรวาลหลัก..." />
                      </div>
                   </div>
                </div>
             </div>

             <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/5">
                <div>
                   <label className={`${LABEL_CLASS} flex items-center gap-2`}><Activity size={10}/> สิ่งที่ต้องการ (Goal)</label>
                   <textarea value={formData.desire} onChange={(e) => handleChange('desire', e.target.value)} className={`${INPUT_CLASS} h-20 resize-none`} placeholder="สิ่งที่ตัวละครต้องการมากที่สุด..." />
                </div>
                <div>
                   <label className={`${LABEL_CLASS} flex items-center gap-2`}><AlertTriangle size={10}/> ปมในอดีต (Wound)</label>
                   <textarea value={formData.wound} onChange={(e) => handleChange('wound', e.target.value)} className={`${INPUT_CLASS} h-20 resize-none`} placeholder="บาดแผลทางใจ, จุดอ่อน..." />
                </div>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                   <label className={`${LABEL_CLASS} flex items-center gap-2`}><Shield size={10}/> สิ่งที่ต้องเรียนรู้ (Need)</label>
                   <textarea value={formData.need} onChange={(e) => handleChange('need', e.target.value)} className={`${INPUT_CLASS} h-24 resize-none`} placeholder="สิ่งที่ตัวละครต้องการจริง แม้ยังไม่ยอมรับ..." />
                </div>
                <div>
                   <label className={`${LABEL_CLASS} flex items-center gap-2`}><Flame size={10}/> คำโกหกที่ยึดถือ (Core Lie)</label>
                   <textarea value={formData.coreLie} onChange={(e) => handleChange('coreLie', e.target.value)} className={`${INPUT_CLASS} h-24 resize-none`} placeholder="ความเชื่อผิดที่คุมการตัดสินใจ..." />
                </div>
                <div>
                   <label className={`${LABEL_CLASS} flex items-center gap-2`}><Sparkles size={10}/> ความจริงที่ต้องเผชิญ (Core Truth)</label>
                   <textarea value={formData.coreTruth} onChange={(e) => handleChange('coreTruth', e.target.value)} className={`${INPUT_CLASS} h-24 resize-none`} placeholder="ความจริงที่เรื่องนี้จะบังคับให้เขาเจอ..." />
                </div>
             </div>
          </div>
        )}

        {/* TAB 2: VESSEL */}
        {activeTab === 'vessel' && (
          <div className="space-y-5 animate-in fade-in zoom-in duration-300">
             <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                   <label className={LABEL_CLASS}>รูปลักษณ์ภายนอก</label>
                   <textarea value={formData.appearance} onChange={(e) => handleChange('appearance', e.target.value)} className={`${INPUT_CLASS} h-28 resize-none leading-relaxed`} placeholder="ผมสีน้ำตาล ตาสีดำ ผิวขาว สูง 175 ซม...." />
                </div>
                <div>
                   <label className={`${LABEL_CLASS} flex items-center gap-2`}><Search size={10}/> จุดเด่น / รอยตำหนิ</label>
                   <input value={formData.marks} onChange={(e) => handleChange('marks', e.target.value)} className={INPUT_CLASS} placeholder="รอยสัก, แผลเป็น, ไฝ..." />
                </div>
                <div>
                   <label className={`${LABEL_CLASS} flex items-center gap-2`}><Cloud size={10}/> กลิ่นกาย</label>
                   <input value={formData.scent} onChange={(e) => handleChange('scent', e.target.value)} className={INPUT_CLASS} placeholder="กลิ่นวานิลลา, กลิ่นบุหรี่..." />
                </div>
                <div>
                   <label className={`${LABEL_CLASS} flex items-center gap-2`}><Volume2 size={10}/> น้ำเสียง</label>
                   <input value={formData.voice} onChange={(e) => handleChange('voice', e.target.value)} className={INPUT_CLASS} placeholder="แหบพร่า, ทุ้มนุ่ม, ใส..." />
                </div>
                <div>
                   <label className={`${LABEL_CLASS} flex items-center gap-2`}><Sparkles size={10}/> จุดสัมผัสไว</label>
                   <input value={formData.sensitivity} onChange={(e) => handleChange('sensitivity', e.target.value)} className={INPUT_CLASS} placeholder="ท้ายทอย, ใบหู, เอว..." />
                </div>
             </div>
          </div>
        )}

        {/* TAB 3: SHADOW */}
        {activeTab === 'shadow' && (
          <div className="space-y-5 animate-in fade-in zoom-in duration-300">
             <div className="p-3 bg-red-900/10 border border-red-900/30 rounded-xl mb-4">
                <h3 className="text-red-400 text-[10px] font-black uppercase tracking-widest flex items-center gap-2 mb-1"><Flame size={12}/> อาณาเขตของอีกา (เนื้อหาผู้ใหญ่)</h3>
                <p className="text-[9px] text-red-400/60">ส่วนนี้เก็บข้อมูลเชิงลึกด้านจิตใจและความใกล้ชิด</p>
             </div>

             <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLASS}>ระดับความต้องการ</label>
                  <select value={formData.libido} onChange={(e) => handleChange('libido', e.target.value)} className={`${INPUT_CLASS} focus:border-red-600 font-bold`}>
                    <option>ต่ำ</option><option>ปกติ</option><option>สูง</option><option>ไม่รู้จักพอ</option><option>ไม่แน่นอน</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>รสนิยม / ตำแหน่ง</label>
                  <input value={formData.orientation} onChange={(e) => handleChange('orientation', e.target.value)} className={`${INPUT_CLASS} focus:border-red-600`} placeholder="Dom / Sub / Switch..." />
                </div>
             </div>

             <div>
                <label className={LABEL_CLASS}>สิ่งที่ชอบ (Kinks)</label>
                <input value={Array.isArray(formData.kinks) ? formData.kinks.join(', ') : formData.kinks} onChange={(e) => handleChange('kinks', e.target.value)} className={`${INPUT_CLASS} text-pink-300 focus:border-red-600`} placeholder="คั่นด้วยเครื่องหมายจุลภาค..." />
             </div>

             <div>
                <label className="text-[10px] font-black text-red-500 block mb-1.5 uppercase tracking-[0.15em]">เส้นแดง (Hard Limits)</label>
                <input value={Array.isArray(formData.limits) ? formData.limits.join(', ') : formData.limits} onChange={(e) => handleChange('limits', e.target.value)} className="w-full bg-red-950/20 border border-red-900/30 rounded-xl p-3 text-red-300 outline-none focus:border-red-600 shadow-inner text-sm" placeholder="สิ่งที่ห้ามทำเด็ดขาด..." />
             </div>

             <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className={LABEL_CLASS}>สัญญาณเมื่อตื่นตัว</label>
                    <textarea value={formData.arousal} onChange={(e) => handleChange('arousal', e.target.value)} className={`${INPUT_CLASS} focus:border-red-600 h-20 resize-none`} placeholder="หน้าแดง, มือสั่น, กัดปาก..." />
                 </div>
                 <div>
                    <label className={`${LABEL_CLASS} flex items-center gap-1`}><Shield size={10}/> เกราะป้องกันใจ</label>
                    <textarea value={formData.defense} onChange={(e) => handleChange('defense', e.target.value)} className={`${INPUT_CLASS} focus:border-red-600 h-20 resize-none`} placeholder="พฤติกรรมเมื่อเจ็บปวด/ตั้งรับ..." />
                 </div>
             </div>
          </div>
        )}

        {/* TAB 4: RELATIONSHIPS */}
        {activeTab === 'relationships' && (
          <div className="space-y-4 animate-in fade-in zoom-in duration-300">
             <div className="flex items-center justify-between mb-3">
               <h3 className="text-gray-400 text-[10px] font-black uppercase tracking-widest">แผนผังความสัมพันธ์</h3>
               <button 
                 type="button" 
                 onClick={() => {
                   let currentRels = [];
                   if (typeof formData.relationships === 'string') {
                     try {
                       currentRels = JSON.parse(formData.relationships) || [];
                     } catch (e) {
                       currentRels = [];
                     }
                   } else if (Array.isArray(formData.relationships)) {
                     currentRels = [...formData.relationships];
                   }
                   currentRels.push({ target: "ชื่อตัวละครใหม่", type: "ความสัมพันธ์", note: "", color: "gray" });
                   handleChange('relationships', JSON.stringify(currentRels, null, 2));
                 }}
                 className="text-[9px] bg-[#1a1a1a] px-3 py-1.5 rounded-lg text-white hover:bg-indigo-600 transition-colors"
               >
                 + เพิ่มสายสัมพันธ์
               </button>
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
                  className={`${INPUT_CLASS} text-indigo-300 min-h-[200px] resize-none text-xs font-mono`}
                  placeholder='[{ "target": "ชื่อ", "type": "คนรัก", "note": "ซับซ้อน" }]'
               />
               <p className="text-[9px] text-gray-600 text-center">เคล็ดลับ: ใช้พื้นที่นี้ร่างความสัมพันธ์จนกว่า Graph View จะพร้อม</p>
             </div>

              {/* Relationship Timeline per Chapter */}
              <RelationshipTimeline 
                characterId={formData.id} 
                projectId={projectId}
              />
           </div>
        )}

      </div>

      {/* FOOTER */}
      <div className="mt-5 pt-4 border-t border-[#1f2434] flex items-center justify-end gap-3">
        <button 
          type="button" 
          onClick={onClose} 
          className="px-5 py-2.5 rounded-xl text-xs font-bold text-gray-400 hover:text-white hover:bg-white/5 transition-all"
        >
          ยกเลิก
        </button>
        <button 
          type="submit" 
          className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-500 via-indigo-600 to-purple-600 px-6 py-2.5 rounded-xl text-white font-bold text-xs shadow-lg shadow-indigo-500/25 hover:brightness-110 active:scale-95 transition-all border border-indigo-400/30"
        >
          <SaveIcon size={15}/> 
          <span>บันทึกข้อมูล</span>
        </button>
      </div>
    </form>
  );
};

const SaveIcon = ({size}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
);

export default CharacterProfileModal;
