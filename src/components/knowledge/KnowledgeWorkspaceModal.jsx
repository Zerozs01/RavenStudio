import React, { useCallback, useEffect, useState } from "react";
import {
  ChevronRight,
  Copy,
  Database,
  ExternalLink,
  FilePlus,
  FolderTree,
  Link2,
  Network,
  Plus,
  Radio,
  Trash2,
  X,
} from "lucide-react";
import { getIpcRenderer } from "../../utils/electronBridge";

const COLOR_PALETTE = [
  "#f59e0b",
  "#10b981",
  "#3b82f6",
  "#ec4899",
  "#a855f7",
  "#ef4444",
  "#94a3b8",
];

/**
 * KnowledgeWorkspaceModal
 * Notion-style Recursive Knowledge Graph (`/page`, `/database`, `db_row`)
 * with unlimited nesting breadcrumbs, custom colored columns, and cross-project `[[...]]` links.
 */
const KnowledgeWorkspaceModal = ({
  isOpen,
  onClose,
  projectId = null,
  initialNodeId = null,
  onOpenTarget,
}) => {
  const [rootNodes, setRootNodes] = useState([]);
  const [activeNode, setActiveNode] = useState(null);
  const [breadcrumbs, setBreadcrumbs] = useState([]);
  const [children, setChildren] = useState([]);
  const [backlinks, setBacklinks] = useState([]);
  const [linkQuery, setLinkQuery] = useState("");
  const [linkResults, setLinkResults] = useState([]);
  const [titleDraft, setTitleDraft] = useState("");
  const [contentDraft, setContentDraft] = useState("");
  const [bridgeStatus, setBridgeStatus] = useState(null);
  const [actionBanner, setActionBanner] = useState("");

  const loadRootNodes = useCallback(async () => {
    const ipc = getIpcRenderer();
    if (!ipc) return;
    const list = await ipc.invoke("knowledge:list", {
      parentId: null,
      projectId,
    });
    setRootNodes(Array.isArray(list) ? list : []);
  }, [projectId]);

  const openNode = useCallback(async (nodeId) => {
    const ipc = getIpcRenderer();
    if (!ipc || !nodeId) return;
    const res = await ipc.invoke("knowledge:get", { id: nodeId });
    if (!res?.node) return;
    setActiveNode(res.node);
    setBreadcrumbs(Array.isArray(res.breadcrumbs) ? res.breadcrumbs : []);
    setTitleDraft(res.node.title || "Untitled");
    setContentDraft(res.node.content_json || "");

    const [childList, blList] = await Promise.all([
      ipc.invoke("knowledge:list", { parentId: nodeId }),
      ipc.invoke("crosslink:listBacklinks", {
        targetType: "node",
        targetId: nodeId,
      }),
    ]);
    setChildren(Array.isArray(childList) ? childList : []);
    setBacklinks(Array.isArray(blList) ? blList : []);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    loadRootNodes();
    getIpcRenderer()
      ?.invoke("bridge:status")
      .then((s) => setBridgeStatus(s))
      .catch(() => {});
    if (initialNodeId) {
      openNode(initialNodeId);
    }
  }, [isOpen, initialNodeId, loadRootNodes, openNode]);

  useEffect(() => {
    if (!isOpen || !linkQuery.trim()) {
      setLinkResults([]);
      return;
    }
    const ipc = getIpcRenderer();
    if (!ipc) return;
    const timer = setTimeout(async () => {
      const res = await ipc.invoke("knowledge:search", { query: linkQuery });
      setLinkResults(Array.isArray(res) ? res : []);
    }, 200);
    return () => clearTimeout(timer);
  }, [isOpen, linkQuery]);

  if (!isOpen) return null;

  const handleCreateNode = async (nodeType, parentId = null, isGlobal = false) => {
    const ipc = getIpcRenderer();
    if (!ipc) return;
    const res = await ipc.invoke("knowledge:create", {
      projectId: isGlobal ? null : projectId,
      parentId,
      nodeType,
      title:
        nodeType === "database"
          ? "New Database"
          : nodeType === "db_row"
            ? "New Entry"
            : "Untitled Page",
      icon: nodeType === "database" ? "🗂️" : "📄",
      propertiesJson:
        nodeType === "db_row"
          ? {
              status: "Idea",
              note: { text: "", color: "#f59e0b" },
              url: "",
              tags: "",
            }
          : null,
    });
    if (res?.node?.id) {
      await loadRootNodes();
      if (parentId && activeNode?.id === parentId) {
        await openNode(parentId);
      } else {
        await openNode(res.node.id);
      }
    }
  };

  const handleSaveActive = async () => {
    if (!activeNode) return;
    const ipc = getIpcRenderer();
    if (!ipc) return;
    const res = await ipc.invoke("knowledge:update", {
      id: activeNode.id,
      patch: {
        title: titleDraft,
        content_json: contentDraft,
      },
    });
    if (res?.node) {
      setActiveNode(res.node);
      await loadRootNodes();
    }
  };

  const handleUpdateRowProperty = async (rowNode, colId, value) => {
    const ipc = getIpcRenderer();
    if (!ipc) return;
    const nextProps = {
      ...(rowNode.properties_json || {}),
      [colId]: value,
    };
    await ipc.invoke("knowledge:update", {
      id: rowNode.id,
      patch: { properties_json: nextProps },
    });
    await openNode(activeNode.id);
  };

  const handleDeleteNode = async (nodeId) => {
    const ipc = getIpcRenderer();
    if (!ipc) return;
    await ipc.invoke("knowledge:delete", { id: nodeId });
    if (activeNode?.id === nodeId) {
      setActiveNode(null);
      setBreadcrumbs([]);
      setChildren([]);
    }
    await loadRootNodes();
  };

  const handleAddCrossLink = async (target) => {
    if (!activeNode) return;
    const ipc = getIpcRenderer();
    if (!ipc) return;
    await ipc.invoke("crosslink:upsert", {
      sourceType: "node",
      sourceId: activeNode.id,
      targetType: target.targetType,
      targetId: target.targetId,
      linkLabel: target.title,
    });
    setContentDraft((prev) => `${prev}\n[[${target.title}]]`.trim());
    setLinkQuery("");
    setLinkResults([]);
  };

  const handleExportToCanvas = async () => {
    if (!projectId) return;
    const ipc = getIpcRenderer();
    if (!ipc) return;
    const res = await ipc.invoke("canvas:exportProjectTree", { projectId });
    if (res?.success) {
      setActionBanner(
        `Exported ${res.nodeCount} nodes & ${res.edgeCount} edges to Canvas (${res.canvasId})!`
      );
    }
  };

  const handleToggleBridge = async () => {
    const ipc = getIpcRenderer();
    if (!ipc) return;
    const channel = bridgeStatus?.running ? "bridge:stop" : "bridge:start";
    const next = await ipc.invoke(channel, {});
    setBridgeStatus(next);
  };

  const columns = activeNode?.schema_json?.columns || [];

  return (
    <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-6xl h-[85vh] bg-[#111111] border border-white/10 rounded-xl shadow-2xl flex overflow-hidden text-gray-200">
        {/* Left Sidebar: Knowledge Tree */}
        <div className="w-64 border-r border-white/10 bg-[#151515] flex flex-col">
          <div className="flex items-center justify-between px-3 py-3 border-b border-white/10">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-300">
              <FolderTree size={14} /> Knowledge Graph
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleCreateNode("page", null, false)}
                className="p-1 rounded hover:bg-white/10 text-gray-300"
                title="New Page"
              >
                <FilePlus size={14} />
              </button>
              <button
                type="button"
                onClick={() => handleCreateNode("database", null, true)}
                className="p-1 rounded hover:bg-white/10 text-amber-300"
                title="New Global Database"
              >
                <Database size={14} />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {rootNodes.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => openNode(n.id)}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors ${
                  activeNode?.id === n.id
                    ? "bg-indigo-600/25 text-white border border-indigo-500/40"
                    : "text-gray-300 hover:bg-white/5"
                }`}
              >
                <span>{n.icon || (n.node_type === "database" ? "🗂️" : "📄")}</span>
                <span className="flex-1 truncate">{n.title}</span>
                {!n.project_id && (
                  <span className="text-[9px] px-1 rounded bg-emerald-500/20 text-emerald-300">
                    Global
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Main Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Top Breadcrumbs */}
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10 bg-[#141414]">
            <div className="flex items-center gap-1 text-xs text-gray-400 overflow-x-auto">
              {breadcrumbs.map((bc, idx) => (
                <React.Fragment key={bc.id}>
                  {idx > 0 && <ChevronRight size={12} className="shrink-0" />}
                  <button
                    type="button"
                    onClick={() => openNode(bc.id)}
                    className={`hover:text-white truncate max-w-[160px] ${
                      idx === breadcrumbs.length - 1 ? "text-white font-semibold" : ""
                    }`}
                  >
                    {bc.title}
                  </button>
                </React.Fragment>
              ))}
              {breadcrumbs.length === 0 && <span>Select or create a Knowledge node</span>}
            </div>
            <div className="flex items-center gap-2">
              {projectId && (
                <button
                  type="button"
                  onClick={handleExportToCanvas}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-600/80 hover:bg-indigo-500 text-white text-[11px] font-semibold"
                  title="Export Project Tree to Interactive Canvas"
                >
                  <Network size={12} /> Export to Canvas
                </button>
              )}
              <button
                type="button"
                onClick={handleToggleBridge}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold border ${
                  bridgeStatus?.running
                    ? "bg-emerald-600/25 border-emerald-500/50 text-emerald-300"
                    : "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10"
                }`}
                title="Localhost MCP / n8n Bridge (127.0.0.1)"
              >
                <Radio size={12} />
                {bridgeStatus?.running ? `Bridge :${bridgeStatus.port}` : "MCP Bridge: Off"}
              </button>
              {bridgeStatus?.running && bridgeStatus?.token && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(bridgeStatus.token);
                    setActionBanner("Copied Bridge Bearer Token to clipboard.");
                  }}
                  className="p-1 rounded hover:bg-white/10 text-gray-300"
                  title="Copy Bearer Token"
                >
                  <Copy size={12} />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="p-1 rounded hover:bg-white/10 text-gray-400 hover:text-white"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {actionBanner && (
            <div className="px-4 py-1.5 bg-indigo-500/15 border-b border-indigo-500/30 text-[11px] text-indigo-200 flex items-center justify-between">
              <span>{actionBanner}</span>
              <button type="button" onClick={() => setActionBanner("")} className="text-indigo-300 hover:text-white">
                Dismiss
              </button>
            </div>
          )}

          {activeNode ? (
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Title + Actions */}
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  onBlur={handleSaveActive}
                  className="flex-1 bg-transparent text-xl font-bold text-white outline-none border-b border-transparent focus:border-indigo-500 pb-1"
                />
                <button
                  type="button"
                  onClick={() => handleCreateNode("page", activeNode.id, !activeNode.project_id)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 text-xs"
                >
                  <Plus size={12} /> Sub-page
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteNode(activeNode.id)}
                  className="p-1.5 rounded hover:bg-rose-500/20 text-rose-400"
                  title="Delete Node"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              {/* Database Table View */}
              {activeNode.node_type === "database" && (
                <div className="border border-white/10 rounded-lg overflow-hidden">
                  <div className="flex items-center justify-between px-3 py-2 bg-white/5 border-b border-white/10">
                    <span className="text-xs font-semibold text-amber-300">
                      Custom Database Rows ({children.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCreateNode("db_row", activeNode.id, !activeNode.project_id)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold"
                    >
                      <Plus size={12} /> New Row
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-white/5 text-gray-400">
                        <tr>
                          <th className="px-3 py-2">Title (Open Page)</th>
                          {columns.map((col) => (
                            <th key={col.id} className="px-3 py-2">
                              {col.name}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {children.map((row) => {
                          const props = row.properties_json || {};
                          return (
                            <tr key={row.id} className="hover:bg-white/5">
                              <td className="px-3 py-2 font-medium">
                                <button
                                  type="button"
                                  onClick={() => openNode(row.id)}
                                  className="text-indigo-300 hover:underline flex items-center gap-1"
                                >
                                  <span>📄</span> {row.title}
                                </button>
                              </td>
                              {columns.map((col) => {
                                if (col.type === "status") {
                                  return (
                                    <td key={col.id} className="px-3 py-2">
                                      <select
                                        value={props[col.id] || "Idea"}
                                        onChange={(e) =>
                                          handleUpdateRowProperty(row, col.id, e.target.value)
                                        }
                                        className="bg-[#1c1c1c] border border-white/10 rounded px-2 py-1 text-xs"
                                      >
                                        {(col.options || ["Idea", "Drafting", "Canon"]).map((opt) => (
                                          <option key={opt} value={opt}>
                                            {opt}
                                          </option>
                                        ))}
                                      </select>
                                    </td>
                                  );
                                }
                                if (col.type === "colored_text") {
                                  const cell = props[col.id] || { text: "", color: "#f59e0b" };
                                  return (
                                    <td key={col.id} className="px-3 py-2">
                                      <div className="flex items-center gap-1.5">
                                        <input
                                          type="text"
                                          value={cell.text || ""}
                                          style={{ color: cell.color || "#f59e0b" }}
                                          onChange={(e) =>
                                            handleUpdateRowProperty(row, col.id, {
                                              ...cell,
                                              text: e.target.value,
                                            })
                                          }
                                          placeholder="Colored note..."
                                          className="bg-transparent border-b border-white/10 focus:border-white/40 outline-none px-1 py-0.5 font-medium"
                                        />
                                        <div className="flex gap-0.5">
                                          {COLOR_PALETTE.map((c) => (
                                            <button
                                              key={c}
                                              type="button"
                                              onClick={() =>
                                                handleUpdateRowProperty(row, col.id, {
                                                  ...cell,
                                                  color: c,
                                                })
                                              }
                                              className="w-3 h-3 rounded-full border border-white/20"
                                              style={{ backgroundColor: c }}
                                              title={`Set color ${c}`}
                                            />
                                          ))}
                                        </div>
                                      </div>
                                    </td>
                                  );
                                }
                                if (col.type === "url") {
                                  const urlVal = props[col.id] || "";
                                  return (
                                    <td key={col.id} className="px-3 py-2">
                                      <div className="flex items-center gap-1">
                                        <input
                                          type="url"
                                          value={urlVal}
                                          onChange={(e) =>
                                            handleUpdateRowProperty(row, col.id, e.target.value)
                                          }
                                          placeholder="https://..."
                                          className="bg-transparent border-b border-white/10 outline-none text-sky-300 w-36"
                                        />
                                        {urlVal && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              getIpcRenderer()?.invoke("vault:openLink", {
                                                url: urlVal,
                                              })
                                            }
                                            className="text-sky-400 hover:text-sky-200"
                                          >
                                            <ExternalLink size={12} />
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  );
                                }
                                return (
                                  <td key={col.id} className="px-3 py-2">
                                    <input
                                      type="text"
                                      value={props[col.id] || ""}
                                      onChange={(e) =>
                                        handleUpdateRowProperty(row, col.id, e.target.value)
                                      }
                                      className="bg-transparent border-b border-white/10 outline-none w-28"
                                    />
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Child Sub-pages */}
              {activeNode.node_type !== "database" && children.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    Sub-pages ({children.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {children.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => openNode(ch.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs"
                      >
                        <span>{ch.icon || "📄"}</span>
                        <span>{ch.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Content Editor */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    Page Content
                  </span>
                  <button
                    type="button"
                    onClick={handleSaveActive}
                    className="px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                  >
                    Save Changes
                  </button>
                </div>
                <textarea
                  value={contentDraft}
                  onChange={(e) => setContentDraft(e.target.value)}
                  onBlur={handleSaveActive}
                  rows={8}
                  placeholder="Write notes, lore, or [[wiki links]]..."
                  className="w-full bg-[#161616] border border-white/10 rounded-lg p-3 text-sm text-gray-200 outline-none focus:border-indigo-500"
                />
              </div>

              {/* Cross-Project [[...]] Linker & Backlinks */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
                    <Link2 size={13} /> Insert Cross-Project Link [[...]]
                  </div>
                  <input
                    type="text"
                    value={linkQuery}
                    onChange={(e) => setLinkQuery(e.target.value)}
                    placeholder="Search scenes or knowledge nodes across projects..."
                    className="w-full bg-[#181818] border border-white/10 rounded px-3 py-1.5 text-xs outline-none focus:border-indigo-500"
                  />
                  {linkResults.length > 0 && (
                    <div className="border border-white/10 rounded bg-[#1a1a1a] max-h-36 overflow-y-auto divide-y divide-white/5">
                      {linkResults.map((r) => (
                        <button
                          key={`${r.targetType}:${r.targetId}`}
                          type="button"
                          onClick={() => handleAddCrossLink(r)}
                          className="w-full text-left px-3 py-1.5 text-xs hover:bg-white/10 flex items-center justify-between"
                        >
                          <span>{r.title}</span>
                          <span className="text-[10px] text-gray-400">
                            {r.targetType} / {r.nodeType}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-emerald-300">
                    Backlinks ({backlinks.length})
                  </div>
                  <div className="space-y-1 max-h-36 overflow-y-auto">
                    {backlinks.length === 0 && (
                      <div className="text-xs text-gray-500">No incoming links yet.</div>
                    )}
                    {backlinks.map((bl) => (
                      <button
                        key={bl.id}
                        type="button"
                        onClick={() => {
                          if (bl.sourceType === "node") {
                            openNode(bl.sourceId);
                          } else {
                            onOpenTarget?.(bl);
                          }
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded bg-white/5 hover:bg-white/10 text-xs flex items-center justify-between"
                      >
                        <span className="truncate">{bl.linkLabel || bl.sourceId}</span>
                        <span className="text-[10px] text-gray-400">{bl.sourceType}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-gray-500">
              Select a page/database on the left or create a new one.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default KnowledgeWorkspaceModal;
