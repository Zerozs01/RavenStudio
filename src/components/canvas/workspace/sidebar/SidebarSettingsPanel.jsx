import React, { useEffect, useState } from 'react';
import {
  Palette,
  Link2,
  X,
  RotateCcw,
  Check,
  Sun,
  Moon,
} from 'lucide-react';
import { useUIStore } from '../../../../stores';

const DARK_BG_PRESETS = ['#27272a', '#1e1e1e', '#111827', '#ffffff'];
const LIGHT_BG_PRESETS = ['#cbd5e1', '#f8fafc', '#e5e7eb', '#27272a'];

const SidebarSettingsPanel = ({
  selectedEdgeStyle,
  onSelectEdgeStyle,
  edgeStyles = {},
  onClose,
}) => {
  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const canvasBgColors = useUIStore((state) => state.canvasBgColors);
  const canvasBgPresets = useUIStore((state) => state.canvasBgPresets);
  const setCanvasBgColor = useUIStore((state) => state.setCanvasBgColor);
  const addCanvasBgPreset = useUIStore((state) => state.addCanvasBgPreset);
  const removeCanvasBgPreset = useUIStore((state) => state.removeCanvasBgPreset);
  const resetCanvasBgColors = useUIStore((state) => state.resetCanvasBgColors);
  const isLight = canvasTheme === 'light';

  const [draftDarkBg, setDraftDarkBg] = useState(canvasBgColors?.dark || '#27272a');
  const [draftLightBg, setDraftLightBg] = useState(canvasBgColors?.light || '#cbd5e1');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraftDarkBg(canvasBgColors?.dark || '#27272a');
    setDraftLightBg(canvasBgColors?.light || '#cbd5e1');
  }, [canvasBgColors]);

  const handleSaveBgSettings = () => {
    setCanvasBgColor('dark', draftDarkBg);
    setCanvasBgColor('light', draftLightBg);
    addCanvasBgPreset('dark', draftDarkBg);
    addCanvasBgPreset('light', draftLightBg);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleResetBgSettings = () => {
    resetCanvasBgColors();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const renderModeColorPicker = ({ mode, label, Icon, value, onChange, presets }) => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className={`flex items-center gap-1.5 text-[10px] font-semibold ${isLight ? 'text-slate-700' : 'text-gray-300'}`}>
          <Icon size={11} />
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          <input
            type="color"
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              setCanvasBgColor(mode, e.target.value);
            }}
            className="w-6 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
            title={`เลือกสีพื้นหลัง ${label}`}
          />
          <span className={`text-[9px] font-mono uppercase ${isLight ? 'text-slate-500' : 'text-gray-400'}`}>
            {value}
          </span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {presets.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => {
              onChange(preset);
              setCanvasBgColor(mode, preset);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              removeCanvasBgPreset(mode, preset);
            }}
            className={`w-5 h-5 rounded-md border transition-transform hover:scale-110 cursor-pointer ${
              value.toLowerCase() === preset.toLowerCase()
                ? 'ring-2 ring-sky-400 border-white scale-105'
                : isLight
                  ? 'border-slate-300'
                  : 'border-white/20'
            }`}
            style={{ backgroundColor: preset }}
            title={`${preset} (คลิกขวาเพื่อลบ)`}
          />
        ))}
      </div>
    </div>
  );

  return (
    <div className={`w-full h-full flex flex-col transition-colors ${
      isLight ? 'bg-white border-r border-slate-200 text-slate-800' : 'bg-[#252526] border-r border-[#333333] text-gray-200'
    }`}>
      {/* Panel Header */}
      

      {/* Content */}
      <div className="flex-1 p-3 space-y-4 overflow-y-auto minimal-scrollbar">
        {/* Canvas Background Color Settings */}
        <div>
          <h4 className="flex items-center gap-1.5 text-[10px] font-bold text-sky-400 uppercase tracking-widest mb-2.5">
            <Palette size={12} /> Canvas Background
          </h4>

          <div className={`border rounded-xl p-3 space-y-3 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-black/30 border-white/5'}`}>
            {renderModeColorPicker({
              mode: 'dark',
              label: 'Dark Mode',
              Icon: Moon,
              value: draftDarkBg,
              onChange: setDraftDarkBg,
              presets: canvasBgPresets?.dark || DARK_BG_PRESETS,
            })}

            <div className={`border-t ${isLight ? 'border-slate-200' : 'border-white/5'}`} />

            {renderModeColorPicker({
              mode: 'light',
              label: 'Light Mode',
              Icon: Sun,
              value: draftLightBg,
              onChange: setDraftLightBg,
              presets: canvasBgPresets?.light || LIGHT_BG_PRESETS,
            })}

            <div className="flex items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={handleSaveBgSettings}
                className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-300 text-[10px] font-semibold transition-colors cursor-pointer"
              >
                {savedNotice ? <Check size={11} /> : null}
                <span>{savedNotice ? 'บันทึกแล้ว' : 'บันทึก'}</span>
              </button>
              <button
                type="button"
                onClick={handleResetBgSettings}
                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                  isLight
                    ? 'border-slate-300 text-slate-600 hover:bg-slate-200/70'
                    : 'border-white/10 text-gray-400 hover:text-white hover:bg-white/10'
                }`}
                title="รีเซ็ตค่าเริ่มต้น"
              >
                <RotateCcw size={11} />
              </button>
            </div>
          </div>
        </div>

        {/* Edge Styles Selector */}
        <div>
          <h4 className="flex items-center gap-1.5 text-[10px] font-bold text-red-400 uppercase tracking-widest mb-3">
            <Link2 size={12} /> Default Relationship Color 
          </h4>
          
          <div className={`border rounded-xl p-3.5 space-y-3 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-black/30 border-white/5'}`}>
            <div className="flex flex-wrap gap-2">
              {Object.entries(edgeStyles)
                .slice(0, 10)
                .map(([key, style]) => {
                  const isSelected = selectedEdgeStyle === key;
                  return (
                    <button
                      key={key}
                      onClick={() => onSelectEdgeStyle(key)}
                      className={`
                        w-6 h-6 rounded-full border-2 transition-all duration-200 hover:scale-110 cursor-pointer
                        ${isSelected 
                          ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-black border-white scale-110' 
                          : isLight ? 'border-slate-300 hover:border-slate-500' : 'border-white/10 hover:border-white/30'
                        }
                      `}
                      style={{ backgroundColor: style.stroke }}
                      title={style.label}
                    />
                  );
                })}
            </div>
            
            <div className={`text-[10px] font-semibold ${isLight ? 'text-slate-600' : 'text-gray-400'}`}>
              สีที่เลือกปัจจุบัน: <span className={`capitalize font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{edgeStyles[selectedEdgeStyle]?.label || selectedEdgeStyle}</span>
            </div>
          </div>
        </div>

        {/* Info Card */}
        
      </div>
    </div>
  );
};

export default React.memo(SidebarSettingsPanel);
