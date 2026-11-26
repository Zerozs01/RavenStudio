/**
 * Shared font list used by both Writer Page (EditorToolbar) and Canvas Text Boxes.
 * Keeps typography options 100% consistent across writing and visual plotting modes.
 */
export const WRITER_FONTS = [
  { name: "Default", value: "" },
  { name: "Sarabun", value: "Sarabun" },
  { name: "Kanit", value: "Kanit" },
  { name: "Mitr", value: "Mitr" },
  { name: "Supermarket", value: "RavenSupermarket" },
  { name: "Mahaniyom", value: "RavenMahaniyom" },
];

export const LEGACY_TEXT_SIZE_PX = {
  "text-xs": 12,
  "text-sm": 14,
  "text-base": 16,
  "text-lg": 18,
  "text-xl": 20,
};

export const resolveCanvasFontSizePx = (data = {}, fallback = 16) => {
  const numeric = Number(data?.fontSizePx);
  if (Number.isFinite(numeric) && numeric >= 8) {
    return Math.min(160, Math.round(numeric));
  }
  if (typeof data?.fontSize === "string" && LEGACY_TEXT_SIZE_PX[data.fontSize]) {
    return LEGACY_TEXT_SIZE_PX[data.fontSize];
  }
  return fallback;
};

export default WRITER_FONTS;
