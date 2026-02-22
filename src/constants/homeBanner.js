export const DEFAULT_HOME_BANNER_URL =
  "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1600";
export const DEFAULT_HOME_BANNER_MASK_OPACITY = 0.2;
export const MIN_HOME_BANNER_MASK_OPACITY = 0;
export const MAX_HOME_BANNER_MASK_OPACITY = 0.6;
export const DEFAULT_HOME_BANNER_POSITION = { x: 50, y: 50 };
export const MIN_HOME_BANNER_POSITION = 0;
export const MAX_HOME_BANNER_POSITION = 100;

export const normalizeHomeBannerUrl = (value) =>
  typeof value === "string" && value.trim() ? value.trim() : DEFAULT_HOME_BANNER_URL;

export const normalizeHomeBannerMaskOpacity = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return DEFAULT_HOME_BANNER_MASK_OPACITY;
  return Math.min(MAX_HOME_BANNER_MASK_OPACITY, Math.max(MIN_HOME_BANNER_MASK_OPACITY, numeric));
};

const normalizeHomeBannerPositionAxis = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 50;
  return Math.min(MAX_HOME_BANNER_POSITION, Math.max(MIN_HOME_BANNER_POSITION, numeric));
};

export const normalizeHomeBannerPosition = (position) => ({
  x: normalizeHomeBannerPositionAxis(position?.x),
  y: normalizeHomeBannerPositionAxis(position?.y),
});
