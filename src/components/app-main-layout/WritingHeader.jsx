import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  BookOpen,
  Download,
  EyeOff,
  FileText,
  FlaskConical,
  FolderOpen,
  FolderTree,
  History,
  Home,
  Maximize2,
  Minimize2,
  PanelLeft,
  X,
} from "lucide-react";
import { getIpcRenderer, isElectron, isTauri, requireIpcRenderer } from "../../utils/electronBridge";
import { useUIStore, useDocumentStore, useBinderStore, useVaultStore } from "../../stores";
import WindowControls from "./WindowControls";
import SnapshotHistoryModal from "../writing/SnapshotHistoryModal";
import KnowledgeWorkspaceModal from "../knowledge/KnowledgeWorkspaceModal";
import ravenLogo from "../../image/Raven_Studio.png";

const ipcRenderer = requireIpcRenderer();

const getExportFolderPath = (filePath = "") => filePath.replace(/[\\/][^\\/]+$/, "");

const WritingHeader = ({
  activeTab = "writing",
  executeExport,
  exportToGoogleDoc,
}) => {
  const {
    hasUnsavedChanges,
    isEditingTitle,
    editingTitleValue,
    setEditingTitleValue,
    setEditingTitle,
    updateDocumentById,
    currentDoc,
    content,
    setContent,
  } = useDocumentStore();

  const {
    toggleIncognito,
    isIncognito,
    setModals,
    isCanvasFocus,
    canvasTheme,
    isSidebarOpen,
    setSidebarOpen,
    isZenMode,
    toggleZenMode,
  } = useUIStore();
  const runningTauri = isTauri();
  const runningElectron = isElectron();
  const isWritingTab = activeTab === "writing";
  const isLightCanvas = !isWritingTab && isCanvasFocus && canvasTheme === "light";
  const { selectedScene, setAlchemyModal } = useBinderStore();
  const { dbLibrary } = useVaultStore();

  const [isExportOpen, setIsExportOpen] = useState(false);
  const [selectedKnowledgeIds, setSelectedKnowledgeIds] = useState([]);
  const [exportScope, setExportScope] = useState("project");
  const [exportFormat, setExportFormat] = useState("md");
  const [isExporting, setIsExporting] = useState(false);
  const [exportResult, setExportResult] = useState(null);
  const [isSnapshotOpen, setIsSnapshotOpen] = useState(false);
  const [isKnowledgeOpen, setIsKnowledgeOpen] = useState(false);
  const [knowledgeNodeId, setKnowledgeNodeId] = useState(null);
  const [devEnvInfo, setDevEnvInfo] = useState(null);

  useEffect(() => {
    const onOpenKnowledge = (e) => {
      setKnowledgeNodeId(e?.detail?.nodeId || null);
      setIsKnowledgeOpen(true);
    };
    window.addEventListener("raven:open-knowledge-node", onOpenKnowledge);
    return () => window.removeEventListener("raven:open-knowledge-node", onOpenKnowledge);
  }, []);

  useEffect(() => {
    if (!runningTauri) return;
    const ipc = getIpcRenderer();
    if (!ipc) return;
    let cancelled = false;
    ipc
      .invoke("system:get-env")
      .then((res) => {
        if (!cancelled && res?.isDev) {
          setDevEnvInfo(res);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [runningTauri]);

  const safeLibrary = useMemo(
    () => (Array.isArray(dbLibrary) ? dbLibrary : []),
    [dbLibrary]
  );
  const exportCardBaseClass =
    "rounded-[1.4rem] border px-4 py-3.5 text-left transition-all duration-200";

  useEffect(() => {
    if (!isExportOpen) return;
    setExportScope(selectedScene ? "scene" : "project");
    setExportFormat("md");
    setSelectedKnowledgeIds(safeLibrary.map((entry) => entry.id).filter(Boolean));
    setExportResult(null);
  }, [isExportOpen, safeLibrary, selectedScene]);

  const canExportScene = Boolean(selectedScene);
  const exportLabel = useMemo(() => {
    if (exportFormat === "splitTxt") return "Export Split .txt Folder";
    if (exportScope === "scene") {
      return exportFormat === "txt" ? "Export Current Scene (.txt)" : "Export Current Scene (.md)";
    }
    return exportFormat === "txt" ? "Export Full Manuscript (.txt)" : "Export Full Manuscript (.md)";
  }, [exportFormat, exportScope]);

  const handleExportRun = async () => {
    if (exportScope === "scene" && !canExportScene && exportFormat !== "splitTxt") return;

    setIsExporting(true);
    const result = await executeExport?.({
      mode: exportFormat === "splitTxt" ? "splitPages" : exportScope,
      format: exportFormat === "splitTxt" ? "txt" : exportFormat,
      archiveIds: selectedKnowledgeIds,
      notify: false,
    });
    setIsExporting(false);
    setExportResult(result || { success: false, error: "Unknown export error" });
  };

  const handleGoogleDocRun = async () => {
    if (exportScope === "scene" && !canExportScene) return;

    setIsExporting(true);
    await exportToGoogleDoc?.({
      mode: exportScope,
      archiveIds: selectedKnowledgeIds,
    });
    setIsExporting(false);
    setIsExportOpen(false);
  };

  const handleOpenExportTarget = async (targetPath) => {
    if (!targetPath) return;
    try {
      await ipcRenderer.invoke("shell:open", targetPath);
    } catch (error) {
      console.error("Failed to open export target:", error);
    }
  };

  const exportOverlay =
    isExportOpen && typeof document !== "undefined"
      ? createPortal(
          <div className="fixed inset-0 z-[240]">
            <button
              type="button"
              aria-label="Close export overlay"
              className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
              onClick={() => setIsExportOpen(false)}
            />

            <div className="absolute right-4 top-14 w-[35rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-[2rem] border border-white/10 bg-[#090909]/96 shadow-[0_28px_80px_rgba(0,0,0,0.58)] backdrop-blur-xl">
              <div className="border-b border-white/8 px-5 py-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.24em] text-violet-300">
                      Export Dossier
                    </p>
                    <p className="mt-1 text-[11px] text-gray-500">
                      เลือกขอบเขต export, format และ knowledge ที่จะพ่วงไปกับไฟล์ครั้งนี้
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsExportOpen(false)}
                    className="rounded-full border border-white/10 bg-black/30 p-2 text-gray-500 hover:text-white transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>

              <div className="space-y-5 px-5 py-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">
                      Scope
                    </span>
                    {!canExportScene && (
                      <span className="text-[10px] text-amber-300">Select a scene to enable single scene export</span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setExportScope("scene")}
                      disabled={!canExportScene}
                      className={`${exportCardBaseClass} ${
                        exportScope === "scene"
                          ? "border-amber-400/60 bg-gradient-to-br from-amber-500/30 via-orange-500/18 to-[#1a1208] text-white shadow-[0_14px_40px_rgba(245,158,11,0.16)]"
                          : "border-white/8 bg-black/40 hover:border-white/15 hover:bg-white/5"
                      } ${!canExportScene ? "cursor-not-allowed opacity-45" : ""}`}
                    >
                      <p className={`text-[11px] font-black uppercase tracking-[0.16em] ${
                        exportScope === "scene" ? "text-amber-50" : "text-white"
                      }`}>
                        Current Scene
                      </p>
                      <p className={`mt-1 text-[10px] ${
                        exportScope === "scene" ? "text-amber-100/75" : "text-gray-500"
                      }`}>
                        ส่งออกเฉพาะ scene ที่กำลังเปิดอยู่
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setExportScope("project")}
                      className={`${exportCardBaseClass} ${
                        exportScope === "project"
                          ? "border-violet-400/60 bg-gradient-to-br from-violet-500/28 via-fuchsia-500/16 to-[#140d1b] text-white shadow-[0_14px_40px_rgba(139,92,246,0.16)]"
                          : "border-white/8 bg-black/40 hover:border-white/15 hover:bg-white/5"
                      }`}
                    >
                      <p className={`text-[11px] font-black uppercase tracking-[0.16em] ${
                        exportScope === "project" ? "text-violet-50" : "text-white"
                      }`}>
                        Full Manuscript
                      </p>
                      <p className={`mt-1 text-[10px] ${
                        exportScope === "project" ? "text-violet-100/75" : "text-gray-500"
                      }`}>
                        รวมทุก chapter และทุก scene ในโปรเจกต์
                      </p>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">
                    Format
                  </span>
                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setExportFormat("md")}
                      className={`${exportCardBaseClass} ${
                        exportFormat === "md"
                          ? "border-violet-400/60 bg-gradient-to-br from-violet-500/28 via-fuchsia-500/18 to-[#140d1b] shadow-[0_14px_40px_rgba(139,92,246,0.14)]"
                          : "border-white/8 bg-black/40 hover:border-white/15 hover:bg-white/5"
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <FileText
                          size={13}
                          className={exportFormat === "md" ? "text-violet-200" : "text-violet-300"}
                        />
                        <p className={`text-[10px] font-black uppercase tracking-[0.14em] ${
                          exportFormat === "md" ? "text-violet-50" : "text-white"
                        }`}>
                          Markdown (.md)
                        </p>
                      </div>
                      <p className={`mt-1 text-[9px] ${
                        exportFormat === "md" ? "text-violet-100/75" : "text-gray-500"
                      }`}>
                        ไฟล์รวมโครงสร้าง Markdown
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setExportFormat("txt")}
                      className={`${exportCardBaseClass} ${
                        exportFormat === "txt"
                          ? "border-amber-400/60 bg-gradient-to-br from-amber-500/28 via-orange-500/18 to-[#1a1208] shadow-[0_14px_40px_rgba(245,158,11,0.14)]"
                          : "border-white/8 bg-black/40 hover:border-white/15 hover:bg-white/5"
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <FileText
                          size={13}
                          className={exportFormat === "txt" ? "text-amber-300" : "text-amber-400"}
                        />
                        <p className={`text-[10px] font-black uppercase tracking-[0.14em] ${
                          exportFormat === "txt" ? "text-amber-50" : "text-white"
                        }`}>
                          Plain Text (.txt)
                        </p>
                      </div>
                      <p className={`mt-1 text-[9px] ${
                        exportFormat === "txt" ? "text-amber-100/75" : "text-gray-500"
                      }`}>
                        ข้อความเพียวๆ (.txt)
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setExportFormat("splitTxt")}
                      className={`${exportCardBaseClass} ${
                        exportFormat === "splitTxt"
                          ? "border-emerald-400/60 bg-gradient-to-br from-emerald-500/28 via-teal-500/18 to-[#091a14] shadow-[0_14px_40px_rgba(16,185,129,0.14)]"
                          : "border-white/8 bg-black/40 hover:border-white/15 hover:bg-white/5"
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <FolderOpen
                          size={13}
                          className={exportFormat === "splitTxt" ? "text-emerald-300" : "text-emerald-400"}
                        />
                        <p className={`text-[10px] font-black uppercase tracking-[0.14em] ${
                          exportFormat === "splitTxt" ? "text-emerald-50" : "text-white"
                        }`}>
                          Split Pages (.txt)
                        </p>
                      </div>
                      <p className={`mt-1 text-[9px] ${
                        exportFormat === "splitTxt" ? "text-emerald-100/75" : "text-gray-500"
                      }`}>
                        แยกไฟล์ .txt รายหน้า/รายฉาก
                      </p>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">
                      Knowledge Archive
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedKnowledgeIds(
                            safeLibrary.map((entry) => entry.id).filter(Boolean)
                          )
                        }
                        className="rounded px-2 py-1 text-[9px] font-black uppercase tracking-[0.12em] text-violet-200 hover:bg-violet-500/12"
                      >
                        All
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedKnowledgeIds([])}
                        className="rounded px-2 py-1 text-[9px] font-black uppercase tracking-[0.12em] text-gray-400 hover:bg-white/5"
                      >
                        None
                      </button>
                    </div>
                  </div>

                  <div className="max-h-48 space-y-2 overflow-y-auto custom-scrollbar pr-1">
                    {safeLibrary.length === 0 && (
                      <div className="rounded-[1.4rem] border border-dashed border-white/10 px-4 py-6 text-center">
                        <p className="text-[10px] font-black uppercase tracking-[0.16em] text-gray-500">
                          No knowledge entries
                        </p>
                      </div>
                    )}

                    {safeLibrary.map((entry) => {
                      const checked = selectedKnowledgeIds.includes(entry.id);
                      return (
                        <label
                          key={entry.id}
                          className={`flex cursor-pointer items-start gap-3 rounded-[1.4rem] border px-4 py-3 transition-colors ${
                            checked
                              ? "border-fuchsia-500/30 bg-fuchsia-500/10"
                              : "border-white/8 bg-black/30 hover:bg-white/5"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(event) => {
                              setSelectedKnowledgeIds((prev) =>
                                event.target.checked
                                  ? [...new Set([...prev, entry.id])]
                                  : prev.filter((id) => id !== entry.id)
                              );
                            }}
                            className="mt-0.5 accent-fuchsia-500"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-black text-white">
                              {entry.title || "Untitled"}
                            </p>
                            <p className="mt-1 line-clamp-2 text-[10px] text-gray-500">
                              {entry.desc || "No abstract"}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-[1.6rem] bg-gradient-to-r from-violet-500/18 via-fuchsia-500/8 to-amber-500/18 p-[1px] shadow-[0_16px_45px_rgba(12,8,20,0.45)]">
                  <div className="flex flex-col gap-3 rounded-[calc(1.6rem-1px)] bg-[linear-gradient(135deg,rgba(17,11,24,0.98),rgba(10,10,12,0.98))] px-4 py-4">
                    <div className="min-w-0">
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-violet-200/90">
                        Export Action
                      </p>
                      <p className="mt-1 text-[10px] text-gray-400">
                        {exportFormat === "splitTxt"
                          ? "ส่งออกแยกไฟล์ .txt รายหน้า/รายฉากลงในโฟลเดอร์"
                          : `เลือกส่งออกเป็นไฟล์ (${exportFormat.toUpperCase()}) หรือส่งต่อไปยัง Google Doc (${exportScope === "scene" ? "Current Scene" : "Full Manuscript"})`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 w-full">
                      <button
                        type="button"
                        onClick={handleExportRun}
                        disabled={isExporting || (exportFormat !== "splitTxt" && exportScope === "scene" && !canExportScene)}
                        className={`flex-1 inline-flex items-center justify-center gap-2 rounded-[1rem] px-3 py-3 text-[10px] font-black uppercase tracking-[0.14em] transition-all ${
                          exportFormat === "splitTxt"
                            ? "border border-emerald-400/35 bg-gradient-to-r from-emerald-500/80 to-teal-600/80 text-white shadow-[0_10px_28px_rgba(16,185,129,0.28)] hover:brightness-110"
                            : exportScope === "scene"
                            ? "border border-amber-400/35 bg-gradient-to-r from-amber-500/80 to-orange-500/80 text-[#1f1403] shadow-[0_10px_28px_rgba(245,158,11,0.28)] hover:brightness-110"
                            : "border border-violet-400/35 bg-gradient-to-r from-violet-500/80 to-fuchsia-600/80 text-white shadow-[0_10px_28px_rgba(139,92,246,0.24)] hover:brightness-110"
                        } ${
                          isExporting || (exportFormat !== "splitTxt" && exportScope === "scene" && !canExportScene)
                            ? "cursor-not-allowed opacity-50"
                            : ""
                        }`}
                      >
                        {isExporting && <RefreshCw size={12} className="animate-spin" />}
                        {!isExporting && <Download size={12} />}
                        {isExporting ? "Exporting..." : exportLabel}
                      </button>

                      <button
                        type="button"
                        onClick={handleGoogleDocRun}
                        disabled={isExporting || (exportScope === "scene" && !canExportScene)}
                        className={`inline-flex items-center justify-center gap-2 rounded-[1rem] px-4 py-3 text-[10px] font-black uppercase tracking-[0.14em] transition-all border border-blue-400/40 bg-gradient-to-r from-blue-600/80 to-indigo-600/80 text-white shadow-[0_10px_28px_rgba(59,130,246,0.3)] hover:brightness-110 ${
                          isExporting || (exportScope === "scene" && !canExportScene)
                            ? "cursor-not-allowed opacity-50"
                            : ""
                        }`}
                      >
                        <ExternalLink size={12} />
                        Send to Google Doc
                      </button>
                    </div>
                  </div>
                </div>

                {exportResult?.success && (
                  <div className="rounded-[1.4rem] border border-emerald-500/20 bg-emerald-500/8 px-4 py-3">
                    <p className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-300">
                      Export Ready
                    </p>
                    <p className="mt-1 text-[11px] font-bold text-white">{exportResult.filename}</p>
                    <p className="mt-1 break-all text-[10px] text-emerald-100/70">
                      {exportResult.path}
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenExportTarget(exportResult.path)}
                        className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/12 px-3 py-2 text-[10px] font-black uppercase tracking-[0.14em] text-emerald-100 hover:bg-emerald-500/22 transition-colors"
                      >
                        <ExternalLink size={12} />
                        Open File
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenExportTarget(getExportFolderPath(exportResult.path))}
                        className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[10px] font-black uppercase tracking-[0.14em] text-gray-200 hover:bg-white/10 transition-colors"
                      >
                        <FolderOpen size={12} />
                        Open Folder
                      </button>
                    </div>
                  </div>
                )}

                {exportResult?.success === false && (
                  <div className="rounded-[1.4rem] border border-rose-500/20 bg-rose-500/8 px-4 py-3">
                    <p className="text-[10px] font-black uppercase tracking-[0.18em] text-rose-300">
                      Export Failed
                    </p>
                    <p className="mt-1 text-[11px] text-rose-100/80">
                      {exportResult.error || "Unknown export error"}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  const isDevMode = Boolean(devEnvInfo?.isDev);
  const isLightHeader = isLightCanvas;
  const headerBgClass = isDevMode
    ? isLightCanvas
      ? "bg-[#d4d4d8] border-slate-400"
      : "bg-[#2c2c30] border-[#3e3e44]"
    : isWritingTab
      ? "bg-[#0d0d0d] border-[#1a1a1a]"
      : isLightCanvas
        ? "bg-[#e2e8f0] border-slate-300"
        : "bg-[#141414] border-[#1f1f1f]";

  return (
    <>
      <header
        data-tauri-drag-region
        data-dev-mode={isDevMode ? "true" : "false"}
        title={isDevMode ? `DEV SANDBOX: ${devEnvInfo?.vaultPath || ""}` : undefined}
        className={`relative z-40 h-9 border-b ${headerBgClass} flex items-center justify-between select-none flex-shrink-0`}
        style={!runningTauri && runningElectron ? { WebkitAppRegion: "drag" } : undefined}
      >
        {/* Left: File status & name (Writer) or App Icon + Sidebar Toggle (Other tabs) */}
        <div
          className="flex items-center gap-2.5 pl-3"
          style={!runningTauri && runningElectron ? { WebkitAppRegion: "no-drag" } : undefined}
        >
          {isCanvasFocus && (
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("raven:canvas-close"))}
              className={`p-1 rounded-md transition-colors cursor-pointer ${
                isLightHeader
                  ? "text-slate-600 hover:text-slate-900 hover:bg-black/10"
                  : "text-gray-300 hover:text-white hover:bg-white/10"
              }`}
              title="กลับหน้าหลัก (Back to Home)"
              aria-label="Back to Home"
            >
              <Home size={14} />
            </button>
          )}
          {isDevMode && (
            <span
              data-testid="dev-mode-badge"
              className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9px] font-black tracking-widest uppercase border border-slate-700"
            >
              DEV
            </span>
          )}
          {isWritingTab ? (
            <>
              <div
                className={`w-2 h-2 rounded-full transition-all ${
                  hasUnsavedChanges
                    ? "bg-yellow-500 shadow-[0_0_8px_#eab308]"
                    : "bg-green-500 shadow-[0_0_8px_#22c55e]"
                }`}
                title={hasUnsavedChanges ? "Unsaved changes" : "All changes saved"}
              ></div>

              {isEditingTitle ? (
                <input
                  type="text"
                  value={editingTitleValue}
                  onChange={(e) => setEditingTitleValue(e.target.value)}
                  onBlur={async () => {
                    if (
                      editingTitleValue.trim() &&
                      currentDoc &&
                      editingTitleValue !== currentDoc.title
                    ) {
                      await updateDocumentById(currentDoc.id, {
                        title: editingTitleValue.trim(),
                        updatedAt: new Date().toISOString(),
                      });
                    }
                    setEditingTitle(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.target.blur();
                    if (e.key === "Escape") {
                      setEditingTitle(false, currentDoc?.title || "");
                    }
                  }}
                  autoFocus
                  className={`bg-transparent text-[10px] font-black uppercase tracking-wider border-b border-indigo-500 outline-none px-1 py-0.5 max-w-[180px] ${
                    isLightHeader ? "text-slate-900" : "text-white"
                  }`}
                />
              ) : (
                <span
                  className={`text-[10px] font-black uppercase tracking-wider truncate max-w-[180px] cursor-pointer transition-colors ${
                    isLightHeader
                      ? "text-slate-800 hover:text-slate-950"
                      : "text-white/80 hover:text-white"
                  }`}
                  onDoubleClick={() => {
                    if (currentDoc) {
                      setEditingTitle(true, currentDoc.title);
                    }
                  }}
                  title="Double-click to rename"
                >
                  {currentDoc?.title || "Untitled"}
                </span>
              )}
            </>
          ) : (
            <>
              {!isDevMode && (
                <img
                  src={ravenLogo}
                  alt="Raven Studio"
                  className="w-5 h-5 rounded object-contain select-none pointer-events-none"
                />
              )}
              {!isCanvasFocus && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(!isSidebarOpen)}
                  className={`p-1.5 rounded transition-colors ${
                    isLightHeader
                      ? isSidebarOpen
                        ? "text-indigo-600 hover:bg-black/10"
                        : "text-slate-600 hover:text-slate-900 hover:bg-black/10"
                      : isSidebarOpen
                        ? "text-indigo-400 hover:bg-white/10"
                        : "text-gray-400 hover:text-white hover:bg-white/10"
                  }`}
                  title={isSidebarOpen ? "Hide Sidebar" : "Show Sidebar"}
                  aria-label={isSidebarOpen ? "Hide Sidebar" : "Show Sidebar"}
                >
                  <PanelLeft size={14} />
                </button>
              )}
            </>
          )}
        </div>

        {/* Center: Drag region spacer */}
        <div data-tauri-drag-region className="flex-1 h-full" />

        {/* Right: Writer actions + Window Controls */}
        <div
          className={`flex items-center h-full ${!runningTauri && runningElectron ? "pr-[138px]" : ""}`}
          style={!runningTauri && runningElectron ? { WebkitAppRegion: "no-drag" } : undefined}
        >
          {isWritingTab && (
            <div className={`flex items-center gap-1.5 ${runningTauri ? "pr-2" : "pr-3"}`}>
              <button
                onClick={() => toggleIncognito()}
                className={`p-1.5 rounded transition-all ${
                  isIncognito
                    ? "bg-indigo-600 text-white shadow-[0_0_15px_rgba(79,70,229,0.5)]"
                    : isLightHeader
                      ? "text-slate-600 hover:text-slate-950 hover:bg-black/5"
                      : "text-gray-500 hover:text-white"
                }`}
                title="Incognito Mode"
              >
                <EyeOff size={14} />
              </button>
              <button
                onClick={() => {
                  if (
                    selectedScene &&
                    currentDoc?.manuscript?.[selectedScene.chapterIdx]?.scenes?.[selectedScene.sceneIdx]
                  ) {
                    const scene =
                      currentDoc.manuscript[selectedScene.chapterIdx].scenes[selectedScene.sceneIdx];
                    setAlchemyModal({
                      visible: true,
                      scene,
                      chapterIdx: selectedScene.chapterIdx,
                      sceneIdx: selectedScene.sceneIdx,
                    });
                  }
                }}
                disabled={!selectedScene}
                className={`p-1.5 rounded transition-all ${
                  selectedScene
                    ? isLightHeader
                      ? "text-indigo-600 hover:text-indigo-700 hover:bg-indigo-100"
                      : "text-indigo-400 hover:text-indigo-300 hover:bg-indigo-900/30"
                    : isLightHeader
                      ? "text-slate-300 cursor-not-allowed"
                      : "text-gray-700 cursor-not-allowed"
                }`}
                title={selectedScene ? "Scene Alchemy Settings" : "Select a scene first"}
              >
                <FlaskConical size={14} />
              </button>
              <button
                onClick={() => setModals({ active: "knowledgeArchive", data: null })}
                className={`p-1.5 rounded transition-all ${
                  isLightHeader
                    ? "text-fuchsia-700 hover:text-fuchsia-900 hover:bg-fuchsia-100"
                    : "text-fuchsia-300 hover:text-fuchsia-200 hover:bg-fuchsia-950/30"
                }`}
                title="Knowledge Archive"
              >
                <BookOpen size={14} />
              </button>
              <button
                onClick={() => {
                  setKnowledgeNodeId(null);
                  setIsKnowledgeOpen(true);
                }}
                className={`p-1.5 rounded transition-all ${
                  isKnowledgeOpen
                    ? isLightHeader
                      ? "bg-indigo-100 text-indigo-800"
                      : "bg-indigo-950/50 text-indigo-200"
                    : isLightHeader
                      ? "text-slate-600 hover:text-slate-950 hover:bg-black/5"
                      : "text-gray-500 hover:text-white"
                }`}
                title="Knowledge Graph & Databases"
              >
                <FolderTree size={14} />
              </button>
              <button
                onClick={() => toggleZenMode?.()}
                className={`p-1.5 rounded transition-all ${
                  isZenMode
                    ? "bg-emerald-600 text-white"
                    : isLightHeader
                      ? "text-slate-600 hover:text-slate-950 hover:bg-black/5"
                      : "text-gray-500 hover:text-white"
                }`}
                title={isZenMode ? "Exit Zen Mode" : "Zen Writing Mode"}
              >
                {isZenMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              </button>
              <button
                onClick={() => setIsSnapshotOpen(true)}
                disabled={!currentDoc}
                className={`p-1.5 rounded transition-all ${
                  isSnapshotOpen
                    ? isLightHeader
                      ? "bg-amber-100 text-amber-800"
                      : "bg-amber-950/40 text-amber-200"
                    : isLightHeader
                      ? "text-slate-600 hover:text-slate-950 hover:bg-black/5"
                      : "text-gray-500 hover:text-white"
                }`}
                title="Snapshots & Version History"
              >
                <History size={14} />
              </button>
              <button
                onClick={() => setIsExportOpen(true)}
                className={`p-1.5 rounded transition-all ${
                  isExportOpen
                    ? isLightHeader
                      ? "bg-violet-100 text-violet-800"
                      : "bg-violet-950/40 text-violet-200"
                    : isLightHeader
                      ? "text-slate-600 hover:text-slate-950 hover:bg-black/5"
                      : "text-gray-500 hover:text-white"
                }`}
                title="Export"
              >
                <Download size={14} />
              </button>
            </div>
          )}

          {runningTauri && isWritingTab && (
            <div className={`h-4 w-[1px] mr-0.5 ${isLightHeader ? "bg-slate-300" : "bg-white/10"}`} />
          )}

          {runningTauri && <WindowControls isLight={isLightHeader} />}
        </div>
      </header>
      {exportOverlay}
      {isSnapshotOpen && currentDoc && (
        <SnapshotHistoryModal
          isOpen={isSnapshotOpen}
          onClose={() => setIsSnapshotOpen(false)}
          targetType={selectedScene ? "scene" : "node"}
          targetId={
            selectedScene &&
            currentDoc?.manuscript?.[selectedScene.chapterIdx]?.scenes?.[selectedScene.sceneIdx]?.id
              ? `${currentDoc.id}:${currentDoc.manuscript[selectedScene.chapterIdx].scenes[selectedScene.sceneIdx].id}`
              : currentDoc.id
          }
          currentContent={content || ""}
          onRestoreContent={(restoredText) => {
            setContent?.(restoredText, true);
          }}
        />
      )}
      {isKnowledgeOpen && (
        <KnowledgeWorkspaceModal
          isOpen={isKnowledgeOpen}
          onClose={() => setIsKnowledgeOpen(false)}
          projectId={currentDoc?.id || null}
          initialNodeId={knowledgeNodeId}
        />
      )}
    </>
  );
};

export default WritingHeader;
