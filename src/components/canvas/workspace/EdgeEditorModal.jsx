import React, { memo, useState, useEffect, useRef } from 'react';
import { Trash2, X, Edit3, ChevronDown } from 'lucide-react';
import CanvasColorPalettePopover from '../CanvasColorPalettePopover';
import { resolveEdgeStroke } from './useCanvasEdgeActions';

const LINE_STYLE_OPTIONS = [
  { id: 'solid', label: 'Solid', dashArray: undefined },
  { id: 'dashed', label: 'Long Dash', dashArray: '8 5' },
  { id: 'shortDash', label: 'Short Dash', dashArray: '4 3.5' },
  { id: 'dotted', label: 'Dotted', dashArray: '1.5 3.5' },
];

const EdgeEditorModal = memo(({
  editingEdge,
  onClose,
  edgeLabelInput,
  setEdgeLabelInput,
  edgeStyleInput,
  setEdgeStyleInput,
  edgeDashedInput,
  setEdgeDashedInput,
  edgeNoteInput,
  setEdgeNoteInput,
  onDeleteEdge,
  onApplyEdge,
  edgeStyles,
  relationshipPresets,
}) => {
  const [isPresetsOpen, setIsPresetsOpen] = useState(false);
  const [isColorOpen, setIsColorOpen] = useState(false);
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [roundedEndpoints, setRoundedEndpoints] = useState(false);
  const presetsRef = useRef(null);
  const colorRef = useRef(null);

  useEffect(() => {
    if (!editingEdge) return;
    setIsPresetsOpen(false);
    setIsColorOpen(false);
    const edge = editingEdge.edge;
    setStrokeWidth(Number(edge?.data?.strokeWidth ?? edge?.style?.strokeWidth) || 2);
    setRoundedEndpoints(Boolean(edge?.data?.rounded ?? edge?.style?.strokeLinecap === 'round'));
  }, [editingEdge]);

  useEffect(() => {
    if (!isPresetsOpen && !isColorOpen) return undefined;
    const handleOutside = (e) => {
      if (isPresetsOpen && presetsRef.current && !presetsRef.current.contains(e.target)) {
        setIsPresetsOpen(false);
      }
      if (isColorOpen && colorRef.current && !colorRef.current.contains(e.target)) {
        setIsColorOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [isPresetsOpen, isColorOpen]);

  if (!editingEdge) {
    return null;
  }

  const activeStrokeColor = resolveEdgeStroke(edgeStyleInput, edgeStyles);
  const activeDashStyle =
    typeof edgeDashedInput === 'string'
      ? edgeDashedInput
      : edgeDashedInput
      ? 'dashed'
      : 'solid';

  const modalTop = Math.min(editingEdge.y, window.innerHeight - 60);
  const modalLeft = Math.min(editingEdge.x, window.innerWidth - 340);
  const maxH = window.innerHeight - modalTop - 20;

  return (
    <>
      <div className="fixed inset-0 z-[100]" onClick={onClose} />
      <div
        className="fixed z-[101] bg-[#0d0d0d] border border-white/20 rounded-2xl shadow-2xl w-80 flex flex-col"
        style={{
          left: modalLeft,
          top: modalTop,
          maxHeight: Math.max(maxH, 220),
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 pb-2 shrink-0">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Edit3 size={14} className="text-[#578088]" />
            Edit Connection
          </h4>
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-white/10 rounded text-gray-500 hover:text-white cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto minimal-scrollbar px-4 pb-2 space-y-3">
          {/* 1. Relationship Label + Quick Presets Toggle List */}
          <div>
            <label className="block text-[9px] text-gray-500 uppercase tracking-widest mb-1">
              Relationship Label
            </label>
            <div className="relative flex items-center gap-1.5" ref={presetsRef}>
              <input
                type="text"
                value={edgeLabelInput}
                onChange={(event) => setEdgeLabelInput(event.target.value)}
                placeholder="e.g. รัก, เกลียด, แอบชอบ..."
                className="flex-1 min-w-0 bg-black border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white outline-none focus:border-[#578088]"
              />
              <button
                type="button"
                onClick={() => setIsPresetsOpen((prev) => !prev)}
                className={`px-2 py-1.5 rounded-lg border text-xs flex items-center gap-1 transition-colors cursor-pointer shrink-0 ${
                  isPresetsOpen
                    ? 'bg-[#578088]/25 border-[#578088] text-white'
                    : 'bg-white/5 border-white/10 text-gray-300 hover:bg-white/10'
                }`}
                title="Quick Presets"
              >
                <span className="text-[10px]">Presets</span>
                <ChevronDown size={12} className={`transition-transform ${isPresetsOpen ? 'rotate-180' : ''}`} />
              </button>

              {isPresetsOpen && (
                <div className="absolute right-0 top-full mt-1 w-52 max-h-48 overflow-y-auto minimal-scrollbar p-1 rounded-xl bg-[#1b1b1e] border border-[#3c3c3c] shadow-2xl z-50 space-y-0.5">
                  {Object.entries(relationshipPresets).map(([key, preset]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setEdgeLabelInput(preset.label);
                        setEdgeDashedInput(preset.dashed ? 'dashed' : 'solid');
                        setIsPresetsOpen(false);
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs text-left rounded-lg text-gray-200 hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <span className="truncate">{preset.label}</span>
                      {preset.description && (
                        <span className="text-[10px] text-gray-500 ml-2 shrink-0">
                          {preset.description}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 2. Note */}
          <div>
            <label className="block text-[9px] text-gray-500 uppercase tracking-widest mb-1">Note</label>
            <textarea
              value={edgeNoteInput}
              onChange={(event) => setEdgeNoteInput(event.target.value)}
              placeholder="รายละเอียดเพิ่มเติม (ถ้ามี)..."
              className="w-full bg-black border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white outline-none focus:border-[#578088] resize-none h-12"
            />
          </div>

          {/* 3. Line Color (shared customizable 12-slot palette) */}
          <div className="flex items-center justify-between">
            <span className="text-[9px] text-gray-500 uppercase tracking-widest">Line Color</span>
            <div className="relative" ref={colorRef}>
              <button
                type="button"
                onClick={() => setIsColorOpen((prev) => !prev)}
                className="flex items-center gap-2 px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
                title="เลือกสีเส้น"
              >
                <span
                  className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                  style={{ backgroundColor: activeStrokeColor }}
                />
                <span className="text-[10px] font-mono text-gray-300 uppercase">
                  {activeStrokeColor}
                </span>
              </button>

              {isColorOpen && (
                <CanvasColorPalettePopover
                  activeColor={activeStrokeColor}
                  onSelectColor={(hex) => setEdgeStyleInput(hex)}
                  align="right"
                />
              )}
            </div>
          </div>

          {/* 4. Canva-style Line Dash Pattern, Rounded Endpoints & Stroke Weight */}
          <div className="space-y-2.5 pt-1 border-t border-white/10">
            <div className="grid grid-cols-4 gap-1.5">
              {LINE_STYLE_OPTIONS.map((opt) => {
                const isActive = activeDashStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setEdgeDashedInput(opt.id)}
                    className={`h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                      isActive
                        ? 'border-sky-400 bg-sky-500/15 text-white'
                        : 'border-white/10 bg-white/5 text-gray-300 hover:bg-white/10'
                    }`}
                    title={opt.label}
                  >
                    <svg width="26" height="8" viewBox="0 0 26 8">
                      <line
                        x1="2"
                        y1="4"
                        x2="24"
                        y2="4"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeDasharray={opt.dashArray}
                        strokeLinecap={roundedEndpoints ? 'round' : 'butt'}
                      />
                    </svg>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-300">Rounded end points</span>
              <button
                type="button"
                role="switch"
                aria-checked={roundedEndpoints}
                onClick={() => setRoundedEndpoints((prev) => !prev)}
                className={`w-9 h-5 rounded-full transition-colors p-0.5 cursor-pointer ${
                  roundedEndpoints ? 'bg-sky-500' : 'bg-white/15'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                    roundedEndpoints ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="space-y-1">
              <span className="text-xs text-gray-300 block">Stroke weight</span>
              <div className="flex items-center gap-2.5">
                <input
                  type="range"
                  min="1"
                  max="12"
                  value={strokeWidth}
                  onChange={(e) => setStrokeWidth(Number(e.target.value) || 2)}
                  className="flex-1 h-1.5 rounded-lg appearance-none bg-white/15 accent-sky-400 cursor-pointer"
                />
                <input
                  type="number"
                  min="1"
                  max="12"
                  value={strokeWidth}
                  onChange={(e) =>
                    setStrokeWidth(Math.max(1, Math.min(12, Number(e.target.value) || 1)))
                  }
                  className="w-11 px-1.5 py-1 text-center text-xs font-mono bg-black border border-white/15 rounded-lg text-white outline-none focus:border-sky-400"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-2 p-4 pt-2 border-t border-white/10 shrink-0">
          <button
            type="button"
            onClick={onDeleteEdge}
            className="flex-1 py-2 bg-red-900/30 hover:bg-red-600 text-red-500 hover:text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer"
          >
            <Trash2 size={12} /> Delete
          </button>
          <button
            type="button"
            onClick={() =>
              onApplyEdge?.({
                strokeWidth,
                rounded: roundedEndpoints,
              })
            }
            className="flex-1 py-2 bg-[#578088] hover:bg-[#578088]/80 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
          >
            Apply
          </button>
        </div>
      </div>
    </>
  );
});

EdgeEditorModal.displayName = 'EdgeEditorModal';

export default EdgeEditorModal;
