import React from "react";
import { GitGraph, RefreshCw } from "lucide-react";

const AtlasModalGroup = ({ modals, closeModals, saveToVault }) => {
  if (modals.active === "editPose" || modals.active === "addPose") {
    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const data = {
            id: modals.data?.id,
            name: fd.get("name"),
            target: fd.get("target"),
            desc: fd.get("desc"),
            icon: fd.get("icon") || "✨",
            category: fd.get("category"),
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
              defaultValue={modals.data?.category || "standing"}
              className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-lg font-black uppercase"
            >
              <option value="standing">STANDING</option>
              <option value="sitting">SITTING</option>
              <option value="laying_down">LAYING DOWN</option>
            </select>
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
