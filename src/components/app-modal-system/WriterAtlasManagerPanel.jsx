import React, { useMemo } from "react";
import { Edit3, Plus, Sparkles, Trash2 } from "lucide-react";
import { requireIpcRenderer } from "../../utils/electronBridge";

const ipcRenderer = requireIpcRenderer();

const WriterAtlasManagerPanel = ({
  modals,
  dbAtlas,
  loadVault,
  deleteVaultItem,
  setModals,
  insertText,
}) => {
  const categories = useMemo(
    () =>
      Object.entries(dbAtlas || {}).filter(
        ([, poses]) => Array.isArray(poses) && poses.length > 0
      ),
    [dbAtlas]
  );

  if (modals.active !== "atlasManager") return null;

  const handleDelete = async (pose) => {
    if (!pose?.id || typeof deleteVaultItem !== "function") return;

    let confirmed = false;
    try {
      if (ipcRenderer) {
        confirmed = await ipcRenderer.invoke("dialog:confirm", {
          message: `Delete atlas pose "${pose.name || "this pose"}"?`,
        });
      } else if (typeof window !== "undefined" && typeof window.confirm === "function") {
        confirmed = window.confirm(`Delete atlas pose "${pose.name || "this pose"}"?`);
      }
    } catch (error) {
      console.error("Failed to confirm atlas pose delete:", error);
    }

    if (!confirmed) return;

    try {
      await deleteVaultItem("atlas", pose.id);
      if (typeof loadVault === "function") await loadVault();
    } catch (error) {
      console.error("Failed to delete atlas pose:", error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 rounded-[2rem] border border-white/8 bg-[#090909] px-5 py-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.24em] text-violet-300">
            Pose Library
          </p>
          <p className="text-[11px] text-gray-500">
            จัดการชุด pose ที่ใช้ในแท็บ Poses ได้จากตรงนี้
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModals({ active: "addPose", data: null })}
          className="inline-flex items-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/12 px-4 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-violet-100 hover:bg-violet-500/22 transition-colors"
        >
          <Plus size={12} />
          New Pose
        </button>
      </div>

      {categories.length === 0 ? (
        <div className="rounded-[2rem] border border-dashed border-white/10 bg-[#090909] px-6 py-12 text-center">
          <p className="text-[11px] font-black uppercase tracking-[0.22em] text-gray-500">
            No poses yet
          </p>
        </div>
      ) : (
        categories.map(([category, poses]) => (
          <div key={category} className="space-y-3">
            <div className="flex items-center justify-between border-b border-white/6 pb-2">
              <h4 className="text-[10px] font-black uppercase tracking-[0.28em] text-fuchsia-300">
                {String(category).replace(/_/g, " ")}
              </h4>
              <span className="text-[10px] font-mono text-gray-600">{poses.length} poses</span>
            </div>

            <div className="grid grid-cols-3 gap-4">
              {poses.map((pose) => (
                <div
                  key={pose.id || pose.name}
                  className="rounded-[1.75rem] border border-white/8 bg-[#0b0b0b] p-4 transition-colors hover:border-violet-500/35"
                >
                  <div className="mb-3 flex h-28 items-center justify-center overflow-hidden rounded-2xl border border-white/8 bg-black">
                    {pose.thumbnail ? (
                      <img
                        src={pose.thumbnail}
                        alt={pose.name || "Pose thumbnail"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-5xl">{pose.icon || "✨"}</span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <p className="text-sm font-black text-white">{pose.name || "Untitled pose"}</p>
                    <p className="text-[10px] text-gray-500">{pose.target || "No target"}</p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => insertText?.(`[ท่า ${pose.name}]`)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-fuchsia-500/20 bg-fuchsia-500/10 px-3 py-2 text-[10px] font-black uppercase tracking-[0.14em] text-fuchsia-100 hover:bg-fuchsia-500/18 transition-colors"
                    >
                      <Sparkles size={11} />
                      Apply
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setModals({ active: "editPose", data: pose })}
                        className="rounded-lg p-2 text-violet-300 hover:bg-violet-500/10 transition-colors"
                        title="Edit pose"
                      >
                        <Edit3 size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(pose)}
                        className="rounded-lg p-2 text-fuchsia-300 hover:bg-fuchsia-700/10 transition-colors"
                        title="Delete pose"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default WriterAtlasManagerPanel;
