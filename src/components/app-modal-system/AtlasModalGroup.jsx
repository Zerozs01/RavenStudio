import React, { useEffect, useRef, useState } from "react";
import { GitGraph, RefreshCw } from "lucide-react";

const ATLAS_CATEGORY_OPTIONS = [
  { value: "standing", label: "STANDING" },
  { value: "sitting", label: "SITTING" },
  { value: "laying_down", label: "LAYING DOWN" },
  { value: "custom", label: "CUSTOM" },
];

const readImageAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("Unable to read file"));
    reader.readAsDataURL(file);
  });

const AtlasModalGroup = ({ modals, closeModals, saveToVault }) => {
  const fileInputRef = useRef(null);
  const [thumbnailPreview, setThumbnailPreview] = useState("");
  const [categoryValue, setCategoryValue] = useState("standing");
  const [customCategory, setCustomCategory] = useState("");

  useEffect(() => {
    if (modals.active !== "editPose" && modals.active !== "addPose") return;

    const savedCategory = String(
      modals.data?.category || modals.data?.type || "standing"
    ).trim();
    const isKnownCategory = ATLAS_CATEGORY_OPTIONS.some(
      (option) => option.value === savedCategory
    );

    setCategoryValue(isKnownCategory ? savedCategory : "custom");
    setCustomCategory(isKnownCategory ? "" : savedCategory);
    setThumbnailPreview(modals.data?.thumbnail || "");
  }, [modals.active, modals.data]);

  if (modals.active === "editPose" || modals.active === "addPose") {
    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const resolvedCategory =
            categoryValue === "custom"
              ? String(customCategory || "").trim() || "uncategorized"
              : categoryValue;
          const data = {
            id: modals.data?.id,
            name: fd.get("name"),
            target: fd.get("target"),
            desc: fd.get("desc"),
            icon: fd.get("icon") || "✨",
            category: resolvedCategory,
            type: resolvedCategory,
            thumbnail: String(fd.get("thumbnail") || "").trim(),
          };
          await saveToVault("atlas", data);
        }}
        className="space-y-10 animate-in slide-in-from-bottom-4"
      >
        <div className="grid grid-cols-2 gap-10">
          <div>
            <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">
              Pose Identity
            </label>
            <input
              name="name"
              type="text"
              defaultValue={modals.data?.name || ""}
              className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-lg font-black"
              required
            />
          </div>
          <div>
            <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">
              Target Area
            </label>
            <input
              name="target"
              type="text"
              defaultValue={modals.data?.target || ""}
              className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-lg font-black"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-10">
          <div>
            <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">
              Icon (Emoji)
            </label>
            <input
              name="icon"
              type="text"
              defaultValue={modals.data?.icon || "🧘"}
              className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-2xl font-black text-center"
            />
          </div>
          <div>
            <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">
              Category
            </label>
            <select
              name="category"
              value={categoryValue}
              onChange={(e) => setCategoryValue(e.target.value)}
              className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-lg font-black uppercase"
            >
              {ATLAS_CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {categoryValue === "custom" && (
              <input
                type="text"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                className="mt-3 w-full bg-black border border-white/5 rounded-2xl p-4 text-white outline-none focus:border-indigo-600 shadow-inner text-sm"
                placeholder="custom category key"
                required
              />
            )}
          </div>
        </div>
        <div className="space-y-4">
          <label className="text-[10px] font-black text-gray-600 block uppercase tracking-[0.2em]">
            Thumbnail
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              try {
                const dataUrl = await readImageAsDataUrl(file);
                setThumbnailPreview(dataUrl);
              } catch (error) {
                console.error("Failed to read atlas thumbnail:", error);
              } finally {
                event.target.value = "";
              }
            }}
          />
          <div className="grid grid-cols-[1fr_auto] gap-3">
            <input
              name="thumbnail"
              type="text"
              value={thumbnailPreview}
              onChange={(e) => setThumbnailPreview(e.target.value)}
              className="w-full bg-black border border-white/5 rounded-2xl p-4 text-white outline-none focus:border-indigo-600 shadow-inner text-sm font-mono"
              placeholder="https://... or data:image/..."
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 rounded-2xl bg-[#141414] border border-white/10 text-[11px] font-black text-gray-200 hover:text-white hover:border-indigo-500/60 transition-colors uppercase"
            >
              Upload
            </button>
          </div>
          <div className="h-28 w-full rounded-2xl overflow-hidden border border-white/10 bg-[#080808] flex items-center justify-center">
            {thumbnailPreview ? (
              <img
                src={thumbnailPreview}
                alt="Pose thumbnail preview"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-[10px] font-black text-gray-600 uppercase tracking-[0.18em]">
                No Thumbnail
              </span>
            )}
          </div>
        </div>
        <div>
          <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">
            Mechanics & Physics
          </label>
          <textarea
            name="desc"
            defaultValue={modals.data?.desc || ""}
            className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-indigo-600 h-52 resize-none shadow-inner text-lg italic"
          />
        </div>
        <button
          type="submit"
          className="w-full bg-indigo-600 text-white font-black py-7 rounded-[2.5rem] shadow-2xl shadow-indigo-900/40 uppercase tracking-widest text-xl"
        >
          Save Physical Artifact
        </button>
      </form>
    );
  }

  if (modals.active === "timelineConfig") {
    return (
      <div className="space-y-12 animate-in slide-in-from-bottom-4">
        <div className="p-12 bg-black/50 border border-white/5 rounded-[3.5rem] relative overflow-hidden shadow-inner">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <GitGraph size={150} />
          </div>
          <h4 className="text-[11px] font-black mb-10 text-indigo-400 uppercase tracking-[0.4em]">
            Power Dynamics Graph Simulation
          </h4>
          <div className="h-10 w-full bg-[#111] rounded-full overflow-hidden border border-white/10 p-2 shadow-inner">
            <div
              className="h-full bg-gradient-to-r from-red-600 via-indigo-600 to-indigo-900 rounded-full shadow-[0_0_35px_indigo]"
              style={{ width: "72%" }}
            ></div>
          </div>
          <div className="flex justify-between text-[12px] mt-8 font-black uppercase text-gray-500 tracking-[0.2em] px-4">
            <span>SUB STATUS: MAY</span>
            <span>DOM STATUS: BOSS</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-8">
          <button
            onClick={closeModals}
            className="py-7 bg-[#111] border border-white/5 rounded-[3rem] text-[12px] font-black uppercase text-white hover:bg-white hover:text-black transition-all shadow-2xl"
          >
            Insert Milestone
          </button>
          <button
            onClick={closeModals}
            className="py-7 bg-[#111] border border-white/5 rounded-[3rem] text-[12px] font-black uppercase text-white hover:bg-white hover:text-black transition-all shadow-2xl"
          >
            Link Context
          </button>
        </div>
      </div>
    );
  }

  if (modals.active === "connections") {
    return (
      <div className="space-y-10 animate-in zoom-in-95">
        <div className="p-10 bg-black rounded-[3.5rem] border border-indigo-900/30 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 opacity-5">
            <RefreshCw size={120} />
          </div>
          <h4 className="text-2xl font-black text-indigo-500 mb-10 italic uppercase tracking-tighter">
            Impact Links for "{modals.data?.title}"
          </h4>
          <div className="space-y-6">
            <div className="flex items-center justify-between p-7 bg-white/5 rounded-[2rem] border border-white/5">
              <span className="text-lg font-black text-white italic">Target A: May</span>
              <span className="text-[11px] text-green-500 font-mono font-black uppercase tracking-widest bg-green-950/20 px-4 py-1.5 rounded-full">
                BROKEN
              </span>
            </div>
            <div className="flex items-center justify-between p-7 bg-white/5 rounded-[2rem] border border-white/5">
              <span className="text-lg font-black text-white italic">Context Type</span>
              <span className="text-[11px] text-gray-400 font-mono font-black uppercase tracking-widest bg-white/5 px-4 py-1.5 rounded-full">
                OWNER/PET
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default AtlasModalGroup;
