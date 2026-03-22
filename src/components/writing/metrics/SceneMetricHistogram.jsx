import React from "react";

const SceneMetricHistogram = ({
  entries = [],
  className = "",
  titlePrefix = "Scene metric histogram",
}) => {
  if (!entries.length) return null;

  return (
    <div
      className={`rounded-[1rem] border border-[#232834] bg-[linear-gradient(180deg,rgba(12,13,17,0.94),rgba(8,9,12,0.96))] px-3 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.02)] ${className}`.trim()}
    >
      <div className="grid grid-cols-5 gap-2.5">
        {entries.map((entry) => {
          const height = Math.max(12, Math.round((entry.value / 5) * 62));

          return (
            <div
              key={entry.key}
              className="flex flex-col items-center gap-1"
              title={`${titlePrefix}: ${entry.label} ${entry.value}/5`}
            >
              <div className="flex h-[4.8rem] w-full items-end justify-center rounded-[0.8rem] bg-white/[0.03] px-1.5 pb-1.5">
                <div
                  className="flex w-full items-start justify-center rounded-[0.5rem] pt-1 shadow-[0_8px_20px_rgba(0,0,0,0.18)]"
                  style={{
                    height,
                    background: `linear-gradient(180deg, ${entry.color}, ${entry.color}aa)`,
                    boxShadow: `0 0 14px ${entry.color}22`,
                  }}
                >
                  <span className="text-[9px] font-black leading-none text-white">
                    {entry.value}
                  </span>
                </div>
              </div>
              <span
                className="text-[8px] font-black uppercase tracking-[0.12em]"
                style={{ color: entry.color }}
              >
                {entry.badge}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SceneMetricHistogram;
