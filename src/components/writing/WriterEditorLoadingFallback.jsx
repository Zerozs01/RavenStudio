import React, { useMemo } from "react";

const WRITER_QUOTES = [
  "Write while the flame is hot.",
  "First draft: just tell the story.",
  "Words first. Perfection later.",
  "A scene becomes real when you finish it.",
];

const WriterEditorLoadingFallback = () => {
  const quote = useMemo(() => {
    const index = Math.floor(Date.now() / 1000) % WRITER_QUOTES.length;
    return WRITER_QUOTES[index];
  }, []);

  return (
    <div className="h-full flex items-center justify-center px-8">
      <div className="w-full max-w-2xl space-y-6">
        <div className="space-y-3 animate-pulse">
          <div className="h-3 w-32 rounded bg-white/10" />
          <div className="h-3 w-full rounded bg-white/5" />
          <div className="h-3 w-[92%] rounded bg-white/5" />
          <div className="h-3 w-[88%] rounded bg-white/5" />
          <div className="h-3 w-[80%] rounded bg-white/5" />
        </div>

        <div className="border border-white/10 rounded-xl bg-black/20 px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.2em] text-indigo-300/80 mb-1">
            RavenStudio
          </p>
          <p className="text-xs text-gray-400 italic">"{quote}"</p>
        </div>
      </div>
    </div>
  );
};

export default WriterEditorLoadingFallback;
