import React from "react";
import {
  Book,
  EyeOff,
  FileText,
  GitGraph,
  RefreshCw,
} from "lucide-react";
import CharacterProfileModal from "./CharacterProfileModal";
import ExportOptionsModal from "./ExportOptionsModal";
import PlaceProfileModal from "./PlaceProfileModal";
import { RenameTagModal, IdeaFormModal } from "./TagInput";
import { NewFolderModal, NewTagModal } from "./ui";

const AppModalSystem = ({
  modals,
  closeModals,
  saveToVault,
  setDbTags,
  dbTags,
  currentDoc,
  updateDocumentById,
  setQuickViewPlace,
  openDocument,
  currentPath,
  applyFormat,
  handleExport,
  executeExport,
}) => {
  if (!modals.active) return null;

  return (
    <div className="fixed inset-0 bg-black/98 backdrop-blur-md z-[100] flex items-center justify-center p-6 animate-in fade-in duration-500">
      <div className="bg-[#0d0d0d] border border-white/10 max-w-2xl w-full rounded-[4rem] p-12 shadow-2xl relative overflow-hidden shadow-[0_0_100px_rgba(0,0,0,1)]">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-indigo-600/10 blur-[120px] pointer-events-none"></div>
        <button
          onClick={closeModals}
          className="absolute top-12 right-12 text-gray-600 hover:text-white transition-colors z-20"
        >
          <EyeOff size={32} />
        </button>
        <h2 className="text-5xl font-black italic mb-12 border-b border-white/5 pb-8 text-white tracking-tighter uppercase flex items-center gap-5">
          {String(modals.active).replace(/([A-Z])/g, " $1").trim()}
        </h2>

        <div className="max-h-[60vh] overflow-y-auto custom-scrollbar pr-6">
          {(modals.active === "editChar" || modals.active === "addChar") && (
            <CharacterProfileModal
              initialData={modals.data}
              onClose={closeModals}
              onSave={async (data) => {
                const saveData = {
                  id: data.id || modals.data?.id,
                  ...data,
                };
                await saveToVault("characters", saveData);
              }}
            />
          )}

          {modals.active === "exportOptions" && (
            <ExportOptionsModal onClose={closeModals} onExport={executeExport} />
          )}

          {(modals.active === "addIdea" || modals.active === "editIdea") && (
            <IdeaFormModal
              idea={modals.data}
              allTags={dbTags}
              onClose={closeModals}
              onCreateTag={async (tagData) => {
                const newTag = {
                  id: "tag_" + Date.now(),
                  ...tagData,
                  createdAt: new Date().toISOString(),
                };
                await saveToVault("tags", newTag);
                setDbTags([...dbTags, newTag]);
                return newTag;
              }}
              onSubmit={async (data) => {
                await saveToVault("ideas", data);
              }}
            />
          )}

          {(modals.active === "addPlace" || modals.active === "editPlace") && (
            <PlaceProfileModal
              initialData={modals.data}
              onClose={closeModals}
              onSave={async (data) => {
                const projectId = modals.data?.projectId || null;
                const isProjectPlace = !!projectId;

                const saveData = {
                  id:
                    data.id ||
                    modals.data?.id ||
                    "place_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9),
                  ...data,
                  projectId,
                  updatedAt: new Date().toISOString(),
                };

                if (isProjectPlace) {
                  if (currentDoc && currentDoc.id === projectId) {
                    await updateDocumentById(
                      projectId,
                      (fullDoc) => {
                        const places = fullDoc.places || [];
                        const idx = places.findIndex((p) => p.id === saveData.id);
                        const newPlaces =
                          idx === -1
                            ? [...places, saveData]
                            : places.map((p, i) => (i === idx ? saveData : p));

                        return {
                          ...fullDoc,
                          places: newPlaces,
                          updatedAt: new Date().toISOString(),
                        };
                      },
                      { refreshVault: true }
                    );
                  }
                } else {
                  await saveToVault("places", saveData);
                  setQuickViewPlace(null);
                  return;
                }

                setQuickViewPlace(null);
                closeModals();
              }}
            />
          )}

          {(modals.active === "addResearch" || modals.active === "editResearch") && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const fd = new FormData(e.target);
                const data = {
                  id: modals.data?.id || "res_" + Date.now(),
                  title: fd.get("title"),
                  link: fd.get("link"),
                  type: fd.get("type"),
                  createdAt: new Date().toISOString(),
                };
                await saveToVault("research", data);
              }}
              className="space-y-8 animate-in slide-in-from-bottom-4"
            >
              <div>
                <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">
                  Title / Topic
                </label>
                <input
                  name="title"
                  defaultValue={modals.data?.title}
                  className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-blue-600 shadow-inner text-lg font-black"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">
                    Link / Source URL
                  </label>
                  <input
                    name="link"
                    defaultValue={modals.data?.link}
                    className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-blue-600 shadow-inner text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">
                    Type
                  </label>
                  <select
                    name="type"
                    defaultValue={modals.data?.type || "Article"}
                    className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-blue-600 shadow-inner text-sm font-bold"
                  >
                    <option>Article</option>
                    <option>Video</option>
                    <option>Image</option>
                    <option>Other</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full bg-blue-600 text-white font-black py-5 rounded-[2.5rem] shadow-2xl uppercase tracking-widest text-lg"
              >
                Save Source
              </button>
            </form>
          )}

          {modals.active === "addDoc" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const fd = new FormData(e.target);
                const data = {
                  id: "doc_" + Date.now(),
                  title: fd.get("title"),
                  desc: fd.get("desc"),
                  tags: ["General"],
                };
                await saveToVault("archive", data);
              }}
              className="space-y-10 animate-in slide-in-from-bottom-4"
            >
              <div>
                <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">
                  Knowledge Document Title
                </label>
                <input
                  name="title"
                  type="text"
                  placeholder="Artifact Name"
                  className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-purple-600 shadow-inner text-lg font-black"
                  required
                />
              </div>
              <div>
                <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">
                  Abstract Content
                </label>
                <textarea
                  name="desc"
                  className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-purple-600 h-60 resize-none shadow-inner text-lg italic"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-purple-600 text-white font-black py-7 rounded-[2.5rem] shadow-2xl shadow-purple-900/40 uppercase tracking-widest text-xl"
              >
                Archive Document
              </button>
            </form>
          )}

          {(modals.active === "editPose" || modals.active === "addPose") && (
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
          )}

          {modals.active === "timelineConfig" && (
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
          )}

          {modals.active === "connections" && (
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
          )}

          {modals.active === "newDocument" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const fd = new FormData(e.target);
                const data = {
                  id: "doc_" + Date.now(),
                  title: fd.get("title") || "Untitled",
                  description: fd.get("description") || "",
                  icon: fd.get("icon") || "📄",
                  cover: fd.get("cover") || "",
                  content: "",
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                  parentId:
                    currentPath.length > 0 ? currentPath[currentPath.length - 1].id : null,
                };
                await saveToVault("documents", data);
                await openDocument(data);
              }}
              className="space-y-10 animate-in slide-in-from-bottom-4"
            >
              <div className="grid grid-cols-4 gap-6">
                <div className="col-span-1">
                  <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">
                    Icon
                  </label>
                  <input
                    name="icon"
                    type="text"
                    defaultValue="📄"
                    className="w-full bg-black border border-white/5 rounded-2xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-3xl text-center"
                  />
                </div>
                <div className="col-span-3">
                  <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">
                    Document Title
                  </label>
                  <input
                    name="title"
                    type="text"
                    placeholder="My New Document"
                    className="w-full bg-black border border-white/5 rounded-2xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-lg font-black"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">
                  Description
                </label>
                <textarea
                  name="description"
                  placeholder="Optional description..."
                  className="w-full bg-black border border-white/5 rounded-2xl p-6 text-white outline-none focus:border-indigo-600 h-24 resize-none shadow-inner text-sm"
                />
              </div>
              <div>
                <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">
                  Cover Image URL (Optional)
                </label>
                <input
                  name="cover"
                  type="text"
                  placeholder="https://..."
                  className="w-full bg-black border border-white/5 rounded-2xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-sm font-mono"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-indigo-600 text-white font-black py-6 rounded-[2rem] shadow-2xl shadow-indigo-900/40 uppercase tracking-widest text-lg hover:bg-indigo-500 transition-all"
              >
                Create Document
              </button>
            </form>
          )}

          {modals.active === "newFolder" && (
            <NewFolderModal
              onClose={closeModals}
              onSubmit={async (data) => {
                const folder = {
                  id: "folder_" + Date.now(),
                  ...data,
                  type: "folder",
                  children: [],
                  parentId:
                    currentPath.length > 0 ? currentPath[currentPath.length - 1].id : null,
                  createdAt: new Date().toISOString(),
                };
                await saveToVault("documents", folder);
              }}
            />
          )}

          {modals.active === "renameItem" && modals.data && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const fd = new FormData(e.target);
                const newTitle = fd.get("title") || modals.data.title;
                if (modals.data?.id) {
                  await updateDocumentById(modals.data.id, {
                    title: newTitle,
                    updatedAt: new Date().toISOString(),
                  });
                }
                closeModals();
              }}
              className="space-y-8 animate-in slide-in-from-bottom-4"
            >
              <div>
                <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">
                  New Name
                </label>
                <input
                  name="title"
                  type="text"
                  defaultValue={modals.data?.title}
                  className="w-full bg-black border border-white/5 rounded-2xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-lg font-black"
                  required
                  autoFocus
                />
              </div>
              <button
                type="submit"
                className="w-full bg-indigo-600 text-white font-black py-5 rounded-[2rem] shadow-2xl shadow-indigo-900/40 uppercase tracking-widest text-lg hover:bg-indigo-500 transition-all"
              >
                Rename
              </button>
            </form>
          )}

          {modals.active === "newTag" && (
            <NewTagModal
              parentId={modals.data?.parentId}
              onClose={closeModals}
              onSubmit={async (data) => {
                const tag = {
                  id: "tag_" + Date.now(),
                  ...data,
                  parentId: modals.data?.parentId || null,
                  createdAt: new Date().toISOString(),
                };
                await saveToVault("tags", tag);
              }}
            />
          )}

          {modals.active === "colorPicker" && (
            <div className="space-y-12 animate-in zoom-in-95 py-10">
              <h4 className="text-3xl font-black text-white italic uppercase tracking-tighter mb-8 text-center">
                Select Ink Color
              </h4>
              <div className="grid grid-cols-5 gap-6 p-8">
                {[
                  "#ffffff",
                  "#9ca3af",
                  "#ef4444",
                  "#f59e0b",
                  "#10b981",
                  "#3b82f6",
                  "#6366f1",
                  "#8b5cf6",
                  "#ec4899",
                  "#f43f5e",
                ].map((color) => (
                  <button
                    key={color}
                    onClick={() => {
                      applyFormat("color", color);
                      closeModals();
                    }}
                    className="w-full aspect-square rounded-2xl shadow-2xl hover:scale-110 transition-all border-2 border-white/10 ring-2 ring-transparent hover:ring-white"
                    style={{ backgroundColor: color }}
                  ></button>
                ))}
              </div>
            </div>
          )}

          {modals.active === "renameTag" && modals.data && (
            <RenameTagModal
              tag={modals.data}
              onClose={closeModals}
              onSubmit={async (updatedTag) => {
                const newTags = [...dbTags];
                const idx = newTags.findIndex((t) => t.id === updatedTag.id);
                if (idx !== -1) {
                  newTags[idx] = {
                    ...newTags[idx],
                    title: updatedTag.title,
                    updatedAt: new Date().toISOString(),
                  };
                  await saveToVault("tags", newTags[idx]);
                }
              }}
            />
          )}

          {modals.active === "export" && (
            <div className="space-y-12 animate-in zoom-in-95 py-10">
              <div className="grid grid-cols-2 gap-10">
                <button
                  onClick={handleExport}
                  className="p-12 bg-black border border-white/5 rounded-[4rem] flex flex-col items-center gap-8 hover:border-indigo-500 transition-all group shadow-2xl"
                >
                  <div className="p-8 bg-indigo-900/20 rounded-full text-indigo-500 group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-xl">
                    <FileText size={56} />
                  </div>
                  <div className="text-center">
                    <span className="text-2xl font-black text-white block italic mb-2 uppercase tracking-tighter">
                      Markdown (.md)
                    </span>
                    <span className="text-[11px] text-gray-600 font-bold uppercase tracking-widest">
                      Universal AI Context
                    </span>
                  </div>
                </button>
                <button className="p-12 bg-black border border-white/5 rounded-[4rem] flex flex-col items-center gap-8 opacity-20 cursor-not-allowed">
                  <div className="p-8 bg-purple-900/20 rounded-full text-purple-500">
                    <Book size={56} />
                  </div>
                  <div className="text-center">
                    <span className="text-2xl font-black text-white block italic mb-2 uppercase tracking-tighter">
                      Archive (.pdf)
                    </span>
                    <span className="text-[11px] text-gray-600 font-bold uppercase tracking-widest">
                      Portable Book
                    </span>
                  </div>
                </button>
              </div>
              <div className="p-10 bg-indigo-950/10 border border-indigo-900/30 rounded-[3rem] shadow-inner text-center">
                <p className="text-sm text-gray-500 italic leading-relaxed">
                  AI Transfer Protocol Active: Bundle All Character Sheets + Atlas Data
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AppModalSystem;
