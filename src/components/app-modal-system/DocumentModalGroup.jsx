import React, { useCallback, useRef, useState } from "react";
import { Check, ImagePlus, Trash2, UploadCloud } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { NewFolderModal } from "../ui";
import { useSettingsStore } from "../../stores";
import {
  DEFAULT_HOME_BANNER_MASK_OPACITY,
  DEFAULT_HOME_BANNER_POSITION,
  DEFAULT_HOME_BANNER_URL,
  normalizeHomeBannerMaskOpacity,
  normalizeHomeBannerPosition,
} from "../../constants/homeBanner";

const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("Unable to read image file"));
    reader.readAsDataURL(file);
  });

const compressImageToWebP = (file, quality = 0.8) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;
        const maxDimension = 1920;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        try {
          const webpDataUrl = canvas.toDataURL("image/webp", quality);
          resolve(webpDataUrl);
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error("Failed to load image element"));
      img.src = String(event.target?.result || "");
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
};

const DocumentModalGroup = ({
  modals,
  closeModals,
  saveToVault,
  openDocument,
  currentPath,
  updateDocumentById,
  applyFormat,
}) => {
  const fileInputRef = useRef(null);
  const [bannerError, setBannerError] = useState("");
  const {
    homeBannerCover,
    homeBannerHistory,
    homeBannerMaskOpacity,
    homeBannerPosition,
    setHomeBannerCover,
    setHomeBannerMaskOpacity,
    setHomeBannerPosition,
    resetHomeBannerMaskOpacity,
    resetHomeBannerPosition,
    addHomeBannerHistory,
    removeHomeBannerHistory,
    resetHomeBannerCover,
  } = useSettingsStore(
    useShallow((state) => ({
      homeBannerCover: state.homeBannerCover,
      homeBannerHistory: state.homeBannerHistory,
      homeBannerMaskOpacity: state.homeBannerMaskOpacity,
      homeBannerPosition: state.homeBannerPosition,
      setHomeBannerCover: state.setHomeBannerCover,
      setHomeBannerMaskOpacity: state.setHomeBannerMaskOpacity,
      setHomeBannerPosition: state.setHomeBannerPosition,
      resetHomeBannerMaskOpacity: state.resetHomeBannerMaskOpacity,
      resetHomeBannerPosition: state.resetHomeBannerPosition,
      addHomeBannerHistory: state.addHomeBannerHistory,
      removeHomeBannerHistory: state.removeHomeBannerHistory,
      resetHomeBannerCover: state.resetHomeBannerCover,
    }))
  );
  const safeBannerHistory = Array.isArray(homeBannerHistory) ? homeBannerHistory : [];
  const resolvedMaskOpacity = normalizeHomeBannerMaskOpacity(
    homeBannerMaskOpacity ?? DEFAULT_HOME_BANNER_MASK_OPACITY
  );
  const resolvedBannerPosition = normalizeHomeBannerPosition(
    homeBannerPosition ?? DEFAULT_HOME_BANNER_POSITION
  );

  const updateBannerPositionFromPointer = useCallback(
    (event) => {
      const rect = event.currentTarget.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      setHomeBannerPosition({ x, y });
    },
    [setHomeBannerPosition]
  );

  const handleBannerPreviewPointerDown = useCallback(
    (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      updateBannerPositionFromPointer(event);
    },
    [updateBannerPositionFromPointer]
  );

  const handleBannerPreviewPointerMove = useCallback(
    (event) => {
      if (!event.currentTarget.hasPointerCapture?.(event.pointerId)) return;
      updateBannerPositionFromPointer(event);
    },
    [updateBannerPositionFromPointer]
  );

  const handleBannerPreviewPointerUp = useCallback((event) => {
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, []);

  const handleBannerUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type?.startsWith("image/")) {
      setBannerError("Please choose an image file.");
      return;
    }

    if (file.size > 20_000_000) {
      setBannerError("Image is too large. Max 20MB.");
      return;
    }

    try {
      setBannerError("Compressing image...");
      const dataUrl = await compressImageToWebP(file);
      addHomeBannerHistory(dataUrl);
      setBannerError("");
      closeModals();
    } catch (error) {
      console.error("Failed to load home banner image:", error);
      setBannerError("Failed to import image. Try another file.");
    }
  };

  if (modals.active === "changeCover") {
    const options = [
      {
        id: "default",
        label: "Default",
        url: DEFAULT_HOME_BANNER_URL,
        deletable: false,
      },
      ...safeBannerHistory.map((url, index) => ({
        id: `history_${index}`,
        label: `History ${index + 1}`,
        url,
        deletable: true,
      })),
    ];

    return (
      <div className="space-y-8 animate-in slide-in-from-bottom-4">
        <div className="space-y-3">
          <h3 className="text-sm font-black text-white uppercase tracking-[0.2em]">Banner Cover</h3>
          <p className="text-xs text-gray-500">
            Upload a new image, switch to default, or pick from your recent banner history.
          </p>
        </div>

        <div
          className="relative h-44 rounded-2xl overflow-hidden border border-white/10 bg-[#080808] cursor-grab active:cursor-grabbing touch-none"
          onPointerDown={handleBannerPreviewPointerDown}
          onPointerMove={handleBannerPreviewPointerMove}
          onPointerUp={handleBannerPreviewPointerUp}
          onPointerCancel={handleBannerPreviewPointerUp}
        >
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: `url('${homeBannerCover || DEFAULT_HOME_BANNER_URL}')`,
              backgroundPosition: `${resolvedBannerPosition.x}% ${resolvedBannerPosition.y}%`,
            }}
          />
          <div
            className="absolute inset-0"
            style={{ backgroundColor: `rgba(0, 0, 0, ${resolvedMaskOpacity})` }}
          />
          <div
            className="absolute h-4 w-4 rounded-full border border-white/90 bg-white/20 -translate-x-1/2 -translate-y-1/2 shadow-[0_0_0_1px_rgba(0,0,0,0.45)]"
            style={{
              left: `${resolvedBannerPosition.x}%`,
              top: `${resolvedBannerPosition.y}%`,
            }}
          />
          <div className="absolute bottom-3 left-4 text-[10px] font-black uppercase tracking-[0.2em] text-white/90">
            Drag to Pan
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleBannerUpload}
        />

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600/20 border border-indigo-500/40 text-indigo-300 hover:text-white hover:bg-indigo-600/30 transition-colors text-xs font-black uppercase tracking-[0.18em]"
          >
            <UploadCloud size={14} />
            Upload Image
          </button>
          <button
            type="button"
            onClick={() => {
              resetHomeBannerCover();
              closeModals();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-gray-300 hover:text-white hover:bg-white/10 transition-colors text-xs font-black uppercase tracking-[0.18em]"
          >
            <ImagePlus size={14} />
            Use Default
          </button>
        </div>
        {bannerError && (
          <p className="text-xs text-rose-400 font-semibold">{bannerError}</p>
        )}

        <div className="space-y-3 rounded-2xl border border-white/10 bg-[#080808] p-4">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">
              Mask Darkness
            </h4>
            <span className="text-[11px] font-black text-amber-300">
              {Math.round(resolvedMaskOpacity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={60}
            step={1}
            value={Math.round(resolvedMaskOpacity * 100)}
            onChange={(event) => {
              const next = Number(event.target.value) / 100;
              setHomeBannerMaskOpacity(next);
            }}
            className="w-full accent-amber-400 cursor-pointer"
          />
          <div className="flex flex-wrap gap-2">
            {[0, 0.15, 0.2, 0.35, 0.5].map((value) => {
              const isActive = Math.abs(resolvedMaskOpacity - value) < 0.01;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setHomeBannerMaskOpacity(value)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-[0.14em] transition-colors ${
                    isActive
                      ? "bg-amber-500/20 border border-amber-400/50 text-amber-200"
                      : "bg-white/5 border border-white/10 text-gray-400 hover:text-white"
                  }`}
                >
                  {Math.round(value * 100)}%
                </button>
              );
            })}
            <button
              type="button"
              onClick={resetHomeBannerMaskOpacity}
              className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-[0.14em] bg-white/5 border border-white/10 text-gray-400 hover:text-white transition-colors"
            >
              Reset
            </button>
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-white/10 bg-[#080808] p-4">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">
              Picture Position
            </h4>
            <span className="text-[11px] font-black text-indigo-300">
              X {Math.round(resolvedBannerPosition.x)}% / Y {Math.round(resolvedBannerPosition.y)}%
            </span>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-[0.14em] text-gray-500">
              Horizontal
            </label>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(resolvedBannerPosition.x)}
              onChange={(event) =>
                setHomeBannerPosition({
                  x: Number(event.target.value),
                  y: resolvedBannerPosition.y,
                })
              }
              className="w-full accent-indigo-400 cursor-pointer"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-[0.14em] text-gray-500">
              Vertical
            </label>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(resolvedBannerPosition.y)}
              onChange={(event) =>
                setHomeBannerPosition({
                  x: resolvedBannerPosition.x,
                  y: Number(event.target.value),
                })
              }
              className="w-full accent-indigo-400 cursor-pointer"
            />
          </div>
          <button
            type="button"
            onClick={resetHomeBannerPosition}
            className="px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-[0.14em] bg-white/5 border border-white/10 text-gray-400 hover:text-white transition-colors"
          >
            Reset Position
          </button>
        </div>

        <div className="space-y-3">
          <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em]">
            Banner History
          </h4>
          <div className="grid grid-cols-2 gap-3">
            {options.map((item) => {
              const isActive = (homeBannerCover || DEFAULT_HOME_BANNER_URL) === item.url;
              return (
                <div key={item.id} className="relative rounded-xl overflow-hidden border border-white/10 bg-[#0a0a0a]">
                  <div className="h-20 w-full bg-cover bg-center" style={{ backgroundImage: `url('${item.url}')` }} />
                  <div className="p-2 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-gray-300 truncate">{item.label}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setHomeBannerCover(item.url);
                          closeModals();
                        }}
                        className={`p-1 rounded transition-colors ${
                          isActive ? "text-emerald-400" : "text-gray-400 hover:text-white"
                        }`}
                        title="Use this banner"
                      >
                        <Check size={12} />
                      </button>
                      {item.deletable && (
                        <button
                          type="button"
                          onClick={() => removeHomeBannerHistory(item.url)}
                          className="p-1 rounded text-gray-500 hover:text-rose-400 transition-colors"
                          title="Remove from history"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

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
          closeModals();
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
          closeModals();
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
          closeModals();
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
          closeModals();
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
