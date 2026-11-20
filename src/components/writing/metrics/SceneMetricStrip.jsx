import React from "react";

const parseHexColor = (color) => {
  if (typeof color !== "string") return null;
  const sanitized = color.replace("#", "");
  const normalized =
    sanitized.length === 3
      ? sanitized
          .split("")
          .map((char) => `${char}${char}`)
          .join("")
      : sanitized;

  if (!/^[0-9a-f]{6}$/i.test(normalized)) return null;

  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16),
  };
};

const tintColorWithShadow = (color, factor = 0.72, alpha = 1) => {
  const rgb = parseHexColor(color);
  if (!rgb) return color;

  return `rgba(${Math.round(rgb.r * factor)}, ${Math.round(rgb.g * factor)}, ${Math.round(rgb.b * factor)}, ${alpha})`;
};

const VARIANT_STYLES = {
  compact: {
    container: "flex flex-wrap items-center gap-1.5",
    chip: "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5",
    badge: "text-[7px] font-black uppercase tracking-[0.14em]",
    value: "text-[9px] font-black leading-none",
    tone: "soft",
  },
  summary: {
    container: "flex flex-wrap items-center gap-1.5",
    chip: "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 shadow-[0_10px_18px_rgba(0,0,0,0.14)]",
    badge: "text-[7px] font-black uppercase tracking-[0.14em]",
    value: "text-[9px] font-black leading-none",
    tone: "solid",
  },
  card: {
    container: "flex flex-wrap items-center gap-1.5",
    chip: "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 bg-black/20",
    badge: "text-[7px] font-black uppercase tracking-[0.14em]",
    value: "text-[9px] font-black leading-none",
    tone: "soft",
  },
};

const SceneMetricStrip = ({
  entries = [],
  variant = "compact",
  className = "",
  titlePrefix = "Scene metric",
}) => {
  const styles = VARIANT_STYLES[variant] || VARIANT_STYLES.compact;
  const useSolidTone = styles.tone === "solid";

  return (
    <div className={`${styles.container} ${className}`.trim()}>
      {entries.map((entry) => {
        const chipStyle = useSolidTone
          ? {
              borderColor: tintColorWithShadow(entry.color, 0.92, 0.95),
              background: `linear-gradient(180deg, ${tintColorWithShadow(entry.color, 0.78, 0.96)}, ${tintColorWithShadow(entry.color, 0.58, 0.94)})`,
              boxShadow:
                "inset 0 1px 0 rgba(255,255,255,0.08), 0 12px 18px rgba(0,0,0,0.18)",
            }
          : {
              borderColor: `${entry.color}33`,
              backgroundColor: `${entry.color}10`,
            };

        return (
          <div
            key={entry.key}
            className={styles.chip}
            title={`${titlePrefix}: ${entry.label} ${entry.value}/5`}
            style={chipStyle}
          >
            <div
              className={styles.badge}
              style={{ color: useSolidTone ? "#ffffff" : entry.color }}
            >
              {entry.badge}
            </div>
            <div
              className={styles.value}
              style={{ color: useSolidTone ? "#ffffff" : `${entry.color}` }}
            >
              {entry.value}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default SceneMetricStrip;
