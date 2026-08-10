import React from "react";
import {
  DEFAULT_HOME_BANNER_MASK_OPACITY,
  DEFAULT_HOME_BANNER_POSITION,
  DEFAULT_HOME_BANNER_URL,
  normalizeHomeBannerMaskOpacity,
  normalizeHomeBannerPosition,
  normalizeHomeBannerUrl,
} from "../../../constants/homeBanner";

const HomeBanner = ({ coverImage, maskOpacity, position, onChangeCover }) => {
  const resolvedCover = normalizeHomeBannerUrl(coverImage || DEFAULT_HOME_BANNER_URL);
  const resolvedMaskOpacity = normalizeHomeBannerMaskOpacity(
    maskOpacity ?? DEFAULT_HOME_BANNER_MASK_OPACITY
  );
  const resolvedPosition = normalizeHomeBannerPosition(position ?? DEFAULT_HOME_BANNER_POSITION);

  return (
    <div className="relative h-[8rem] mb-6 overflow-hidden bg-[#0a0a0a] border-b border-white/5 shadow-2xl group electron-drag">
      <div
        className="absolute inset-0 bg-cover bg-center opacity-100 transition-opacity"
        style={{
          backgroundImage: `url('${resolvedCover}')`,
          backgroundPosition: `${resolvedPosition.x}% ${resolvedPosition.y}%`,
        }}
      ></div>
      <div
        className="absolute inset-0 transition-colors"
        style={{ backgroundColor: `rgba(0, 0, 0, ${resolvedMaskOpacity})` }}
      ></div>
      <button
        onClick={onChangeCover}
        className="absolute top-4 right-36 px-4 py-2 bg-black/60 text-white/90 text-[10px] uppercase font-black rounded-full border border-white/20 opacity-0 group-hover:opacity-100 transition-all hover:bg-white hover:text-black shadow-lg"
      >
        Cover Settings
      </button>
    </div>
  );
};

export default HomeBanner;
