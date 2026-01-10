/**
 * FormatBtn Component
 * 
 * Text formatting button - extracted from App.jsx (line 6472-6474)
 * Pure UI component with no business logic
 * 
 * @format
 */

import React from 'react';

export const FormatBtn = ({ icon, title, onClick }) => (
  <button 
    onClick={onClick} 
    title={title} 
    className="p-3 bg-black border border-white/5 rounded-2xl flex items-center justify-center text-gray-500 hover:text-white hover:border-purple-600 transition-all shadow-xl active:scale-90 hover:shadow-purple-900/20"
  >
    {icon}
  </button>
);

export default FormatBtn;
