import React, { memo } from 'react';
import { Trash2, X, Edit3 } from 'lucide-react';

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
  if (!editingEdge) {
    return null;
  }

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
          maxHeight: Math.max(maxH, 200),
        }}
      >
        {/* Header – always visible */}
        <div className="flex items-center justify-between p-4 pb-2 shrink-0">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Edit3 size={14} className="text-[#578088]" />
            Edit Connection
          </h4>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded text-gray-500 hover:text-white">
            <X size={14} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto minimal-scrollbar px-4 pb-1">
          <div className="mb-3">
            <label className="block text-[9px] text-gray-500 uppercase tracking-widest mb-2">Quick Presets</label>
            <div className="grid grid-cols-2 gap-1.5 max-h-28 overflow-y-auto minimal-scrollbar pr-1">
              {Object.entries(relationshipPresets).map(([key, preset]) => (
                <button
                  key={key}
                  onClick={() => {
                    setEdgeLabelInput(preset.label);
                    const matchingStyle = Object.entries(edgeStyles).find(
                      ([, style]) => style.stroke === preset.stroke
                    );
                    if (matchingStyle) {
                      setEdgeStyleInput(matchingStyle[0]);
                    }
                    setEdgeDashedInput(preset.dashed);
                  }}
                  className="flex items-center gap-1.5 px-2 py-1.5 text-[10px] text-left bg-white/5 hover:bg-white/10 rounded-lg transition-colors border border-transparent hover:border-white/20"
                >
                  <div
                    className={`w-3 h-3 rounded-full shrink-0 ${preset.dashed ? 'border-2 border-dashed' : ''}`}
                    style={{ backgroundColor: preset.stroke, borderColor: preset.stroke }}
                  />
                  <span className="text-white truncate">{preset.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mb-3">
            <label className="block text-[9px] text-gray-500 uppercase tracking-widest mb-1">
              Relationship Label
            </label>
            <input
              type="text"
              value={edgeLabelInput}
              onChange={(event) => setEdgeLabelInput(event.target.value)}
              placeholder="e.g. รัก, เกลียด, แอบชอบ..."
              className="w-full bg-black border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white outline-none focus:border-[#578088]"
            />
          </div>

          <div className="mb-3">
            <label className="block text-[9px] text-gray-500 uppercase tracking-widest mb-1">Note</label>
            <textarea
              value={edgeNoteInput}
              onChange={(event) => setEdgeNoteInput(event.target.value)}
              placeholder="รายละเอียดเพิ่มเติม (ถ้ามี)..."
              className="w-full bg-black border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white outline-none focus:border-[#578088] resize-none h-12"
            />
          </div>

          <div className="mb-3">
            <label className="block text-[9px] text-gray-500 uppercase tracking-widest mb-1.5">Line Color</label>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(edgeStyles).map(([key, style]) => (
                <button
                  key={key}
                  onClick={() => setEdgeStyleInput(key)}
                  className={`w-5 h-5 rounded-full border-2 transition-all hover:scale-110 ${
                    edgeStyleInput === key ? 'ring-2 ring-white scale-110' : 'border-white/20'
                  }`}
                  style={{ backgroundColor: style.stroke }}
                  title={style.label}
                />
              ))}
            </div>
          </div>

          <div className="mb-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={edgeDashedInput}
                onChange={(event) => setEdgeDashedInput(event.target.checked)}
                className="w-4 h-4 rounded border-white/20 bg-black text-[#578088] focus:ring-[#578088]"
              />
              <span className="text-xs text-gray-400">เส้นประ (Dashed)</span>
            </label>
          </div>
        </div>

        {/* Footer – always visible */}
        <div className="flex gap-2 p-4 pt-2 border-t border-white/10 shrink-0">
          <button
            onClick={onDeleteEdge}
            className="flex-1 py-2 bg-red-900/30 hover:bg-red-600 text-red-500 hover:text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1"
          >
            <Trash2 size={12} /> Delete
          </button>
          <button
            onClick={onApplyEdge}
            className="flex-1 py-2 bg-[#578088] hover:bg-[#578088]/80 text-white text-xs font-bold rounded-lg transition-colors"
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
