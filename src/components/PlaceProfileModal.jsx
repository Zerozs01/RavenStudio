import React, { useState, useRef } from 'react';
import { 
  MapPin, Image as ImageIcon, Layout, Box, 
  Sun, Wind, Music, Thermometer,
  Eye, AlertTriangle, PenTool, History,
  Save, X, Upload, Home
} from 'lucide-react';
import { showAlert } from '../utils/dialogs';

const PlaceProfileModal = ({ initialData, onClose, onSave }) => {
  const [activeTab, setActiveTab] = useState('structure');
  const fileInputRef = useRef(null);
  
  const [formData, setFormData] = useState({
    // Generate unique ID immediately if creating new place
    id: initialData?.id || 'place_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
    
    // Tab 1: Structure (โครงสร้างกายภาพ)
    name: initialData?.name || '',
    cover: initialData?.cover || '',
    type: initialData?.type || 'Public',
    accessibility: initialData?.accessibility || '',
    layout: initialData?.layout || initialData?.layoutNote || '',

    // Tab 2: Atmosphere (บรรยากาศ)
    lighting: initialData?.lighting || initialData?.atmosphere?.lighting || '',
    scent: initialData?.scent || initialData?.atmosphere?.scent || '',
    sound: initialData?.sound || initialData?.atmosphere?.soundscape || initialData?.atmosphere?.sound || '',
    temperature: initialData?.temperature || initialData?.atmosphere?.temperature || 'Comfortable',

    // Tab 3: Hidden Features (ความลับและอุปกรณ์)
    privacy: initialData?.privacy || initialData?.hiddenFeatures?.privacyScore || 3,
    risk: initialData?.risk || initialData?.hiddenFeatures?.riskFactor || 'None',
    props: initialData?.props || initialData?.hiddenFeatures?.props || [], 
    history: initialData?.history || initialData?.hiddenFeatures?.history || '' 
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const propsArray = Array.isArray(formData.props) 
      ? formData.props 
      : formData.props.split(',').map(s=>s.trim()).filter(Boolean);

    onSave({
      ...formData,
      layoutNote: formData.layout, // Keep layoutNote for back-compat
      atmosphere: {
        lighting: formData.lighting,
        scent: formData.scent,
        soundscape: formData.sound,
        temperature: formData.temperature
      },
      hiddenFeatures: {
        privacyScore: formData.privacy,
        riskFactor: formData.risk,
        props: propsArray,
        history: formData.history
      }
    });
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Handle Cover Image Upload
  const handleCoverUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
      void showAlert({ title: 'ไฟล์ไม่รองรับ', message: 'กรุณาเลือกไฟล์รูปภาพ', type: 'warning' });
      return;
    }
    
    if (file.size > 5 * 1024 * 1024) {
      void showAlert({ title: 'ไฟล์ใหญ่เกินไป', message: 'สูงสุด 5MB', type: 'warning' });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      handleChange('cover', reader.result);
    };
    reader.readAsDataURL(file);
  };

  const clearCover = () => {
    handleChange('cover', '');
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
          onClick={() => setActiveTab('structure')}
          className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${activeTab === 'structure' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-gray-500 hover:text-white'}`}
        >
          <Home size={12}/> โครงสร้าง
        </button>
        <button 
          type="button"
          onClick={() => setActiveTab('atmosphere')}
          className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${activeTab === 'atmosphere' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-gray-500 hover:text-white'}`}
        >
          <Wind size={12}/> บรรยากาศ
        </button>
        <button 
          type="button"
          onClick={() => setActiveTab('hidden')}
          className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${activeTab === 'hidden' ? 'bg-red-600 text-white shadow-lg shadow-red-500/30' : 'text-gray-500 hover:text-white'}`}
        >
          <Eye size={12}/> ความลับ
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar px-2">
        
        {/* TAB 1: STRUCTURE */}
        {activeTab === 'structure' && (
          <div className="space-y-5 animate-in fade-in zoom-in duration-300">
             <div className="flex gap-6">
                {/* Cover Upload */}
                <div className="w-1/3 aspect-video bg-[#050505] border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center text-gray-700 hover:border-indigo-500 hover:text-indigo-500 transition-all cursor-pointer group relative overflow-hidden"
                     onClick={() => fileInputRef.current?.click()}
                >
                   {formData.cover ? (
                     <>
                       <img src={formData.cover} alt="Cover" className="w-full h-full object-cover" />
                       <button 
                         type="button"
                         onClick={(e) => { e.stopPropagation(); clearCover(); }}
                         className="absolute top-2 right-2 p-1.5 bg-red-600 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500"
                       >
                         <X size={12}/>
                       </button>
                     </>
                   ) : (
                     <>
                       <ImageIcon size={32} className="mb-3 opacity-50 group-hover:opacity-100 transition-opacity"/>
                       <span className="text-[10px] font-black uppercase tracking-widest text-center px-2">คลิกเพื่ออัปโหลด<br/>รูปสถานที่</span>
                     </>
                   )}
                   <input 
                      ref={fileInputRef}
                      type="file" 
                      accept="image/*"
                      className="hidden"
                      onChange={handleCoverUpload}
                   />
                </div>

                <div className="flex-1 space-y-4">
                   <div>
                     <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em]">ชื่อสถานที่</label>
                     <input 
                        value={formData.name} 
                        onChange={(e) => handleChange('name', e.target.value)} 
                        className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-indigo-600 shadow-inner text-lg font-black" 
                        placeholder="ระบุชื่อสถานที่..."
                        required 
                      />
                   </div>
                   
                   <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em]">ประเภท</label>
                        <select value={formData.type} onChange={(e) => handleChange('type', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-indigo-600 shadow-inner text-sm font-bold">
                          <option value="Public">Public (สาธารณะ)</option>
                          <option value="Private">Private (ส่วนตัว)</option>
                          <option value="Secluded">Secluded (ลับตาคน)</option>
                          <option value="Forbidden">Forbidden (เขตหวงห้าม)</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em]">การเข้าถึง</label>
                        <input value={formData.accessibility} onChange={(e) => handleChange('accessibility', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-indigo-600 shadow-inner text-sm font-bold" placeholder="Keycard / ประตูลับ..." />
                      </div>
                   </div>
                </div>
             </div>

             <div className="pt-4 border-t border-white/5">
                <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em] flex items-center gap-2"><Layout size={10}/> ผังห้อง / โน้ตย่อ (Layout)</label>
                <textarea value={formData.layout} onChange={(e) => handleChange('layout', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-indigo-600 h-28 resize-none shadow-inner text-sm leading-relaxed" placeholder="ทางออกทิศเหนือ, หน้าต่างบานเกล็ด..." />
             </div>
          </div>
        )}

        {/* TAB 2: ATMOSPHERE */}
        {activeTab === 'atmosphere' && (
          <div className="space-y-5 animate-in fade-in zoom-in duration-300">
             <div className="grid grid-cols-2 gap-4">
                <div>
                   <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em] flex items-center gap-2"><Sun size={10}/> แสงไฟ (Lighting)</label>
                   <input value={formData.lighting} onChange={(e) => handleChange('lighting', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-indigo-600 shadow-inner text-sm" placeholder="Neon Red, Dim Candlelight..." />
                </div>
                
                <div>
                   <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em] flex items-center gap-2"><Wind size={10}/> กลิ่น (Scent)</label>
                   <input value={formData.scent} onChange={(e) => handleChange('scent', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-indigo-600 shadow-inner text-sm" placeholder="กลิ่นบุหรี่, กลิ่นฝน..." />
                </div>

                <div className="col-span-2">
                   <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em] flex items-center gap-2"><Music size={10}/> เสียง (Soundscape)</label>
                   <input value={formData.sound} onChange={(e) => handleChange('sound', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-indigo-600 shadow-inner text-sm" placeholder="เสียงแอร์ฮัมเบาๆ, เสียงฝนกระทบสังกะสี..." />
                </div>

                <div className="col-span-2">
                   <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em] flex items-center gap-2"><Thermometer size={10}/> อุณหภูมิ (Temperature)</label>
                   <select value={formData.temperature} onChange={(e) => handleChange('temperature', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-indigo-600 shadow-inner text-sm font-bold">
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

        {/* TAB 3: HIDDEN FEATURES (NSFW Focus) */}
        {activeTab === 'hidden' && (
          <div className="space-y-5 animate-in fade-in zoom-in duration-300">
             <div className="p-3 bg-red-900/10 border border-red-900/30 rounded-xl mb-4">
                <h3 className="text-red-400 text-[10px] font-black uppercase tracking-widest flex items-center gap-2 mb-1"><Eye size={12}/> พื้นที่ลับเฉพาะ (Hidden/NSFW)</h3>
                <p className="text-[9px] text-red-400/60">ข้อมูลส่วนนี้ใช้สำหรับสถานการณ์ที่ต้องการความเป็นส่วนตัวสูง</p>
             </div>

             <div>
                <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em] flex justify-between">
                  <span>ระดับความเป็นส่วนตัว (Privacy Score)</span>
                  <span className="text-white">{formData.privacy}/5</span>
                </label>
                <input 
                  type="range" 
                  min="1" 
                  max="5" 
                  step="1" 
                  value={formData.privacy} 
                  onChange={(e) => handleChange('privacy', parseInt(e.target.value))} 
                  className="w-full h-2 bg-black rounded-lg appearance-none cursor-pointer accent-red-600"
                />
                <div className="flex justify-between text-[9px] text-gray-600 mt-1 font-mono uppercase">
                   <span>Public</span>
                   <span>Secret</span>
                </div>
             </div>

             <div>
                <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em]">ความเสี่ยง (Risk Factor)</label>
                <select value={formData.risk} onChange={(e) => handleChange('risk', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-red-300 outline-none focus:border-red-600 shadow-inner text-sm font-bold">
                    <option value="None">None (ปลอดภัย)</option>
                    <option value="Low">Low (ต่ำ)</option>
                    <option value="High">High (ระวังโดนจับได้)</option>
                    <option value="Thrilling">Thrilling (เสี่ยงตาย)</option>
                </select>
             </div>

             <div>
                <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em]">อุปกรณ์/พร็อพ (Props)</label>
                <input value={Array.isArray(formData.props) ? formData.props.join(', ') : formData.props} onChange={(e) => handleChange('props', e.target.value)} className="w-full bg-black border border-white/5 rounded-xl p-3 text-white outline-none focus:border-red-600 shadow-inner text-sm" placeholder="กระจกเงา, โต๊ะทำงานแข็งแรง, โซ่, ฝักบัว..." />
             </div>

             <div>
                 <label className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-[0.15em] flex items-center gap-2"><History size={10}/> ประวัติ/ความทรงจำ (History)</label>
                 <textarea value={formData.history} onChange={(e) => handleChange('history', e.target.value)} className="w-full bg-black/50 border border-white/5 rounded-xl p-3 text-white outline-none focus:border-red-600 h-24 resize-none shadow-inner text-sm" placeholder="จุดที่จูบแรก, ที่ที่เคยทะเลาะกัน..." />
             </div>
          </div>
        )}

      </div>

      {/* FOOTER ACTIONS */}
      <div className="mt-5 pt-5 border-t border-white/5 flex gap-3">
         <button type="button" onClick={onClose} className="flex-1 py-3 rounded-xl text-gray-500 font-bold hover:text-white hover:bg-white/5 transition-colors text-sm">ยกเลิก</button>
         <button type="submit" className="flex-[2] bg-indigo-600 text-white font-black py-3 rounded-xl shadow-xl shadow-indigo-900/20 uppercase tracking-widest hover:bg-indigo-500 transition-all text-sm flex items-center justify-center gap-2">
           <Save size={16}/> บันทึกสถานที่
         </button>
      </div>
    </form>
  );
};

export default PlaceProfileModal;
