import React from "react";
import { NewFolderModal } from "../ui";

const DocumentModalGroup = ({
  modals,
  closeModals,
  saveToVault,
  openDocument,
  currentPath,
  updateDocumentById,
  applyFormat,
}) => {
  if (modals.active === "addResearch" || modals.active === "editResearch") {
    return (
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
    );
  }

  if (modals.active === "addDoc") {
    return (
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
    );
  }

  if (modals.active === "newDocument") {
    return (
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
            parentId: currentPath.length > 0 ? currentPath[currentPath.length - 1].id : null,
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
    );
  }

  if (modals.active === "newFolder") {
    return (
      <NewFolderModal
        onClose={closeModals}
        onSubmit={async (data) => {
          const folder = {
            id: "folder_" + Date.now(),
            ...data,
            type: "folder",
            children: [],
            parentId: currentPath.length > 0 ? currentPath[currentPath.length - 1].id : null,
            createdAt: new Date().toISOString(),
          };
          await saveToVault("documents", folder);
        }}
      />
    );
  }

  if (modals.active === "renameItem" && modals.data) {
    return (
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
    );
  }

  if (modals.active === "colorPicker") {
    return (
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
    );
  }

  return null;
};

export default DocumentModalGroup;
