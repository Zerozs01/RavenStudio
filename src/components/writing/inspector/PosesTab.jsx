import React, { useEffect, useMemo } from "react";

const PRIORITY_CATEGORIES = ["standing", "sitting", "laying_down"];

const formatCategoryLabel = (key) =>
  String(key || "")
    .replace(/_/g, " ")
    .trim()
    .toUpperCase();

const buildCategoryOptions = (atlasMap = {}) => {
  const keys = Object.keys(atlasMap || {}).filter((key) => Array.isArray(atlasMap[key]));
  const preferred = PRIORITY_CATEGORIES.filter((key) => keys.includes(key));
  const extra = keys
    .filter((key) => !PRIORITY_CATEGORIES.includes(key))
    .sort((a, b) => a.localeCompare(b));

  return [...preferred, ...extra].map((key) => ({
    key,
    label: formatCategoryLabel(key),
    count: Array.isArray(atlasMap[key]) ? atlasMap[key].length : 0,
  }));
};

const PosesTab = ({ atlasCat, setAtlasCat, dbAtlas, insertText }) => {
  const categoryOptions = useMemo(() => buildCategoryOptions(dbAtlas), [dbAtlas]);
  const fallbackCategory = categoryOptions.find((item) => item.count > 0)?.key || categoryOptions[0]?.key || "";
  const selectedCategory = categoryOptions.some((item) => item.key === atlasCat)
    ? atlasCat
    : fallbackCategory;
  const poses = Array.isArray(dbAtlas?.[selectedCategory]) ? dbAtlas[selectedCategory] : [];

  useEffect(() => {
    if (!selectedCategory || selectedCategory === atlasCat) return;
    setAtlasCat(selectedCategory);
  }, [atlasCat, selectedCategory, setAtlasCat]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 pr-1">
        <h4 className="text-[9px] font-black text-purple-500 uppercase tracking-widest">Poses</h4>
        <select
          value={selectedCategory}
          onChange={(e) => setAtlasCat(e.target.value)}
          className="bg-[#111] text-[8px] text-gray-400 border border-white/10 rounded px-1 py-0.5 outline-none max-w-[9.5rem]"
        >
          {categoryOptions.map((category) => (
            <option key={category.key} value={category.key}>
              {category.label}
              {` (${category.count})`}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {poses.map((pose) => (
          <button
            key={pose.id || pose.name}
            onClick={() => insertText(`[ท่า ${pose.name}]`)}
            className="aspect-square flex flex-col items-start justify-start gap-1 bg-[#151515] hover:bg-purple-900/20 border border-white/5 hover:border-purple-500/50 rounded-lg group transition-all p-1.5"
            title={pose.name}
          >
            <div className="relative w-full h-10 rounded-md overflow-hidden border border-white/10 bg-[#0b0b0b] flex items-center justify-center">
              {pose.thumbnail ? (
                <img
                  src={pose.thumbnail}
                  alt={pose.name || "Pose thumbnail"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-base group-hover:scale-110 transition-transform">
                  {pose.icon || "✨"}
                </span>
              )}
              {pose.thumbnail && (
                <span className="absolute bottom-0.5 right-1 text-[9px] leading-none drop-shadow-[0_0_4px_rgba(0,0,0,1)]">
                  {pose.icon || "✨"}
                </span>
              )}
            </div>
            <span className="w-full text-left text-[8px] leading-tight text-gray-300 truncate">
              {pose.name || "Untitled pose"}
            </span>
          </button>
        ))}
        {poses.length === 0 && (
          <span className="text-[8px] text-gray-600 col-span-4 text-center py-2">No poses found</span>
        )}
      </div>
    </div>
  );
};

export default PosesTab;
