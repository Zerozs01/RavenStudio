/**
 * PlaceProfileModal — Place/location creation/editing form
 * 
 * v11.x Phase D3: Uses shared profile components.
 * - profile/useImageUpload.js — file validation + FileReader
 * - profile/ImageUploadArea.jsx — upload UI
 * - profile/ProfileTabHeader.jsx — tab switching
 * 
 * @format
 */

import React, { useState } from 'react';
import { 
  Image as ImageIcon, Layout,
  Sun, Wind, Music, Thermometer,
  Eye, History,
  Save, Home
} from 'lucide-react';
import { useImageUpload } from './profile/useImageUpload';
import ImageUploadArea from './profile/ImageUploadArea';
import ProfileTabHeader from './profile/ProfileTabHeader';

const TABS = [
  { key: 'structure', label: 'โครงสร้าง', icon: <Home size={12}/> },
  { key: 'atmosphere', label: 'บรรยากาศ', icon: <Wind size={12}/> },
  { key: 'hidden', label: 'ความลับ', icon: <Eye size={12}/>, color: 'red' },
];

const INPUT_CLASS = 'w-full bg-[#0d1017] border border-[#23293a] rounded-xl px-3.5 py-2 text-xs text-white placeholder-gray-500 outline-none focus:border-cyan-500/80 focus:ring-1 focus:ring-cyan-500/30 transition-all shadow-inner font-medium';
const LABEL_CLASS = 'text-[10px] font-mono font-bold text-cyan-300/80 block mb-1 uppercase tracking-wider flex items-center gap-1.5';

