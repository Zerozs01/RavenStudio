/**
 * ImageUploadArea — Reusable upload drop zone for profile images
 * 
 * Shared between CharacterProfileModal and PlaceProfileModal.
 * Displays: upload prompt or preview with clear button.
 * 
 * @format
 */

import React from 'react';
import { Upload, X } from 'lucide-react';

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
 */
const ImageUploadArea = ({
  imageSrc,
  altText = 'Image',
  uploadLabel = 'คลิกเพื่ออัปโหลด',
  aspectClass = 'aspect-[3/4]',
  emptyIcon,
  onClickUpload,
  onClear,
  fileInputRef,
  onFileChange,
}) => {
  return (
    <div
      className={`w-1/3 ${aspectClass} bg-[#050505] border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center text-gray-700 hover:border-indigo-500 hover:text-indigo-500 transition-all cursor-pointer group relative overflow-hidden`}
      onClick={onClickUpload}
    >
      {imageSrc ? (
        <>
          <img src={imageSrc} alt={altText} className="w-full h-full object-cover" />
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onClear(); }}
            className="absolute top-2 right-2 p-1.5 bg-red-600 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500"
          >
            <X size={12} />
          </button>
        </>
      ) : (
        <>
          {emptyIcon || <Upload size={32} className="mb-3 opacity-50 group-hover:opacity-100 transition-opacity" />}
          <span className="text-[10px] font-black uppercase tracking-widest text-center px-2"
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
