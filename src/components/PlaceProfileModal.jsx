/**
 * PlaceProfileModal — Place/location creation/editing form
 *
 * Upgraded with:
 * - Spacious layout for max-w-5xl popup
 * - Drag & Drop image upload from File Explorer and Pinterest/Web with auto-download
 * - Dedicated Blueprint & Multi-angle Gallery tab
 * - Image category classification (Blueprint, Exterior, Interior, Angle)
 * - Caption editing, Set as Cover, and Fullscreen Lightbox
 *
 * @format
 */

import React, { useState, useRef, useMemo } from 'react';
import {
  Image as ImageIcon,
  Layout,
  Sun,
  Wind,
  Music,
  Thermometer,
  Eye,
  History,
  Save,
  Home,
  Upload,
  X,
  Star,
  Trash2,
  ZoomIn,
  Map,
  Loader2,
  Sparkles,
  Layers,
  Check,
} from 'lucide-react';
import { useImageUpload } from './profile/useImageUpload';
import ImageUploadArea from './profile/ImageUploadArea';
import ProfileTabHeader from './profile/ProfileTabHeader';
import { getIpcRenderer } from '../utils/electronBridge';
import {
  processDroppedImages,
  fileToDataUrl,
} from '../utils/clipboardImageHelper';

const TABS = [
  { key: 'structure', label: 'โครงสร้าง & ข้อมูลหลัก', icon: <Home size={13} /> },
  { key: 'gallery', label: 'แผนผัง & ภาพมุมมอง (Gallery)', icon: <Layout size={13} /> },
  { key: 'atmosphere', label: 'บรรยากาศ & สัมผัส', icon: <Wind size={13} /> },
  { key: 'hidden', label: 'พื้นที่ลับเฉพาะ', icon: <Eye size={13} />, color: 'red' },
];

const GALLERY_CATEGORIES = [
  { key: 'blueprint', label: '🗺️ แผนผัง / ผังห้อง (Blueprint)' },
  { key: 'exterior', label: '🏢 มุมมองภายนอก (Exterior)' },
  { key: 'interior', label: '🚪 มุมมองภายใน (Interior)' },
  { key: 'angle', label: '🔍 จุดสำคัญ / มุมมองพิเศษ (Angle)' },
  { key: 'reference', label: '🎨 ภาพอ้างอิง / Mood' },
];

const INPUT_CLASS =
  'w-full bg-[#0d1017] border border-[#23293a] rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-500 outline-none focus:border-cyan-500/80 focus:ring-1 focus:ring-cyan-500/30 transition-all shadow-inner font-medium';
const LABEL_CLASS =
  'text-[10px] font-mono font-bold text-cyan-300/80 block mb-1.5 uppercase tracking-wider flex items-center gap-1.5';

