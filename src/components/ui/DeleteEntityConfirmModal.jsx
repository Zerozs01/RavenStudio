import React from "react";
import { AlertCircle, Trash2 } from "lucide-react";

const DeleteEntityConfirmModal = ({
  isOpen,
  title,
  warningText,
  subtitle,
  entityName,
  entityMeta,
  imageSrc,
  fallbackIcon,
  inputValue = "",
  onInputChange,
  onCancel,
  onConfirm,
  promptLabel,
  placeholder,
  confirmLabel = "ลบถาวร",
}) => {
  if (!isOpen) return null;

  const canConfirm = inputValue === entityName;

  const handleCancel = () => {
    if (typeof onCancel === "function") onCancel();
    setTimeout(() => window.focus(), 100);
  };

  const handleConfirm = async () => {
    if (!canConfirm) return;
    if (typeof onConfirm === "function") {
      await onConfirm();
    }
    setTimeout(() => window.focus(), 100);
  };

  return (
    <>
      <div
        className="fixed inset-0 bg-black/95 backdrop-blur-md z-[400]"
        onClick={handleCancel}
      />

      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[401] bg-[#0d0d0d] border border-red-900/30 max-w-md w-full rounded-2xl p-6 shadow-2xl">
        <div className="text-center mb-6">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-950/30 border border-red-900/30 flex items-center justify-center">
            <AlertCircle size={32} className="text-red-500" />
          </div>
          <h2 className="text-xl font-black text-white mb-2">{title}</h2>
          {warningText && (
            <p className="text-sm text-red-400 font-bold">{warningText}</p>
          )}
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>

        <div className="bg-red-950/10 border border-red-900/20 rounded-xl p-4 mb-6">
          <div className="flex items-center gap-3">
            {imageSrc ? (
              <img
                src={imageSrc}
                className="w-10 h-10 rounded-lg object-cover border border-white/10"
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-red-900/30 flex items-center justify-center">
                {fallbackIcon}
              </div>
            )}
            <div>
              <h4 className="font-bold text-white">{entityName}</h4>
              <p className="text-xs text-gray-500">{entityMeta}</p>
            </div>
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-xs text-gray-400 mb-2">{promptLabel}</label>
          <input
            type="text"
            value={inputValue}
            onChange={(e) => onInputChange?.(e.target.value)}
            placeholder={placeholder || entityName}
            className="w-full bg-[#111] border border-red-900/30 rounded-lg px-4 py-3 text-white outline-none focus:border-red-500 transition-colors"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter") handleConfirm();
            }}
          />
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleCancel}
            className="flex-1 py-3 rounded-xl font-bold text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleConfirm}
            disabled={!canConfirm}
            className={`flex-1 py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${
              canConfirm
                ? "bg-red-600 text-white hover:bg-red-500 cursor-pointer"
                : "bg-gray-800 text-gray-600 cursor-not-allowed"
            }`}
          >
            <Trash2 size={16} /> {confirmLabel}
          </button>
        </div>
      </div>
    </>
  );
};

export default DeleteEntityConfirmModal;