const PlaceProfileModal = ({ initialData, onClose, onSave }) => {
  const [activeTab, setActiveTab] = useState('structure');
  
  const [formData, setFormData] = useState({
    id: initialData?.id || 'place_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
    name: initialData?.name || '',
    cover: initialData?.cover || '',
    type: initialData?.type || 'Public',
    accessibility: initialData?.accessibility || '',
    layout: initialData?.layout || initialData?.layoutNote || '',
    lighting: initialData?.lighting || initialData?.atmosphere?.lighting || '',
    scent: initialData?.scent || initialData?.atmosphere?.scent || '',
    sound: initialData?.sound || initialData?.atmosphere?.soundscape || initialData?.atmosphere?.sound || '',
    temperature: initialData?.temperature || initialData?.atmosphere?.temperature || 'Comfortable',
    privacy: initialData?.privacy || initialData?.hiddenFeatures?.privacyScore || 3,
    risk: initialData?.risk || initialData?.hiddenFeatures?.riskFactor || 'None',
    props: initialData?.props || initialData?.hiddenFeatures?.props || [],
    history: initialData?.history || initialData?.hiddenFeatures?.history || '',
  });

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const propsArray = Array.isArray(formData.props) 
      ? formData.props 
      : formData.props.split(',').map(s=>s.trim()).filter(Boolean);

    onSave({
      ...formData,
      layoutNote: formData.layout,
      atmosphere: {
        lighting: formData.lighting,
        scent: formData.scent,
        soundscape: formData.sound,
        temperature: formData.temperature,
      },
      hiddenFeatures: {
        privacyScore: formData.privacy,
        riskFactor: formData.risk,
        props: propsArray,
        history: formData.history,
      },
    });
  };

  const { fileInputRef, triggerUpload, handleFileChange, clearImage } = useImageUpload({
    onUpload: (base64) => handleChange('cover', base64),
    onClear: () => handleChange('cover', ''),
  });

  return (
    <form onSubmit={handleSubmit} className="h-full flex flex-col animate-in slide-in-from-bottom-4 duration-500">
      
      <ProfileTabHeader tabs={TABS} activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="flex-1 overflow-y-auto custom-scrollbar px-2">
        
        {/* TAB 1: STRUCTURE */}
        {activeTab === 'structure' && (
          <div className="space-y-5 animate-in fade-in zoom-in duration-300">
             <div className="flex gap-6">
                <ImageUploadArea
                  imageSrc={formData.cover}
                  altText="Cover"
                  uploadLabel="คลิกเพื่ออัปโหลด<br/>รูปสถานที่"
                  aspectClass="aspect-video"
                  emptyIcon={<ImageIcon size={32} className="mb-3 opacity-50 group-hover:opacity-100 transition-opacity" />}
                  onClickUpload={triggerUpload}
                  onClear={clearImage}
                  fileInputRef={fileInputRef}
                  onFileChange={handleFileChange}
                />

                <div className="flex-1 space-y-4">
                   <div>
                     <label className={LABEL_CLASS}>ชื่อสถานที่</label>
                     <input value={formData.name} onChange={(e) => handleChange('name', e.target.value)} className={`${INPUT_CLASS} text-lg font-black`} placeholder="ระบุชื่อสถานที่..." required />
                   </div>
                   
                   <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={LABEL_CLASS}>ประเภท</label>
                        <select value={formData.type} onChange={(e) => handleChange('type', e.target.value)} className={`${INPUT_CLASS} font-bold`}>
                          <option value="Public">Public (สาธารณะ)</option>
                          <option value="Private">Private (ส่วนตัว)</option>
                          <option value="Secluded">Secluded (ลับตาคน)</option>
                          <option value="Forbidden">Forbidden (เขตหวงห้าม)</option>
                        </select>
                      </div>
                      <div>
                        <label className={LABEL_CLASS}>การเข้าถึง</label>
                        <input value={formData.accessibility} onChange={(e) => handleChange('accessibility', e.target.value)} className={`${INPUT_CLASS} font-bold`} placeholder="Keycard / ประตูลับ..." />
                      </div>
                   </div>
                </div>
             </div>

             <div className="pt-4 border-t border-white/5">
                <label className={`${LABEL_CLASS} flex items-center gap-2`}><Layout size={10}/> ผังห้อง / โน้ตย่อ (Layout)</label>
                <textarea value={formData.layout} onChange={(e) => handleChange('layout', e.target.value)} className={`${INPUT_CLASS} h-28 resize-none leading-relaxed`} placeholder="ทางออกทิศเหนือ, หน้าต่างบานเกล็ด..." />
             </div>
          </div>
        )}

        {/* TAB 2: ATMOSPHERE */}
        {activeTab === 'atmosphere' && (
          <div className="space-y-5 animate-in fade-in zoom-in duration-300">
             <div className="grid grid-cols-2 gap-4">
                <div>
                   <label className={`${LABEL_CLASS} flex items-center gap-2`}><Sun size={10}/> แสงไฟ (Lighting)</label>
                   <input value={formData.lighting} onChange={(e) => handleChange('lighting', e.target.value)} className={INPUT_CLASS} placeholder="Neon Red, Dim Candlelight..." />
                </div>
                <div>
                   <label className={`${LABEL_CLASS} flex items-center gap-2`}><Wind size={10}/> กลิ่น (Scent)</label>
                   <input value={formData.scent} onChange={(e) => handleChange('scent', e.target.value)} className={INPUT_CLASS} placeholder="กลิ่นบุหรี่, กลิ่นฝน..." />
                </div>
                <div className="col-span-2">
                   <label className={`${LABEL_CLASS} flex items-center gap-2`}><Music size={10}/> เสียง (Soundscape)</label>
                   <input value={formData.sound} onChange={(e) => handleChange('sound', e.target.value)} className={INPUT_CLASS} placeholder="เสียงแอร์ฮัมเบาๆ, เสียงฝนกระทบสังกะสี..." />
                </div>
                <div className="col-span-2">
                   <label className={`${LABEL_CLASS} flex items-center gap-2`}><Thermometer size={10}/> อุณหภูมิ (Temperature)</label>
                   <select value={formData.temperature} onChange={(e) => handleChange('temperature', e.target.value)} className={`${INPUT_CLASS} font-bold`}>
                      <option value="Freezing">Freezing (เยือกแข็ง)</option>
                      <option value="Cold">Cold (หนาวเย็น)</option>
                      <option value="Comfortable">Comfortable (สบาย)</option>
                      <option value="Humid">Humid (ชื้น)</option>
                      <option value="Stifling Heat">Stifling Heat (ร้อนอบอ้าว)</option>
                   </select>
                </div>
             </div>
          </div>
        )}

        {/* TAB 3: HIDDEN FEATURES */}
        {activeTab === 'hidden' && (
          <div className="space-y-5 animate-in fade-in zoom-in duration-300">
             <div className="p-3 bg-red-900/10 border border-red-900/30 rounded-xl mb-4">
                <h3 className="text-red-400 text-[10px] font-black uppercase tracking-widest flex items-center gap-2 mb-1"><Eye size={12}/> พื้นที่ลับเฉพาะ (Hidden/NSFW)</h3>
                <p className="text-[9px] text-red-400/60">ข้อมูลส่วนนี้ใช้สำหรับสถานการณ์ที่ต้องการความเป็นส่วนตัวสูง</p>
             </div>

             <div>
                <label className={`${LABEL_CLASS} flex justify-between`}>
                  <span>ระดับความเป็นส่วนตัว (Privacy Score)</span>
                  <span className="text-white">{formData.privacy}/5</span>
                </label>
                <input type="range" min="1" max="5" step="1" value={formData.privacy} onChange={(e) => handleChange('privacy', parseInt(e.target.value))} className="w-full h-2 bg-black rounded-lg appearance-none cursor-pointer accent-red-600" />
                <div className="flex justify-between text-[9px] text-gray-600 mt-1 font-mono uppercase">
                   <span>Public</span><span>Secret</span>
                </div>
             </div>

             <div>
                <label className={LABEL_CLASS}>ความเสี่ยง (Risk Factor)</label>
                <select value={formData.risk} onChange={(e) => handleChange('risk', e.target.value)} className={`${INPUT_CLASS} text-red-300 focus:border-red-600 font-bold`}>
                    <option value="None">None (ปลอดภัย)</option>
                    <option value="Low">Low (ต่ำ)</option>
                    <option value="High">High (ระวังโดนจับได้)</option>
                    <option value="Thrilling">Thrilling (เสี่ยงตาย)</option>
                </select>
             </div>

             <div>
                <label className={LABEL_CLASS}>อุปกรณ์/พร็อพ (Props)</label>
                <input value={Array.isArray(formData.props) ? formData.props.join(', ') : formData.props} onChange={(e) => handleChange('props', e.target.value)} className={`${INPUT_CLASS} focus:border-red-600`} placeholder="กระจกเงา, โต๊ะทำงานแข็งแรง, โซ่, ฝักบัว..." />
             </div>

             <div>
                 <label className={`${LABEL_CLASS} flex items-center gap-2`}><History size={10}/> ประวัติ/ความทรงจำ (History)</label>
                 <textarea value={formData.history} onChange={(e) => handleChange('history', e.target.value)} className={`w-full bg-black/50 border border-white/5 rounded-xl p-3 text-white outline-none focus:border-red-600 h-24 resize-none shadow-inner text-sm`} placeholder="จุดที่จูบแรก, ที่ที่เคยทะเลาะกัน..." />
             </div>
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
          className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 via-teal-500 to-emerald-600 px-6 py-2.5 rounded-xl text-gray-950 font-bold text-xs shadow-lg shadow-cyan-500/25 hover:brightness-110 active:scale-95 transition-all border border-cyan-300/30"
        >
          <Save size={15}/> 
          <span>บันทึกสถานที่</span>
        </button>
      </div>
    </form>
  );
};

export default PlaceProfileModal;
