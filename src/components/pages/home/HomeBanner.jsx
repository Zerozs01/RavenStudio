import React from "react";

const HomeBanner = ({ title, onChangeCover }) => {
  return (
    <div className="relative h-48 mb-8 rounded-[2.5rem] overflow-hidden bg-gradient-to-br from-indigo-900/30 via-purple-900/20 to-black border border-white/5 shadow-2xl group">
      <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1200')] bg-cover bg-center opacity-30 group-hover:opacity-40 transition-opacity"></div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent"></div>
      <div className="absolute bottom-6 left-8 z-10">
        <h1 className="text-5xl font-black italic text-white tracking-tighter mb-2">{title}</h1>
        <span className="text-sm text-gray-400 uppercase tracking-widest font-bold">
          Local Private Workspace
        </span>
      </div>
      <button
        onClick={onChangeCover}
        className="absolute top-4 right-4 px-4 py-2 bg-black/50 text-white/70 text-[10px] uppercase font-black rounded-full border border-white/10 opacity-0 group-hover:opacity-100 transition-all hover:bg-white hover:text-black"
      >
        Change Cover
      </button>
    </div>
  );
};

export default HomeBanner;
