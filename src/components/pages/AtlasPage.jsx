/**
 * AtlasPage.jsx
 * Physicality Atlas - Pose Library Management
 * Extracted from App.jsx for better maintainability
 */

import React from 'react';
import { Plus, Edit3, Trash2 } from 'lucide-react';
import { requireIpcRenderer, resolveVaultUrl } from '../../utils/electronBridge';

const ipcRenderer = requireIpcRenderer();

import AtlasMapPinCanvas from '../atlas/AtlasMapPinCanvas';
import { usePlaceStore } from '../../stores';

const AtlasPage = ({
  dbAtlas,
  setModals,
  insertText,
  deleteVaultItem,
  loadVault,
}) => {
  const [atlasTab, setAtlasTab] = React.useState('poses');
  const { dbPlaces } = usePlaceStore();

  const categoryEntries = Object.entries(dbAtlas || {})
    .filter(([, poses]) => Array.isArray(poses) && poses.length > 0);
  const totalPoses = categoryEntries.reduce((sum, [, poses]) => sum + poses.length, 0);

  const handleDeletePose = async (pose) => {
    if (!pose?.id || typeof deleteVaultItem !== 'function') return;
    const poseName = pose.name || 'this pose';

    let confirmed = false;
    try {
      if (ipcRenderer) {
        confirmed = await ipcRenderer.invoke('dialog:confirm', {
          message: `Delete atlas pose "${poseName}"?`,
        });
      } else if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
        confirmed = window.confirm(`Delete atlas pose "${poseName}"?`);
      }
    } catch (error) {
      console.error('Failed to confirm atlas pose delete:', error);
      confirmed = false;
    }

    if (!confirmed) return;

    try {
      await deleteVaultItem('atlas', pose.id);
      if (typeof loadVault === 'function') await loadVault();
    } catch (error) {
      console.error('Failed to delete atlas pose:', error);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-10 pb-40 animate-in fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-l-4 border-indigo-600 pl-6">
        <div>
          <h3 className="text-3xl font-black italic uppercase tracking-widest text-white">Atlas Studio</h3>
          <p className="text-xs text-gray-400 mt-1 font-medium">จัดการคลังท่าทาง สรีระ และแผนที่โลกเชิงโต้ตอบ</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-[#0d1017] p-1 border border-[#212638] rounded-xl">
            <button
              onClick={() => setAtlasTab('poses')}
              className={`px-4 py-2 rounded-lg text-xs font-black transition-all ${
                atlasTab === 'poses'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Pose Library
            </button>
            <button
              onClick={() => setAtlasTab('map')}
              className={`px-4 py-2 rounded-lg text-xs font-black transition-all ${
                atlasTab === 'map'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              World Map Pins
            </button>
          </div>

          {atlasTab === 'poses' && (
            <button 
              onClick={() => setModals({active: 'addPose', data: null})} 
              className="bg-indigo-600 px-5 py-2.5 rounded-xl text-white font-black text-[10px] shadow-lg shadow-indigo-900/40 hover:bg-indigo-500 transition-all"
            >
              <Plus size={16} className="inline mr-1.5"/> NEW POSE
            </button>
          )}
        </div>
      </div>

      {atlasTab === 'map' ? (
        <AtlasMapPinCanvas
          dbPlaces={dbPlaces}
          saveToVault={saveToVault}
          loadVault={loadVault}
        />
      ) : (
        <>
          {/* Empty State */}
          {totalPoses === 0 ? (
            <div className="text-center py-20 border-2 border-dashed border-[#1a1a1a] rounded-3xl">
              <div className="text-6xl mb-6">🧘</div>
              <p className="text-lg font-black text-gray-600 uppercase tracking-widest">ยังไม่มีท่าทาง</p>
              <p className="text-xs text-gray-700 mt-2">กดปุ่ม "NEW POSE" เพื่อเพิ่มท่าทางใหม่</p>
            </div>
          ) : (
            /* Categories */
            categoryEntries.map(([key, poses]) => (
              <div key={key} className="space-y-8">
                <div className="flex items-center justify-between border-b border-[#1a1a1a] pb-4">
                  <h4 className="text-xs font-black text-gray-600 uppercase tracking-[0.4em]">
                    {key.replace('_', ' ')}
                  </h4>
                </div>
                <div className="grid grid-cols-3 gap-8">
                  {poses.map(pose => (
                    <PoseCard 
                      key={pose.id || pose.name}
                      pose={pose}
                      onEdit={() => setModals({active: 'editPose', data: pose})}
                      onApply={() => insertText(`[ท่า ${pose.name}]`)}
                      onDelete={() => handleDeletePose(pose)}
                    />
                  ))}
                </div>
              </div>
            ))
          )}
        </>
      )}
    </div>
  );
};

/**
 * Pose Card Component
 */
const PoseCard = ({ pose, onEdit, onApply, onDelete }) => {
  return (
    <div className="p-8 bg-[#0d0d0d] border border-[#1a1a1a] rounded-[3.5rem] flex flex-col items-center text-center relative group overflow-hidden hover:border-indigo-500 transition-all shadow-2xl">
      <div className="absolute top-8 right-8 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
        <button
          onClick={onEdit}
          className="p-2 rounded-full bg-[#111] text-gray-600 hover:text-white transition-all shadow-xl"
          title="Edit pose"
        >
          <Edit3 size={14}/>
        </button>
        <button
          onClick={onDelete}
          className="p-2 rounded-full bg-[#111] text-red-500/70 hover:text-red-400 transition-all shadow-xl"
          title="Delete pose"
        >
          <Trash2 size={14}/>
        </button>
      </div>
      
      {/* Icon */}
      <div className="w-full h-40 mb-8 rounded-[2rem] border border-white/10 bg-[#080808] overflow-hidden flex items-center justify-center">
        {pose.thumbnail ? (
          <img
            src={resolveVaultUrl(pose.thumbnail)}
            alt={pose.name || "Pose thumbnail"}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-7xl group-hover:scale-110 transition-transform duration-700">
            {pose.icon}
          </span>
        )}
      </div>
      
      {/* Name */}
      <span className="font-black text-2xl text-white mb-2 italic tracking-tighter uppercase">
        {pose.name}
      </span>
      
      {/* Target Badge */}
      <div className="px-5 py-1.5 rounded-full bg-indigo-950/20 border border-indigo-900/30 text-[10px] text-indigo-400 font-black mb-10 uppercase">
        Target: {pose.target}
      </div>
      
      {/* Apply Button */}
      <button 
        onClick={onApply} 
        className="text-[10px] font-black uppercase text-indigo-500 hover:text-white border-t border-white/5 w-full pt-6 tracking-[0.2em] transition-all"
      >
        Apply Artifact
      </button>
    </div>
  );
};

export default AtlasPage;
