/**
 * DeleteConfirmModal.jsx
 * Reusable Delete Confirmation Modal with Type-to-Confirm
 * Extracted from App.jsx for better maintainability
 */

import React from 'react';
import { AlertCircle, Trash2, User, MapPin } from 'lucide-react';

/**
 * Generic Delete Confirmation Modal
 * @param {Object} props
 * @param {string} props.type - 'character' | 'place' | 'document' | 'idea'
 * @param {Object} props.item - The item to delete
 * @param {string} props.inputValue - Current input value for confirmation
 * @param {Function} props.onInputChange - Handler for input change
 * @param {Function} props.onConfirm - Handler for confirm action
 * @param {Function} props.onCancel - Handler for cancel action
 * @param {string} props.nameField - Field name for the item's name (default: 'name')
 * @param {string} props.avatarField - Field name for avatar/cover (default: 'avatar')
 * @param {string} props.subtitleField - Field name for subtitle (default: 'role')
 */
const DeleteConfirmModal = ({
  type = 'character',
  item,
  inputValue = '',
  onInputChange,
  onConfirm,
  onCancel,
  nameField = 'name',
  avatarField = 'avatar',
  subtitleField = 'role'
}) => {
  if (!item) return null;
  
  const itemName = item[nameField];
  const itemAvatar = item[avatarField];
  const itemSubtitle = item[subtitleField];
  const isConfirmEnabled = inputValue === itemName;
  
  // Config per type
  const typeConfig = {
    character: {
      title: 'ลบตัวละครจาก Global',
      warning: '⚠️ การกระทำนี้จะลบถาวรจากทุกโปรเจค!',
      subtitle: 'ตัวละครจะถูกลบออกจากฐานข้อมูลหลัก',
      placeholder: 'พิมพ์ชื่อตัวละครที่นี่...',
      icon: <User size={20} className="text-red-400"/>,
      defaultSubtitle: 'ไม่ระบุบทบาท'
    },
    place: {
      title: 'ลบสถานที่จาก Global',
      warning: '⚠️ การกระทำนี้จะลบถาวรจากทุกโปรเจค!',
      subtitle: 'สถานที่จะถูกลบออกจากฐานข้อมูลหลัก',
      placeholder: 'พิมพ์ชื่อสถานที่ที่นี่...',
      icon: <MapPin size={20} className="text-red-400"/>,
      defaultSubtitle: 'Unknown Type'
    },
    document: {
      title: 'ลบเอกสารถาวร',
      warning: '⚠️ การกระทำนี้ไม่สามารถย้อนกลับได้!',
      subtitle: 'เอกสารจะถูกลบออกจากระบบ',
      placeholder: 'พิมพ์ชื่อเอกสารที่นี่...',
      icon: null,
      defaultSubtitle: ''
    }
  };
  
  const config = typeConfig[type] || typeConfig.character;
  
  const handleClose = () => {
    onCancel();
    setTimeout(() => window.focus(), 100);
  };
  
  const handleConfirm = async () => {
    if (isConfirmEnabled) {
      await onConfirm();
      setTimeout(() => window.focus(), 100);
    }
  };
  
  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/95 backdrop-blur-md z-[400]" 
        onClick={handleClose}
      />
      
      {/* Modal */}
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[401] bg-[#0d0d0d] border border-red-900/30 max-w-md w-full rounded-2xl p-6 shadow-2xl">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-950/30 border border-red-900/30 flex items-center justify-center">
            <AlertCircle size={32} className="text-red-500"/>
          </div>
          <h2 className="text-xl font-black text-white mb-2">{config.title}</h2>
          <p className="text-sm text-red-400 font-bold">{config.warning}</p>
          <p className="text-xs text-gray-500 mt-1">{config.subtitle}</p>
        </div>
        
        {/* Item Preview */}
        <div className="bg-red-950/10 border border-red-900/20 rounded-xl p-4 mb-6">
          <div className="flex items-center gap-3">
            {itemAvatar ? (
              <img 
                src={itemAvatar} 
                className="w-10 h-10 rounded-lg object-cover border border-white/10"
                alt={itemName}
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-red-900/30 flex items-center justify-center">
                {config.icon}
              </div>
            )}
            <div>
              <h4 className="font-bold text-white">{itemName}</h4>
              <p className="text-xs text-gray-500">{itemSubtitle || config.defaultSubtitle}</p>
            </div>
          </div>
        </div>
        
        {/* Confirmation Input */}
        <div className="mb-6">
          <label className="text-xs text-gray-500 block mb-2">
            พิมพ์ <span className="font-bold text-red-400">"{itemName}"</span> เพื่อยืนยัน
          </label>
          <input 
            type="text"
            value={inputValue}
            onChange={(e) => onInputChange(e.target.value)}
            className="w-full bg-black border border-white/10 rounded-xl p-3 text-white outline-none focus:border-red-600 text-center font-bold"
            placeholder={config.placeholder}
            autoFocus
          />
        </div>
        
        {/* Actions */}
        <div className="flex gap-3">
          <button 
            onClick={handleClose}
            className="flex-1 py-3 rounded-xl text-gray-500 font-bold hover:text-white hover:bg-white/5 transition-colors"
          >
            ยกเลิก
          </button>
          <button 
            onClick={handleConfirm}
            disabled={!isConfirmEnabled}
            className={`flex-1 py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${
              isConfirmEnabled
                ? 'bg-red-600 text-white hover:bg-red-500 cursor-pointer'
                : 'bg-gray-800 text-gray-600 cursor-not-allowed'
            }`}
          >
            <Trash2 size={16}/> ลบถาวร
          </button>
        </div>
      </div>
    </>
  );
};

export default DeleteConfirmModal;
