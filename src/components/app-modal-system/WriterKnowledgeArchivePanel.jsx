import React, { useEffect, useMemo, useState } from "react";
import { BookOpen, HeartPulse, Plus, Save, Trash2 } from "lucide-react";
import { requireIpcRenderer } from "../../utils/electronBridge";
import { useSettingsStore } from "../../stores";
import {
  SOMATIC_INTENT_DEFINITIONS,
  normalizeSomaticCueCustomSuggestions,
} from "../../utils/somaticCuePrompt";

const ipcRenderer = requireIpcRenderer();

const buildDraftFromEntry = (entry) => ({
  id: entry?.id || null,
  title: entry?.title || "",
  desc: entry?.desc || "",
  tags: Array.isArray(entry?.tags) ? entry.tags.join(", ") : "",
  createdAt: entry?.createdAt || null,
});

const WriterKnowledgeArchivePanel = ({
  modals,
  dbLibrary,
  loadVault,
  saveVaultItem,
  deleteVaultItem,
}) => {
  const entries = useMemo(
    () => (Array.isArray(dbLibrary) ? [...dbLibrary].sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || "")) : []),
    [dbLibrary]
  );
  const [activeId, setActiveId] = useState(null);
  const [draft, setDraft] = useState(buildDraftFromEntry());
  const somaticCueCustomSuggestions = useSettingsStore(
    (state) => state.somaticCueCustomSuggestions,
  );
  const setSomaticCueCustomSuggestions = useSettingsStore(
    (state) => state.setSomaticCueCustomSuggestions,
  );
  const [activeSomaticIntent, setActiveSomaticIntent] = useState("fear");
  const [somaticDraft, setSomaticDraft] = useState("");

  useEffect(() => {
    if (modals.active !== "knowledgeArchive") return;
    if (!entries.length) {
      setActiveId("new");
      setDraft(buildDraftFromEntry());
      return;
    }

    const current = entries.find((entry) => entry.id === activeId) || entries[0];
    setActiveId(current?.id || "new");
    setDraft(buildDraftFromEntry(current));
  }, [activeId, entries, modals.active]);

  useEffect(() => {
    if (modals.active !== "knowledgeArchive") return;

    const normalized = normalizeSomaticCueCustomSuggestions(
      somaticCueCustomSuggestions,
    );
    setSomaticDraft((normalized[activeSomaticIntent] || []).join("\n"));
  }, [activeSomaticIntent, modals.active, somaticCueCustomSuggestions]);

  if (modals.active !== "knowledgeArchive") return null;

  const selectEntry = (entry) => {
    setActiveId(entry?.id || "new");
    setDraft(buildDraftFromEntry(entry));
  };

  const handleCreateNew = () => {
    setActiveId("new");
    setDraft(buildDraftFromEntry());
  };

  const handleSave = async () => {
    if (!draft.title.trim() || typeof saveVaultItem !== "function") return;

    const id = draft.id || `archive_${Date.now()}`;
    const payload = {
      id,
      title: draft.title.trim(),
      desc: draft.desc,
      tags: String(draft.tags || "")
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      createdAt: draft.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      await saveVaultItem("archive", id, payload);
      if (typeof loadVault === "function") await loadVault();
      setActiveId(id);
    } catch (error) {
      console.error("Failed to save archive entry:", error);
    }
  };

  const handleDelete = async () => {
    if (!draft.id || typeof deleteVaultItem !== "function") return;

    const title = draft.title || "this archive entry";
    let confirmed = false;

    try {
      if (ipcRenderer) {
        confirmed = await ipcRenderer.invoke("dialog:confirm", {
          message: `Delete archive item "${title}"?`,
        });
      } else if (typeof window !== "undefined" && typeof window.confirm === "function") {
        confirmed = window.confirm(`Delete archive item "${title}"?`);
      }
    } catch (error) {
      console.error("Failed to confirm archive delete:", error);
    }

    if (!confirmed) return;

    try {
      await deleteVaultItem("archive", draft.id);
      if (typeof loadVault === "function") await loadVault();
      handleCreateNew();
    } catch (error) {
      console.error("Failed to delete archive entry:", error);
    }
  };

  const handleSomaticDraftChange = (nextValue) => {
    setSomaticDraft(nextValue);
    setSomaticCueCustomSuggestions((current) => ({
      ...current,
      [activeSomaticIntent]: String(nextValue || "")
        .split(/\n|,/)
        .map((entry) => entry.trim())
        .filter(Boolean),
    }));
  };

  return (
    <div className="grid grid-cols-[18rem_1fr] gap-6">
      <div className="rounded-[1.8rem] border border-[#2a2e39] bg-[linear-gradient(180deg,rgba(16,14,25,0.96),rgba(9,10,15,0.98))] p-4 space-y-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.02)]">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.24em] text-fuchsia-200/95">
              Knowledge Base
            </p>
            <p className="text-[10px] text-gray-500">{entries.length} entries</p>
          </div>
          <button
            type="button"
            onClick={handleCreateNew}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#473451] bg-[linear-gradient(180deg,rgba(69,24,88,0.92),rgba(34,14,44,0.96))] px-3 py-2 text-[10px] font-black uppercase tracking-[0.18em] text-fuchsia-50 hover:border-[#5a4268] hover:brightness-110 transition-all"
          >
            <Plus size={12} />
            New
          </button>
        </div>

        <div className="space-y-2 max-h-[52vh] overflow-y-auto custom-scrollbar pr-1">
          {entries.length === 0 && (
            <div className="rounded-[1.4rem] border border-dashed border-[#343948] bg-black/20 px-4 py-6 text-center">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">
                No knowledge yet
              </p>
            </div>
          )}

          {entries.map((entry) => {
            const isActive = activeId === entry.id;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => selectEntry(entry)}
                className={`w-full rounded-[1.4rem] border px-3 py-3 text-left transition-all ${
                  isActive
                    ? "border-[#5a4268] bg-[linear-gradient(180deg,rgba(73,24,82,0.35),rgba(20,12,28,0.92))] shadow-[0_12px_28px_rgba(83,28,120,0.18)]"
                    : "border-[#2d313b] bg-[linear-gradient(180deg,rgba(11,11,16,0.92),rgba(8,9,13,0.96))] hover:border-[#3d4353] hover:bg-violet-500/[0.04]"
                }`}
              >
                <p className={`text-[11px] font-black ${isActive ? "text-white" : "text-gray-200"}`}>
                  {entry.title || "Untitled"}
                </p>
                <p className="mt-1 line-clamp-2 text-[10px] text-gray-500">
                  {entry.desc || "No description"}
                </p>
              </button>
            );
          })}
        </div>

        <div className="rounded-[1.5rem] border border-[#2d313b] bg-[linear-gradient(180deg,rgba(12,12,18,0.96),rgba(9,10,14,0.98))] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.02)]">
          <div className="flex items-start gap-2">
            <HeartPulse size={14} className="mt-0.5 text-fuchsia-300" />
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-fuchsia-200/95">
                Somatic Cue Bank
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-gray-500">
                เพิ่ม phrase ที่อยากให้ prompt แนะนำก่อน vocabulary ปกติ
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {SOMATIC_INTENT_DEFINITIONS.map((intent) => (
              <button
                key={intent.key}
                type="button"
                onClick={() => setActiveSomaticIntent(intent.key)}
                className={`rounded-full border px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.14em] transition-all ${
                  activeSomaticIntent === intent.key
                    ? "border-fuchsia-400/30 bg-fuchsia-500/16 text-fuchsia-50"
                    : "border-[#313543] bg-white/[0.02] text-gray-500 hover:border-[#43495a] hover:text-white"
                }`}
              >
                {intent.label}
              </button>
            ))}
          </div>

          <textarea
            value={somaticDraft}
            onChange={(event) => handleSomaticDraftChange(event.target.value)}
            placeholder="หนึ่งบรรทัดต่อหนึ่ง phrase หรือคั่นด้วย comma"
            className="mt-3 min-h-[9rem] w-full resize-none rounded-[1.2rem] border border-[#2d313a] bg-[#07080c] px-3 py-3 text-[11px] text-white outline-none transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.015)] placeholder:text-gray-700 focus:border-[#5a4268]"
          />
        </div>
      </div>

      <div className="rounded-[1.8rem] border border-[#2a2e39] bg-[linear-gradient(180deg,rgba(14,14,22,0.96),rgba(8,9,13,0.98))] p-5 space-y-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.02)]">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[10px] font-black uppercase tracking-[0.24em] text-violet-200/90">
              Archive Detail
            </p>
            <p className="text-[11px] text-gray-500">
              ใช้เก็บ brief, facts, world rules หรือ reference note ก่อน export
            </p>
          </div>
          <BookOpen size={18} className="text-violet-300" />
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">
              Title
            </label>
            <input
              value={draft.title}
              onChange={(event) => setDraft((prev) => ({ ...prev, title: event.target.value }))}
              placeholder="Knowledge title"
              className="w-full rounded-2xl border border-[#2d313a] bg-[#07080c] px-4 py-3 text-sm text-white outline-none transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.015)] focus:border-[#5a4268]"
            />
          </div>

          <div>
            <label className="mb-2 block text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">
              Tags
            </label>
            <input
              value={draft.tags}
              onChange={(event) => setDraft((prev) => ({ ...prev, tags: event.target.value }))}
              placeholder="comma, separated, tags"
              className="w-full rounded-2xl border border-[#2d313a] bg-[#07080c] px-4 py-3 text-sm text-white outline-none transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.015)] focus:border-[#4a5060]"
            />
          </div>

          <div>
            <label className="mb-2 block text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">
              Abstract
            </label>
            <textarea
              value={draft.desc}
              onChange={(event) => setDraft((prev) => ({ ...prev, desc: event.target.value }))}
              placeholder="Knowledge summary for export..."
              className="min-h-[16rem] w-full rounded-[1.5rem] border border-[#2d313a] bg-[#07080c] px-4 py-4 text-sm text-white outline-none transition-colors resize-none shadow-[inset_0_1px_0_rgba(255,255,255,0.015)] focus:border-[#4a5060]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[#232733] pt-4">
          <div className="text-[10px] text-gray-600">
            {draft.id ? `ID: ${draft.id}` : "New entry"}
          </div>
          <div className="flex items-center gap-2">
            {draft.id && (
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-2 rounded-xl border border-[#4d2b35] bg-[linear-gradient(180deg,rgba(64,19,34,0.9),rgba(28,11,17,0.96))] px-3 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-rose-100 hover:border-[#623743] hover:brightness-110 transition-all"
              >
                <Trash2 size={12} />
                Delete
              </button>
            )}
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-2 rounded-xl border border-[#454c5a] bg-[linear-gradient(135deg,rgba(70,51,180,0.92),rgba(120,52,171,0.92))] px-4 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-white hover:border-[#596174] hover:brightness-110 transition-all"
            >
              <Save size={12} />
              Save Knowledge
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WriterKnowledgeArchivePanel;
