import React, { useEffect, useMemo, useState } from "react";
import { BookOpen, Plus, Save, Trash2 } from "lucide-react";
import { requireIpcRenderer } from "../../utils/electronBridge";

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

  return (
    <div className="grid grid-cols-[18rem_1fr] gap-6">
      <div className="rounded-[1.8rem] border border-violet-500/10 bg-[#0b0b10] p-4 space-y-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.02)]">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.24em] text-fuchsia-300">
              Knowledge Base
            </p>
            <p className="text-[10px] text-gray-500">{entries.length} entries</p>
          </div>
          <button
            type="button"
            onClick={handleCreateNew}
            className="inline-flex items-center gap-1.5 rounded-xl border border-fuchsia-500/30 bg-fuchsia-500/10 px-3 py-2 text-[10px] font-black uppercase tracking-[0.18em] text-fuchsia-200 hover:bg-fuchsia-500/20 transition-colors"
          >
            <Plus size={12} />
            New
          </button>
        </div>

        <div className="space-y-2 max-h-[52vh] overflow-y-auto custom-scrollbar pr-1">
          {entries.length === 0 && (
            <div className="rounded-[1.4rem] border border-dashed border-white/10 px-4 py-6 text-center">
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
                    ? "border-fuchsia-500/45 bg-fuchsia-500/10 ring-1 ring-fuchsia-500/20 shadow-[0_10px_30px_rgba(162,28,175,0.08)]"
                    : "border-white/5 bg-black/40 hover:border-white/10 hover:bg-white/5"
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
      </div>

      <div className="rounded-[1.8rem] border border-violet-500/10 bg-[#0b0b10] p-5 space-y-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.02)]">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[10px] font-black uppercase tracking-[0.24em] text-violet-300">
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
              className="w-full rounded-2xl border border-white/8 bg-black px-4 py-3 text-sm text-white outline-none transition-colors focus:border-fuchsia-500/50"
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
              className="w-full rounded-2xl border border-white/8 bg-black px-4 py-3 text-sm text-white outline-none transition-colors focus:border-violet-500/50"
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
              className="min-h-[16rem] w-full rounded-[1.5rem] border border-white/8 bg-black px-4 py-4 text-sm text-white outline-none transition-colors resize-none focus:border-violet-500/50"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-white/5 pt-4">
          <div className="text-[10px] text-gray-600">
            {draft.id ? `ID: ${draft.id}` : "New entry"}
          </div>
          <div className="flex items-center gap-2">
            {draft.id && (
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-2 rounded-xl border border-fuchsia-700/30 bg-fuchsia-950/30 px-3 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-fuchsia-200 hover:bg-fuchsia-900/40 transition-colors"
              >
                <Trash2 size={12} />
                Delete
              </button>
            )}
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/15 px-4 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-violet-100 hover:bg-violet-500/25 transition-colors"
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
