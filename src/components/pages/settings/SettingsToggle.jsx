/**
 * SettingsToggle — Reusable toggle switch component for settings
 * @format
 */

import React from 'react';

/**
 * @param {object} props
 * @param {string} props.label      — Main label text
 * @param {string} props.description — Subtext description
 * @param {boolean} props.value     — Toggle state
 * @param {() => void} props.onChange — Toggle callback
 * @param {boolean} [props.disabled] — Disable toggle
 * @param {string} [props.activeColor] — Color class when active (default: 'bg-indigo-600')
 * @param {React.ReactNode} [props.warning] — Warning text below description
 * @param {React.ReactNode} [props.icon] — Icon element
 */
const SettingsToggle = ({
  label,
  description,
  value,
  onChange,
  disabled = false,
  activeColor = 'bg-indigo-600',
  warning,
  icon,
}) => {
  return (
    <div className="bg-[#0d0d0d] border border-white/5 rounded-2xl p-6 mb-6 group hover:border-indigo-500/30 transition-colors">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {icon && (
            <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0">
              {icon}
            </div>
          )}
          <div>
            <h3 className="text-lg font-bold text-white mb-1">{label}</h3>
            <p className="text-sm text-gray-500">{description}</p>
            {warning}
          </div>
        </div>
        <button 
          onClick={onChange}
          disabled={disabled}
          className={`w-14 h-8 rounded-full p-1 transition-colors ${
            value ? activeColor : 'bg-[#222]'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          <div className={`w-6 h-6 rounded-full bg-white shadow-lg transition-transform ${
            value ? 'translate-x-6' : ''
          }`}/>
        </button>
      </div>
    </div>
  );
};

export default SettingsToggle;
