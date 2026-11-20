import React from "react";
import {
  DEFAULT_HOME_BANNER_MASK_OPACITY,
  DEFAULT_HOME_BANNER_POSITION,
  DEFAULT_HOME_BANNER_URL,
  normalizeHomeBannerMaskOpacity,
  normalizeHomeBannerPosition,
  normalizeHomeBannerUrl,
} from "../../../constants/homeBanner";

const HomeBanner = ({
  coverImage,
  maskOpacity,
  position,
  onChangeCover,
  rightAction = null,
  children,
}) => {
  const resolvedCover = normalizeHomeBannerUrl(coverImage || DEFAULT_HOME_BANNER_URL);
  const resolvedMaskOpacity = normalizeHomeBannerMaskOpacity(
    maskOpacity ?? DEFAULT_HOME_BANNER_MASK_OPACITY
  );
  const resolvedPosition = normalizeHomeBannerPosition(position ?? DEFAULT_HOME_BANNER_POSITION);

  return (
    <div className="relative h-[8rem] mb-2 bg-[#0a0a0a] border-b border-white/5 shadow-2xl group">
      <div className="absolute inset-0 overflow-hidden">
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
      </div>

      <button
        onClick={onChangeCover}
        className="absolute top-3 right-4 z-20 px-4 py-1.5 bg-black/60 text-white/90 text-[10px] uppercase font-black rounded-full border border-white/20 opacity-0 group-hover:opacity-100 transition-all hover:bg-white hover:text-black shadow-lg"
      >
        Cover Settings
      </button>

      {children && (
        <div className="absolute inset-x-0 bottom-1.5 z-10 flex justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto max-w-[72%]">{children}</div>
        </div>
      )}

      {rightAction && (
        <div className="absolute bottom-1.5 right-4 z-30">{rightAction}</div>
      )}
    </div>
  );
};

export default HomeBanner;
