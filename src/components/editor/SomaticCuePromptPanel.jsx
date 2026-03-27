import React from "react";
import { HeartPulse, Sparkles, X } from "lucide-react";

const SomaticCuePromptPanel = ({
  analysis,
  suggestions,
  loading,
  onInsertSuggestion,
  onDismiss,
}) => {
  if (!analysis?.hasPrompt) return null;

  return (
    <div className="mb-4 rounded-[1.35rem] border border-[#2b3040] bg-[linear-gradient(180deg,rgba(15,16,22,0.98),rgba(10,11,15,0.98))] px-4 py-3 shadow-[0_18px_34px_rgba(0,0,0,0.2)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <HeartPulse size={13} className="text-fuchsia-300" />
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-fuchsia-200/90">
              Somatic Cue Prompt
            </p>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-gray-300">
            {analysis.primaryIntent?.prompt}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {analysis.matches.slice(0, 3).map((match, index) => (
              <span
                key={`${match.word}-${index}`}
                className="rounded-full border border-amber-400/20 bg-amber-500/12 px-2 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-amber-100"
              >
                {match.word}
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.02] text-gray-500 transition-colors hover:border-white/15 hover:text-white"
          title="Dismiss somatic prompt"
        >
          <X size={14} />
        </button>
      </div>

      <div className="mt-3 rounded-2xl border border-[#232837] bg-[#0d1016]/90 px-3 py-3">
        <div className="mb-2 flex items-center gap-2">
          <Sparkles size={12} className="text-cyan-300" />
          <p className="text-[9px] font-black uppercase tracking-[0.18em] text-gray-500">
            Try a body-forward cue
          </p>
        </div>

        {loading ? (
          <p className="text-[10px] text-gray-500">Loading vocabulary suggestions...</p>
        ) : suggestions.length === 0 ? (
          <p className="text-[10px] text-gray-500">
            ยังไม่เจอคำจาก vocabulary ที่ตรงพอ ลองขยับไปที่ลมหายใจ ชีพจร กล้ามเนื้อ หรือการกลืนแทน
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {suggestions.map((suggestion) => (
              <button
                key={`${suggestion.category}-${suggestion.word}`}
                type="button"
                onClick={() => onInsertSuggestion(suggestion.word)}
                className="rounded-full border border-cyan-400/18 bg-cyan-500/[0.08] px-3 py-1.5 text-[10px] font-black tracking-[0.12em] text-cyan-100 transition-all hover:border-cyan-300/30 hover:bg-cyan-500/[0.16]"
                title={`${suggestion.word} • ${suggestion.category}`}
              >
                {suggestion.word}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SomaticCuePromptPanel;
