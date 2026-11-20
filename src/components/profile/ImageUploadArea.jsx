/**
 * ImageUploadArea — Reusable upload drop zone for profile images
 * 
 * Shared between CharacterProfileModal and PlaceProfileModal.
 * Displays: upload prompt or preview with clear button.
 * 
 * @format
 */

import React, { useState } from 'react';
import { Upload, X, Loader2, Sparkles } from 'lucide-react';

/**
 * @param {object} props
 * @param {string} props.imageSrc — current image data URL (or empty)
 * @param {string} [props.altText] — alt text for image
 * @param {string} [props.uploadLabel] — label for upload prompt
 * @param {string} [props.aspectClass] — aspect ratio class (e.g. 'aspect-[3/4]', 'aspect-video')
 * @param {React.ReactNode} [props.emptyIcon] — icon to show when empty
 * @param {() => void} props.onClickUpload
 * @param {() => void} props.onClear
 * @param {React.Ref} props.fileInputRef
 * @param {(e: Event) => void} props.onFileChange
 * @param {(e: DragEvent) => void} [props.onDrop]
 * @param {boolean} [props.isLoading]
 * @param {string} [props.loadingText]
 * @param {string} [props.className]
 */
const ImageUploadArea = ({
  imageSrc,
  altText = 'Image',
  uploadLabel = 'คลิกหรือลากภาพมาวาง',
  aspectClass = 'aspect-[3/4]',
  emptyIcon,
  onClickUpload,
  onClear,
  fileInputRef,
  onFileChange,
  onDrop,
  isLoading = false,
  loadingText = 'กำลังดาวน์โหลดรูปภาพ...',
  className = 'w-1/3',
}) => {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDropInternal = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    if (onDrop) {
      await onDrop(e);
    }
  };

  return (
    <div
      className={`${className} ${aspectClass} bg-[#050505] border-2 border-dashed transition-all cursor-pointer group relative overflow-hidden flex flex-col items-center justify-center rounded-2xl ${
        isDragOver
          ? 'border-cyan-400 bg-cyan-950/30 text-cyan-300 shadow-[0_0_25px_rgba(6,182,212,0.35)] scale-[1.01]'
          : 'border-white/10 text-gray-700 hover:border-cyan-500/80 hover:text-cyan-400'
      }`}
      onClick={onClickUpload}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDropInternal}
    >
      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-3 text-center animate-in fade-in">
          <Loader2 size={28} className="animate-spin text-cyan-400 mb-2" />
          <span className="text-[10px] font-bold text-cyan-200 tracking-wide">
            {loadingText}
          </span>
        </div>
      ) : isDragOver ? (
        <div className="flex flex-col items-center justify-center p-3 text-center animate-pulse">
          <Sparkles size={30} className="text-cyan-400 mb-2" />
          <span className="text-[11px] font-black uppercase tracking-wider text-cyan-300">
            ปล่อยเพื่อวางรูปภาพ
          </span>
          <span className="text-[9px] text-cyan-400/80 mt-1">
            (File Explorer / Pinterest)
          </span>
        </div>
      ) : imageSrc ? (
        <>
          <img src={imageSrc} alt={altText} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
            <span className="text-[10px] font-bold text-white uppercase tracking-wider bg-black/70 px-2.5 py-1 rounded-lg border border-white/20">
              เปลี่ยนภาพ
            </span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClear();
            }}
            className="absolute top-2 right-2 p-1.5 bg-red-600 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 shadow-md"
            title="ลบรูป"
          >
            <X size={12} />
          </button>
        </>
      ) : (
        <>
          {emptyIcon || <Upload size={32} className="mb-3 opacity-50 group-hover:opacity-100 transition-opacity" />}
          <span
            className="text-[10px] font-black uppercase tracking-widest text-center px-2"
            dangerouslySetInnerHTML={{ __html: uploadLabel }}
          />
        </>
      )}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onFileChange}
      />
    </div>
  );
};

export default ImageUploadArea;

