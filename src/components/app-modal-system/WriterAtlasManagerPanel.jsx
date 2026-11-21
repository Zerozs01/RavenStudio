import React, { useMemo } from "react";
import { Edit3, Plus, Sparkles, Trash2 } from "lucide-react";
import { requireIpcRenderer, resolveVaultUrl } from "../../utils/electronBridge";
import {
  WORLD_BUILDER_LAYER_DEFINITIONS,
  getFilledWorldBuilderLayerCount,
  isWorldTemplate,
  normalizeWorldBuilder,
} from "../../utils/atlasWorldBuilder";

const ipcRenderer = requireIpcRenderer();

const WriterAtlasManagerPanel = ({
  modals,
  dbAtlas,
  loadVault,
  deleteVaultItem,
  setModals,
  insertText,
}) => {
  const flattenedAtlas = useMemo(
    () =>
      Object.values(dbAtlas || {}).flatMap((items) =>
        Array.isArray(items) ? items : [],
      ),
    [dbAtlas],
  );

  const worldTemplates = useMemo(
    () =>
      flattenedAtlas
        .filter((item) => isWorldTemplate(item))
        .sort((a, b) => String(a?.name || "").localeCompare(String(b?.name || ""))),
    [flattenedAtlas],
  );

  const categories = useMemo(
    () =>
      Object.entries(dbAtlas || {})
        .map(([category, poses]) => [
          category,
          Array.isArray(poses) ? poses.filter((item) => !isWorldTemplate(item)) : [],
        ])
        .filter(([, poses]) => poses.length > 0),
    [dbAtlas],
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
      <div className="rounded-[2rem] border border-[#2a2e39] bg-[linear-gradient(180deg,rgba(17,15,24,0.96),rgba(9,10,14,0.98))] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.02)]">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.24em] text-fuchsia-200/90">
              6-Layer World Builder
            </p>
            <p className="text-[11px] text-gray-500">
              เก็บ The Trap, moral dilemma และ constraint loop ของโลกไว้ใช้อ้างอิงระหว่างเขียน
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModals({ active: "addWorldTemplate", data: null })}
            className="inline-flex items-center gap-2 rounded-xl border border-[#454c5a] bg-[linear-gradient(135deg,rgba(71,52,180,0.92),rgba(120,54,170,0.9))] px-4 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-white transition-all hover:border-[#596174] hover:brightness-110"
          >
            <Plus size={12} />
            New Template
          </button>
        </div>

        {worldTemplates.length === 0 ? (
          <div className="rounded-[1.7rem] border border-dashed border-[#313541] bg-[linear-gradient(180deg,rgba(12,13,18,0.98),rgba(8,9,12,0.98))] px-5 py-8 text-center">
            <p className="text-[10px] font-black uppercase tracking-[0.22em] text-gray-500">
              No world templates yet
            </p>
            <p className="mt-2 text-[11px] text-gray-600">
              สร้าง template แรงกดของโลกไว้ใช้อ้างอิงกับ scene metrics และ symbolic beats
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {worldTemplates.map((template) => {
              const worldBuilder = normalizeWorldBuilder(template.worldBuilder);
              const filledLayerCount = getFilledWorldBuilderLayerCount(worldBuilder);

              return (
                <div
                  key={template.id || template.name}
                  className="rounded-[1.75rem] border border-[#2d313a] bg-[linear-gradient(180deg,rgba(15,15,18,0.98),rgba(10,10,14,0.98))] p-4 shadow-[0_18px_40px_rgba(0,0,0,0.16)]"
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#343948] bg-[linear-gradient(180deg,rgba(21,22,29,0.98),rgba(10,11,15,0.98))] text-lg">
                          {template.icon || "🧭"}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-black text-white">
                            {template.name || "Untitled template"}
                          </p>
                          <p className="text-[10px] text-gray-500">
                            {filledLayerCount}/6 layers mapped
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setModals({ active: "editWorldTemplate", data: template })
                        }
                        className="rounded-lg border border-transparent p-2 text-violet-300 transition-all hover:border-violet-500/16 hover:bg-violet-500/8"
                        title="Edit world template"
                      >
                        <Edit3 size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(template)}
                        className="rounded-lg border border-transparent p-2 text-fuchsia-300 transition-all hover:border-fuchsia-500/16 hover:bg-fuchsia-700/8"
                        title="Delete world template"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="rounded-2xl border border-[#292e39] bg-[linear-gradient(180deg,rgba(12,13,19,0.98),rgba(9,10,14,0.98))] px-3 py-2">
                      <p className="text-[9px] font-black uppercase tracking-[0.16em] text-amber-300/90">
                        The Trap
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-gray-300">
                        {worldBuilder.trap || template.desc || "No trap defined yet"}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-2xl border border-[#292e39] bg-black/20 px-3 py-2">
                        <p className="text-[9px] font-black uppercase tracking-[0.16em] text-sky-300/90">
                          Dilemma
                        </p>
                        <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-gray-400">
                          {worldBuilder.dilemma || "No moral dilemma mapped yet"}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-[#292e39] bg-black/20 px-3 py-2">
                        <p className="text-[9px] font-black uppercase tracking-[0.16em] text-fuchsia-300/90">
                          Constraint Loop
                        </p>
                        <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-gray-400">
                          {worldBuilder.constraintLoop || "No loop mapped yet"}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {WORLD_BUILDER_LAYER_DEFINITIONS.map((layer) => {
                        const isFilled = Boolean(worldBuilder[layer.key]);
                        return (
                          <span
                            key={`${template.id || template.name}-${layer.key}`}
                            className="rounded-full border px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.14em]"
                            style={{
                              color: isFilled ? "#ffffff" : `${layer.accent}aa`,
                              borderColor: `${layer.accent}${isFilled ? "66" : "2a"}`,
                              background: isFilled
                                ? `linear-gradient(135deg, ${layer.accent}, rgba(17,18,22,0.98))`
                                : "rgba(14,15,20,0.96)",
                            }}
                          >
                            {layer.label}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-4 rounded-[2rem] border border-[#2a2e39] bg-[linear-gradient(180deg,rgba(17,15,24,0.96),rgba(9,10,14,0.98))] px-5 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.02)]">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.24em] text-violet-200/90">
            Pose Library
          </p>
          <p className="text-[11px] text-gray-500">
            จัดการชุด pose ที่ใช้ในแท็บ Poses ได้จากตรงนี้
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModals({ active: "addPose", data: null })}
          className="inline-flex items-center gap-2 rounded-xl border border-[#454c5a] bg-[linear-gradient(135deg,rgba(71,52,180,0.92),rgba(120,54,170,0.9))] px-4 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-white hover:border-[#596174] hover:brightness-110 transition-all"
        >
          <Plus size={12} />
          New Pose
        </button>
      </div>

      {categories.length === 0 ? (
        <div className="rounded-[2rem] border border-dashed border-[#343948] bg-[linear-gradient(180deg,rgba(14,14,20,0.92),rgba(8,9,13,0.98))] px-6 py-12 text-center">
          <p className="text-[11px] font-black uppercase tracking-[0.22em] text-gray-500">
            No poses yet
          </p>
        </div>
      ) : (
        categories.map(([category, poses]) => (
          <div key={category} className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#232733] pb-2">
              <h4 className="text-[10px] font-black uppercase tracking-[0.28em] text-fuchsia-200/90">
                {String(category).replace(/_/g, " ")}
              </h4>
              <span className="text-[10px] font-mono text-gray-600">{poses.length} poses</span>
            </div>

            <div className="grid grid-cols-3 gap-4">
              {poses.map((pose) => (
                <div
                  key={pose.id || pose.name}
                  className="rounded-[1.75rem] border border-[#2d313a] bg-[linear-gradient(180deg,rgba(15,15,18,0.98),rgba(10,10,14,0.98))] p-4 transition-all shadow-[0_18px_40px_rgba(0,0,0,0.16)] hover:border-[#434b5a] hover:bg-[linear-gradient(180deg,rgba(18,18,24,0.98),rgba(11,11,15,0.98))]"
                >
                  <div className="mb-3 flex h-28 items-center justify-center overflow-hidden rounded-2xl border border-[#2d313a] bg-[linear-gradient(180deg,rgba(8,9,12,0.98),rgba(5,6,9,0.98))]">
                    {pose.thumbnail ? (
                      <img
                        src={resolveVaultUrl(pose.thumbnail)}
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
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#4e3657] bg-[linear-gradient(135deg,rgba(94,37,115,0.92),rgba(53,20,70,0.96))] px-3 py-2 text-[10px] font-black uppercase tracking-[0.14em] text-fuchsia-50 hover:border-[#62436d] hover:brightness-110 transition-all"
                    >
                      <Sparkles size={11} />
                      Apply
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setModals({ active: "editPose", data: pose })}
                        className="rounded-lg border border-transparent p-2 text-violet-300 hover:border-violet-500/16 hover:bg-violet-500/8 transition-all"
                        title="Edit pose"
                      >
                        <Edit3 size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(pose)}
                        className="rounded-lg border border-transparent p-2 text-fuchsia-300 hover:border-fuchsia-500/16 hover:bg-fuchsia-700/8 transition-all"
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
