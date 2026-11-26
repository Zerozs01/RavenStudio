import React, { useCallback, useEffect, useState } from "react";
import { History, Plus, RotateCcw, X } from "lucide-react";
import { getIpcRenderer } from "../../utils/electronBridge";

/**
 * SnapshotHistoryModal
 * Displays SQLite document_snapshots timeline, line-by-line text diff,
 * manual milestone creation, and safe pre-restore snapshot restoration.
 */
const SnapshotHistoryModal = ({
  isOpen,
  onClose,
  targetType = "scene",
  targetId,
  currentContent = "",
  onRestoreContent,
}) => {
  const [snapshots, setSnapshots] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [diffResult, setDiffResult] = useState(null);
  const [milestoneLabel, setMilestoneLabel] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  const loadSnapshots = useCallback(async () => {
    const ipc = getIpcRenderer();
    if (!ipc || !targetId) return;
    setLoading(true);
    try {
      const list = await ipc.invoke("snapshot:list", {
        targetType,
        targetId,
        limit: 50,
      });
      const safeList = Array.isArray(list) ? list : [];
      setSnapshots(safeList);
      if (safeList.length > 0 && !selectedId) {
        setSelectedId(safeList[0].id);
      }
    } catch (err) {
      setStatusMsg(`Failed to load snapshots: ${err?.message || err}`);
    } finally {
      setLoading(false);
    }
  }, [targetType, targetId, selectedId]);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedId(null);
    setDiffResult(null);
    setStatusMsg("");
    loadSnapshots();
  }, [isOpen, targetId, loadSnapshots]);

  useEffect(() => {
    if (!isOpen || !selectedId) return;
    const ipc = getIpcRenderer();
    if (!ipc) return;
    let cancelled = false;
    ipc
      .invoke("snapshot:diff", {
        snapshotId: selectedId,
        currentContent,
      })
      .then((res) => {
        if (!cancelled) setDiffResult(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, selectedId, currentContent]);

  if (!isOpen) return null;

  const handleCreateMilestone = async () => {
    const ipc = getIpcRenderer();
    if (!ipc || !targetId) return;
    const res = await ipc.invoke("snapshot:create", {
      targetType,
      targetId,
      label: milestoneLabel.trim() || "Manual Milestone",
      triggerSource: "manual",
      contentSnapshot: currentContent,
    });
    if (res?.deduplicated) {
      setStatusMsg("Content unchanged since last snapshot (deduplicated).");
    } else if (res?.created) {
      setMilestoneLabel("");
      setStatusMsg("Milestone snapshot saved.");
      await loadSnapshots();
      setSelectedId(res.id);
    }
  };

  const handleRestore = async () => {
    if (!selectedId) return;
    const ipc = getIpcRenderer();
    if (!ipc) return;
    const res = await ipc.invoke("snapshot:restore", {
      snapshotId: selectedId,
      currentContent,
    });
    if (res?.success && typeof res.content_snapshot === "string") {
      onRestoreContent?.(res.content_snapshot);
      setStatusMsg("Restored! A safety pre-restore snapshot was created.");
      await loadSnapshots();
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-4xl h-[78vh] bg-[#121212] border border-white/10 rounded-xl shadow-2xl flex flex-col overflow-hidden text-gray-200">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#171717]">
          <div className="flex items-center gap-2">
            <History size={16} className="text-amber-400" />
            <h2 className="text-sm font-bold tracking-wide">Local Snapshots & Diff</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-white/10 text-gray-400 hover:text-white"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Create Milestone Bar */}
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/10 bg-[#141414]">
          <input
            type="text"
            value={milestoneLabel}
            onChange={(e) => setMilestoneLabel(e.target.value)}
            placeholder="Milestone label (e.g. Before Rewrite)..."
            className="flex-1 bg-[#1e1e1e] border border-white/10 rounded px-3 py-1.5 text-xs text-white outline-none focus:border-amber-500"
          />
          <button
            type="button"
            onClick={handleCreateMilestone}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors"
          >
            <Plus size={13} /> Save Milestone
          </button>
        </div>

        {statusMsg && (
          <div className="px-4 py-1.5 bg-amber-500/15 border-b border-amber-500/30 text-[11px] text-amber-200">
            {statusMsg}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 flex overflow-hidden">
          {/* Timeline List */}
          <div className="w-64 border-r border-white/10 overflow-y-auto p-2 space-y-1">
            {loading && <div className="text-xs text-gray-500 p-2">Loading...</div>}
            {!loading && snapshots.length === 0 && (
              <div className="text-xs text-gray-500 p-2">No snapshots yet.</div>
            )}
            {snapshots.map((snap) => (
              <button
                key={snap.id}
                type="button"
                onClick={() => setSelectedId(snap.id)}
                className={`w-full text-left p-2 rounded-lg border transition-colors ${
                  selectedId === snap.id
                    ? "bg-amber-500/15 border-amber-500/40 text-white"
                    : "bg-transparent border-transparent hover:bg-white/5 text-gray-300"
                }`}
              >
                <div className="text-xs font-semibold truncate">
                  {snap.label || snap.trigger_source}
                </div>
                <div className="flex items-center justify-between text-[10px] text-gray-400 mt-1">
                  <span>{snap.trigger_source}</span>
                  <span>{snap.word_count} words</span>
                </div>
                <div className="text-[10px] text-gray-500 mt-0.5">
                  {new Date(snap.created_at).toLocaleString()}
                </div>
              </button>
            ))}
          </div>

          {/* Diff Viewer */}
          <div className="flex-1 flex flex-col overflow-hidden bg-[#0e0e0e]">
            <div className="flex items-center justify-between px-4 py-2 border-b border-white/10 text-xs text-gray-400">
              <span>
                {diffResult
                  ? `+${diffResult.added_count} / -${diffResult.removed_count} lines vs current`
                  : "Select a snapshot to preview diff"}
              </span>
              {selectedId && (
                <button
                  type="button"
                  onClick={handleRestore}
                  className="flex items-center gap-1.5 px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
                >
                  <RotateCcw size={12} /> Restore Snapshot
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-3 font-mono text-xs space-y-0.5">
              {diffResult?.lines?.map((line, idx) => (
                <div
                  key={idx}
                  className={`px-2 py-0.5 rounded whitespace-pre-wrap ${
                    line.kind === "added"
                      ? "bg-emerald-500/15 text-emerald-300"
                      : line.kind === "removed"
                        ? "bg-rose-500/15 text-rose-300"
                        : "text-gray-400"
                  }`}
                >
                  <span className="select-none mr-2 opacity-60">
                    {line.kind === "added" ? "+" : line.kind === "removed" ? "-" : " "}
                  </span>
                  {line.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SnapshotHistoryModal;