const PlaceProfileModal = ({ initialData, onClose, onSave }) => {
  const ipcRenderer = useMemo(() => getIpcRenderer(), []);
  const [activeTab, setActiveTab] = useState('structure');
  const [isDownloadingCover, setIsDownloadingCover] = useState(false);
  const [isDownloadingGallery, setIsDownloadingGallery] = useState(false);
  const [isGalleryDragOver, setIsGalleryDragOver] = useState(false);
  const [activeGalleryFilter, setActiveGalleryFilter] = useState('all');
  const [previewImage, setPreviewImage] = useState(null);

  const galleryFileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    id:
      initialData?.id ||
      'place_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
    name: initialData?.name || '',
    cover: initialData?.cover || '',
    type: initialData?.type || 'Public',
    accessibility: initialData?.accessibility || '',
    layout: initialData?.layout || initialData?.layoutNote || '',
    gallery: Array.isArray(initialData?.gallery) ? initialData.gallery : [],
    lighting: initialData?.lighting || initialData?.atmosphere?.lighting || '',
    scent: initialData?.scent || initialData?.atmosphere?.scent || '',
    sound:
      initialData?.sound ||
      initialData?.atmosphere?.soundscape ||
      initialData?.atmosphere?.sound ||
      '',
    temperature:
      initialData?.temperature ||
      initialData?.atmosphere?.temperature ||
      'Comfortable',
    privacy:
      initialData?.privacy || initialData?.hiddenFeatures?.privacyScore || 3,
    risk: initialData?.risk || initialData?.hiddenFeatures?.riskFactor || 'None',
    props: initialData?.props || initialData?.hiddenFeatures?.props || [],
    history: initialData?.history || initialData?.hiddenFeatures?.history || '',
  });

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Helper to add an image to gallery if not present
  const addImageToGallery = (url, category = 'angle', caption = '') => {
    if (!url) return;
    setFormData((prev) => {
      const exists = prev.gallery.some((item) => item.url === url);
      if (exists) return prev;
      const newItem = {
        id: 'img_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7),
        url,
        caption: caption || '',
        category: category || 'angle',
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        gallery: [newItem, ...prev.gallery],
      };
    });
  };

  // Handler for dropping an image on Cover area (File Explorer or Pinterest)
  const handleCoverDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDownloadingCover(true);
    try {
      const results = await processDroppedImages(e, ipcRenderer, {
        targetFolder: 'places',
      });
      const valid = results.find((r) => r && r.success && r.url);
      if (valid) {
        handleChange('cover', valid.url);
        addImageToGallery(valid.url, 'angle', valid.name || formData.name || '');
      }
    } catch (err) {
      console.error('Error processing cover drop:', err);
    } finally {
      setIsDownloadingCover(false);
    }
  };

  // Handler for dropping images on the Gallery area
  const handleGalleryDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsGalleryDragOver(false);
    setIsDownloadingGallery(true);

    try {
      const results = await processDroppedImages(e, ipcRenderer, {
        targetFolder: 'places',
      });
      const validItems = results.filter((r) => r && r.success && r.url);

      if (validItems.length > 0) {
        setFormData((prev) => {
          const newGalleryItems = validItems.map((item, idx) => ({
            id: 'img_' + Date.now() + '_' + idx + '_' + Math.random().toString(36).substr(2, 6),
            url: item.url,
            caption: item.name ? item.name.replace(/\.[^/.]+$/, '') : '',
            category: 'angle',
            createdAt: new Date().toISOString(),
          }));

          // If no cover is set, auto-set the first image as cover
          const newCover = prev.cover || validItems[0].url;

          return {
            ...prev,
            cover: newCover,
            gallery: [...newGalleryItems, ...prev.gallery],
          };
        });
      }
    } catch (err) {
      console.error('Error dropping to gallery:', err);
    } finally {
      setIsDownloadingGallery(false);
    }
  };

  // File input change for multiple gallery uploads
  const handleGalleryFileInput = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setIsDownloadingGallery(true);

    try {
      const newItems = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        let url = '';
        if (ipcRenderer && typeof ipcRenderer.invoke === 'function') {
          try {
            const res = await ipcRenderer.invoke('vault:savePastedImage', {
              dataUrl: await fileToDataUrl(file),
              targetFolder: 'places',
              filename: file.name,
            });
            if (res?.success && res.filename) {
              url = `vault://research/places/${res.filename}`;
            }
          } catch {
            url = await fileToDataUrl(file);
          }
        } else {
          url = await fileToDataUrl(file);
        }

        if (url) {
          newItems.push({
            id: 'img_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7),
            url,
            caption: file.name ? file.name.replace(/\.[^/.]+$/, '') : '',
            category: 'angle',
            createdAt: new Date().toISOString(),
          });
        }
      }

      if (newItems.length > 0) {
        setFormData((prev) => ({
          ...prev,
          cover: prev.cover || newItems[0].url,
          gallery: [...newItems, ...prev.gallery],
        }));
      }
    } catch (err) {
      console.error('Gallery file upload error:', err);
    } finally {
      setIsDownloadingGallery(false);
      if (galleryFileInputRef.current) {
        galleryFileInputRef.current.value = '';
      }
    }
  };

  const handleUpdateGalleryItem = (id, field, value) => {
    setFormData((prev) => ({
      ...prev,
      gallery: prev.gallery.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    }));
  };

  const handleDeleteGalleryItem = (id) => {
    setFormData((prev) => {
      const remaining = prev.gallery.filter((item) => item.id !== id);
      // If deleted item was cover, fall back to next item or empty
      let newCover = prev.cover;
      const deletedItem = prev.gallery.find((item) => item.id === id);
      if (deletedItem && deletedItem.url === prev.cover) {
        newCover = remaining.length > 0 ? remaining[0].url : '';
      }
      return {
        ...prev,
        cover: newCover,
        gallery: remaining,
      };
    });
  };

  const handleSetAsCover = (url) => {
    handleChange('cover', url);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const propsArray = Array.isArray(formData.props)
      ? formData.props
      : formData.props.split(',').map((s) => s.trim()).filter(Boolean);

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
    onUpload: (base64) => {
      handleChange('cover', base64);
      addImageToGallery(base64, 'angle', formData.name || '');
    },
    onClear: () => handleChange('cover', ''),
  });

  const filteredGallery = useMemo(() => {
    if (activeGalleryFilter === 'all') return formData.gallery;
    return formData.gallery.filter((item) => item.category === activeGalleryFilter);
  }, [formData.gallery, activeGalleryFilter]);

  return (
    <form
      onSubmit={handleSubmit}
      className="h-full flex flex-col animate-in slide-in-from-bottom-4 duration-300"
    >
      <ProfileTabHeader
        tabs={TABS}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <div className="flex-1 overflow-y-auto custom-scrollbar px-2 py-1 space-y-6">
        {/* TAB 1: STRUCTURE */}
        {activeTab === 'structure' && (
          <div className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Cover Drop Zone */}
              <div className="lg:col-span-4 flex flex-col space-y-2">
                <label className={LABEL_CLASS}>
                  <ImageIcon size={12} /> รูปภาพปกสถานที่
                </label>
                <ImageUploadArea
                  imageSrc={formData.cover}
                  altText="Cover"
                  uploadLabel="คลิกเพื่ออัปโหลด<br/><span class='text-[9px] text-cyan-400 font-normal'>หรือลากจาก File Explorer / Pinterest</span>"
                  aspectClass="aspect-video"
                  className="w-full"
                  emptyIcon={
                    <ImageIcon
                      size={36}
                      className="mb-3 opacity-50 group-hover:opacity-100 transition-opacity text-cyan-400"
                    />
                  }
                  onClickUpload={triggerUpload}
                  onClear={clearImage}
                  fileInputRef={fileInputRef}
                  onFileChange={handleFileChange}
                  onDrop={handleCoverDrop}
                  isLoading={isDownloadingCover}
                  loadingText="กำลังดาวน์โหลดรูปจาก Pinterest..."
                />
                <p className="text-[10px] text-gray-400 leading-normal">
                  💡 ลากภาพจาก Pinterest หรือเบราว์เซอร์มาวาง ระบบจะดาวน์โหลดความละเอียดสูงให้ทันที
                </p>
              </div>

              {/* Main Attributes */}
              <div className="lg:col-span-8 space-y-4">
                <div>
                  <label className={LABEL_CLASS}>ชื่อสถานที่</label>
                  <input
                    value={formData.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    className={`${INPUT_CLASS} text-base font-black`}
                    placeholder="ระบุชื่อสถานที่ เช่น BTS คูคต, ซอยโลกดีย์..."
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={LABEL_CLASS}>ประเภทสถานที่</label>
                    <select
                      value={formData.type}
                      onChange={(e) => handleChange('type', e.target.value)}
                      className={`${INPUT_CLASS} font-bold`}
                    >
                      <option value="Public">Public (สาธารณะ)</option>
                      <option value="Private">Private (ส่วนตัว)</option>
                      <option value="Secluded">Secluded (ลับตาคน)</option>
                      <option value="Forbidden">Forbidden (เขตหวงห้าม)</option>
                      <option value="Transit">Transit (จุดผ่าน/สถานีขนส่ง)</option>
                      <option value="Commercial">Commercial (ห้าง/ร้านค้า)</option>
                      <option value="Residential">Residential (ที่พักอาศัย)</option>
                    </select>
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>การเข้าถึง (Accessibility)</label>
                    <input
                      value={formData.accessibility}
                      onChange={(e) => handleChange('accessibility', e.target.value)}
                      className={`${INPUT_CLASS} font-bold`}
                      placeholder="Keycard, ประตูลับ, สแกนนิ้ว..."
                    />
                  </div>
                </div>

                {/* Quick Gallery Bar Preview */}
                {formData.gallery.length > 0 && (
                  <div className="pt-2">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-mono font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Layers size={11} className="text-cyan-400" /> รูปในแกลเลอรี ({formData.gallery.length} ภาพ)
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('gallery')}
                        className="text-[10px] text-cyan-400 hover:text-cyan-300 font-bold hover:underline"
                      >
                        จัดการแกลเลอรี & แผนผังทั้งหมด →
                      </button>
                    </div>
                    <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar">
                      {formData.gallery.slice(0, 6).map((img) => (
                        <div
                          key={img.id}
                          onClick={() => setPreviewImage(img)}
                          className={`relative h-14 w-20 shrink-0 rounded-lg overflow-hidden border cursor-pointer group/thumb ${
                            formData.cover === img.url
                              ? 'border-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.4)]'
                              : 'border-white/10 hover:border-cyan-500/60'
                          }`}
                        >
                          <img src={img.url} alt="" className="w-full h-full object-cover group-hover/thumb:scale-105 transition-transform" />
                          {formData.cover === img.url && (
                            <span className="absolute top-0.5 right-0.5 bg-cyan-500 text-gray-950 p-0.5 rounded-full">
                              <Check size={8} strokeWidth={3} />
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Layout Notes */}
            <div className="pt-4 border-t border-[#1f2434] space-y-2">
              <div className="flex items-center justify-between">
                <label className={`${LABEL_CLASS} flex items-center gap-2`}>
                  <Layout size={12} className="text-cyan-400" /> ผังห้อง / โน้ตย่อโครงสร้าง (Layout Notes)
                </label>
                <span className="text-[10px] text-gray-500 font-mono">
                  สามารถแนบรูปผังห้องหรือแปลนในแท็บแกลเลอรีได้
                </span>
              </div>
              <textarea
                value={formData.layout}
                onChange={(e) => handleChange('layout', e.target.value)}
                className={`${INPUT_CLASS} h-32 resize-none leading-relaxed font-sans`}
                placeholder="ระบุผังห้อง, ทางเข้า-ออก, ทางหนีไฟ, จุดซุ่ม, หรือโครงสร้างสำคัญ เช่น ความสูง 27.96 เมตร จุดสูงสุดของทางวิ่งรถไฟฟ้า..."
              />
            </div>
          </div>
        )}

        {/* TAB 2: GALLERY & BLUEPRINT */}
        {activeTab === 'gallery' && (
          <div className="space-y-5 animate-in fade-in zoom-in-95 duration-200">
            {/* Top Bar: Dropzone & Category Filters */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsGalleryDragOver(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsGalleryDragOver(false);
              }}
              onDrop={handleGalleryDrop}
              onClick={() => galleryFileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center relative overflow-hidden ${
                isGalleryDragOver
                  ? 'border-cyan-400 bg-cyan-950/40 text-cyan-300 shadow-[0_0_35px_rgba(6,182,212,0.4)] scale-[1.01]'
                  : 'border-white/10 bg-[#080b12] hover:border-cyan-500/60 text-gray-400 hover:text-cyan-300'
              }`}
            >
              {isDownloadingGallery ? (
                <div className="flex flex-col items-center py-4">
                  <Loader2 size={32} className="animate-spin text-cyan-400 mb-2" />
                  <p className="text-sm font-bold text-white">กำลังดาวน์โหลดและบันทึกรูปภาพ...</p>
                  <p className="text-xs text-cyan-400/80">ระบบกำลังนำเข้าไฟล์ลง Vault</p>
                </div>
              ) : isGalleryDragOver ? (
                <div className="flex flex-col items-center py-4 animate-pulse">
                  <Sparkles size={36} className="text-cyan-400 mb-2" />
                  <p className="text-sm font-black text-cyan-200 uppercase tracking-wider">
                    ปล่อยเพื่อวางรูปภาพเข้าแกลเลอรีทันที
                  </p>
                  <p className="text-xs text-cyan-400/80">
                    รองรับทั้งหลายๆ ไฟล์จาก File Explorer หรือรูปจาก Pinterest
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center py-2">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="h-10 w-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-inner">
                      <Map size={20} />
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-inner">
                      <Upload size={20} />
                    </div>
                  </div>
                  <p className="text-xs font-bold text-white">
                    ลากภาพจาก <span className="text-cyan-400">File Explorer</span> หรือลากตรงๆ จาก{' '}
                    <span className="text-pink-400">Pinterest</span> มาปล่อยที่นี่
                  </p>
                  <p className="text-[10px] text-gray-500 mt-1">
                    หรือคลิกเพื่อเลือกไฟล์รูปภาพจากเครื่อง (รองรับแผนผัง, ผังห้อง, ภาพหลายมุม)
                  </p>
                </div>
              )}
              <input
                ref={galleryFileInputRef}
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={handleGalleryFileInput}
              />
            </div>

            {/* Gallery Toolbar & Filter Chips */}
            <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-white/5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setActiveGalleryFilter('all')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    activeGalleryFilter === 'all'
                      ? 'bg-cyan-500 text-gray-950 shadow-md shadow-cyan-500/20'
                      : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  ทั้งหมด ({formData.gallery.length})
                </button>
                {GALLERY_CATEGORIES.map((cat) => {
                  const count = formData.gallery.filter((item) => item.category === cat.key).length;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setActiveGalleryFilter(cat.key)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                        activeGalleryFilter === cat.key
                          ? 'bg-cyan-500 text-gray-950 shadow-md shadow-cyan-500/20'
                          : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {cat.label} ({count})
                    </button>
                  );
                })}
              </div>

              <span className="text-[10px] text-gray-500 font-mono">
                {formData.gallery.length} ภาพในสถานที่นี้
              </span>
            </div>

            {/* Gallery Grid */}
            {filteredGallery.length === 0 ? (
              <div className="py-14 border border-dashed border-[#1f2434] rounded-2xl text-center bg-[#07090e]/50">
                <Layers size={32} className="mx-auto text-gray-600 mb-2 opacity-50" />
                <p className="text-xs font-bold text-gray-400">ยังไม่มีรูปภาพในหมวดหมู่นี้</p>
                <p className="text-[10px] text-gray-600 mt-1">
                  ลากรูปแผนผังหรือรูปมุมต่างๆ มาใส่เพื่อความสมบูรณ์ของสถานที่
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredGallery.map((item) => {
                  const isCover = formData.cover === item.url;
                  return (
                    <div
                      key={item.id}
                      className={`group relative bg-[#0d1017] border rounded-2xl overflow-hidden flex flex-col transition-all shadow-md ${
                        isCover
                          ? 'border-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.25)] ring-1 ring-cyan-400'
                          : 'border-[#22283a] hover:border-cyan-500/50'
                      }`}
                    >
                      {/* Image Thumbnail Container */}
                      <div className="relative aspect-video bg-black overflow-hidden cursor-pointer">
                        <img
                          src={item.url}
                          alt={item.caption || 'Place angle'}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          onClick={() => setPreviewImage(item)}
                        />

                        {/* Top Badges */}
                        <div className="absolute top-2 left-2 flex gap-1 items-center pointer-events-none">
                          {isCover && (
                            <span className="bg-cyan-500 text-gray-950 font-black text-[9px] px-2 py-0.5 rounded-md flex items-center gap-1 shadow-md">
                              <Star size={10} fill="currentColor" /> ภาพปก
                            </span>
                          )}
                        </div>

                        {/* Hover Overlay Actions */}
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPreviewImage(item);
                            }}
                            className="p-2 rounded-xl bg-black/70 border border-white/20 text-white hover:bg-cyan-500 hover:text-gray-950 transition-colors shadow"
                            title="ขยายดูภาพขนาดเต็ม"
                          >
                            <ZoomIn size={14} />
                          </button>
                          {!isCover && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSetAsCover(item.url);
                              }}
                              className="p-2 rounded-xl bg-black/70 border border-white/20 text-yellow-400 hover:bg-yellow-400 hover:text-gray-950 transition-colors shadow"
                              title="ตั้งเป็นภาพปกสถานที่"
                            >
                              <Star size={14} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteGalleryItem(item.id);
                            }}
                            className="p-2 rounded-xl bg-black/70 border border-white/20 text-rose-400 hover:bg-rose-600 hover:text-white transition-colors shadow"
                            title="ลบภาพออกจากแกลเลอรี"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {/* Card Details & Inputs */}
                      <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                        <div>
                          <input
                            type="text"
                            value={item.caption || ''}
                            onChange={(e) =>
                              handleUpdateGalleryItem(item.id, 'caption', e.target.value)
                            }
                            placeholder="ระบุคำบรรยายมุมนี้..."
                            className="w-full bg-[#080a10] border border-white/5 rounded-lg px-2.5 py-1.5 text-[11px] text-white placeholder-gray-600 outline-none focus:border-cyan-500/60 transition-all font-medium"
                          />
                        </div>

                        <div className="flex items-center justify-between pt-1 border-t border-white/5">
                          <select
                            value={item.category || 'angle'}
                            onChange={(e) =>
                              handleUpdateGalleryItem(item.id, 'category', e.target.value)
                            }
                            className="bg-[#080a10] border border-white/5 rounded-lg px-2 py-1 text-[10px] text-cyan-300 font-bold outline-none cursor-pointer hover:border-cyan-500/40"
                          >
                            <option value="blueprint">🗺️ แผนผัง</option>
                            <option value="exterior">🏢 ภายนอก</option>
                            <option value="interior">🚪 ภายใน</option>
                            <option value="angle">🔍 จุดสำคัญ</option>
                            <option value="reference">🎨 Mood/Ref</option>
                          </select>

                          {!isCover && (
                            <button
                              type="button"
                              onClick={() => handleSetAsCover(item.url)}
                              className="text-[10px] text-gray-500 hover:text-cyan-400 font-bold"
                            >
                              ตั้งเป็นปก
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: ATMOSPHERE */}
        {activeTab === 'atmosphere' && (
          <div className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className={`${LABEL_CLASS} flex items-center gap-2`}>
                  <Sun size={12} className="text-yellow-400" /> แสงไฟ (Lighting)
                </label>
                <input
                  value={formData.lighting}
                  onChange={(e) => handleChange('lighting', e.target.value)}
                  className={INPUT_CLASS}
                  placeholder="Neon Red, Dim Candlelight, แสงนีออนกระพริบ..."
                />
              </div>
              <div>
                <label className={`${LABEL_CLASS} flex items-center gap-2`}>
                  <Wind size={12} className="text-cyan-400" /> กลิ่น (Scent)
                </label>
                <input
                  value={formData.scent}
                  onChange={(e) => handleChange('scent', e.target.value)}
                  className={INPUT_CLASS}
                  placeholder="กลิ่นบุหรี่, กลิ่นฝน, กลิ่นสนิมเหล็ก..."
                />
              </div>
              <div className="md:col-span-2">
                <label className={`${LABEL_CLASS} flex items-center gap-2`}>
                  <Music size={12} className="text-indigo-400" /> บรรยากาศเสียง (Soundscape)
                </label>
                <input
                  value={formData.sound}
                  onChange={(e) => handleChange('sound', e.target.value)}
                  className={INPUT_CLASS}
                  placeholder="เสียงแอร์ฮัมเบาๆ, เสียงรถไฟฟ้าวิ่งผ่าน, เสียงฝนกระทบสังกะสี..."
                />
              </div>
              <div className="md:col-span-2">
                <label className={`${LABEL_CLASS} flex items-center gap-2`}>
                  <Thermometer size={12} className="text-orange-400" /> อุณหภูมิ (Temperature)
                </label>
                <select
                  value={formData.temperature}
                  onChange={(e) => handleChange('temperature', e.target.value)}
                  className={`${INPUT_CLASS} font-bold`}
                >
                  <option value="Freezing">Freezing (เยือกแข็ง)</option>
                  <option value="Cold">Cold (หนาวเย็น)</option>
                  <option value="Comfortable">Comfortable (สบายกำลังดี)</option>
                  <option value="Humid">Humid (ชื้น อบอ้าว)</option>
                  <option value="Stifling Heat">Stifling Heat (ร้อนจัดระอุ)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: HIDDEN FEATURES */}
        {activeTab === 'hidden' && (
          <div className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="p-4 bg-red-950/20 border border-red-900/40 rounded-2xl mb-2">
              <h3 className="text-red-400 text-xs font-black uppercase tracking-widest flex items-center gap-2 mb-1">
                <Eye size={14} /> พื้นที่ลับเฉพาะ & เงื่อนไขพิเศษ (Hidden / Private Features)
              </h3>
              <p className="text-[11px] text-red-400/70">
                ข้อมูลส่วนนี้ใช้สำหรับการวางพล็อตสถานการณ์ลับ จุดซุ่ม หรือโซนที่มีความเสี่ยงสูง
              </p>
            </div>

            <div className="space-y-2">
              <label className={`${LABEL_CLASS} flex justify-between`}>
                <span className="text-red-300">ระดับความเป็นส่วนตัว (Privacy Score)</span>
                <span className="text-white font-bold text-xs">{formData.privacy} / 5</span>
              </label>
              <input
                type="range"
                min="1"
                max="5"
                step="1"
                value={formData.privacy}
                onChange={(e) => handleChange('privacy', parseInt(e.target.value, 10))}
                className="w-full h-2.5 bg-[#0d1017] rounded-lg appearance-none cursor-pointer accent-red-600 border border-white/10"
              />
              <div className="flex justify-between text-[10px] text-gray-500 font-mono uppercase">
                <span>Public (คนพลุกพล่าน)</span>
                <span>Top Secret (ปิดตาย/ลับสุดยอด)</span>
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>ความเสี่ยง (Risk Factor)</label>
              <select
                value={formData.risk}
                onChange={(e) => handleChange('risk', e.target.value)}
                className={`${INPUT_CLASS} text-red-300 focus:border-red-600 font-bold`}
              >
                <option value="None">None (ปลอดภัย ไร้กังวล)</option>
                <option value="Low">Low (ต่ำ มีคนเดินผ่านบ้าง)</option>
                <option value="High">High (ระวังโดนจับได้ มีกล้อง/รปภ.)</option>
                <option value="Thrilling">Thrilling (เสี่ยงภัยขั้นสุด / เขตอันตราย)</option>
              </select>
            </div>

            <div>
              <label className={LABEL_CLASS}>อุปกรณ์ / พร็อพในสถานที่ (Props)</label>
              <input
                value={Array.isArray(formData.props) ? formData.props.join(', ') : formData.props}
                onChange={(e) => handleChange('props', e.target.value)}
                className={`${INPUT_CLASS} focus:border-red-600`}
                placeholder="กระจกเงา, บันไดลิง, โต๊ะทำงาน, ล็อกเกอร์, แผงควบคุม..."
              />
            </div>

            <div>
              <label className={`${LABEL_CLASS} flex items-center gap-2`}>
                <History size={12} className="text-red-400" /> ประวัติ / ความทรงจำสำคัญ (History)
              </label>
              <textarea
                value={formData.history}
                onChange={(e) => handleChange('history', e.target.value)}
                className={`${INPUT_CLASS} focus:border-red-600 h-28 resize-none`}
                placeholder="เหตุการณ์ที่เคยเกิดขึ้น ณ จุดนี้ เช่น จุดที่เคยนัดพบครั้งแรก, ที่ซ่อนของสำคัญ..."
              />
            </div>
          </div>
        )}
      </div>

      {/* FOOTER ACTIONS */}
      <div className="mt-4 pt-4 border-t border-[#1f2434] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2 text-[10px] text-gray-500 font-mono">
          <span>{formData.gallery.length} รูปในแกลเลอรี</span>
          <span>•</span>
          <span className="text-cyan-400">{formData.type}</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-xs font-bold text-gray-400 hover:text-white hover:bg-white/5 transition-all"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 via-teal-500 to-emerald-600 px-6 py-2.5 rounded-xl text-gray-950 font-black text-xs shadow-lg shadow-cyan-500/25 hover:brightness-110 active:scale-95 transition-all border border-cyan-300/30"
          >
            <Save size={15} />
            <span>บันทึกสถานที่</span>
          </button>
        </div>
      </div>

      {/* LIGHTBOX PREVIEW MODAL */}
      {previewImage && (
        <div
          className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewImage(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewImage(null)}
            className="absolute top-5 right-5 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all"
          >
            <X size={20} />
          </button>

          <div
            className="max-w-4xl max-h-[80vh] flex flex-col items-center justify-center relative"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={previewImage.url}
              alt={previewImage.caption || 'Place preview'}
              className="max-w-full max-h-[75vh] object-contain rounded-2xl shadow-2xl border border-white/10"
            />
            {previewImage.caption && (
              <div className="mt-3 bg-[#0d1017]/90 px-4 py-2 rounded-xl border border-white/10 text-white text-xs font-medium text-center">
                {previewImage.caption}
              </div>
            )}
          </div>
        </div>
      )}
    </form>
  );
};

export default PlaceProfileModal;
