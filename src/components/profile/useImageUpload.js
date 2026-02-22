/**
 * useImageUpload — Reusable hook for image file upload with validation
 *
 * Shared between CharacterProfileModal (avatar) and PlaceProfileModal (cover).
 * Handles: file type validation, size limit, FileReader → base64, clear.
 *
 * @format
 */

import { useRef } from "react";
import { showAlert } from "../../utils/dialogs";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

/**
 * @param {object} options
 * @param {(base64: string) => void} options.onUpload — callback with base64 data URL
 * @param {() => void} options.onClear — callback when image is cleared
 * @returns {{ fileInputRef, triggerUpload, handleFileChange, clearImage }}
 */
export function useImageUpload({ onUpload, onClear }) {
  const fileInputRef = useRef(null);

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      void showAlert({
        title: "ไฟล์ไม่รองรับ",
        message: "กรุณาเลือกไฟล์รูปภาพ",
        type: "warning",
      });
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      void showAlert({
        title: "ไฟล์ใหญ่เกินไป",
        message: "สูงสุด 5MB",
        type: "warning",
      });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      onUpload(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    onClear();
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return { fileInputRef, triggerUpload, handleFileChange, clearImage };
}
