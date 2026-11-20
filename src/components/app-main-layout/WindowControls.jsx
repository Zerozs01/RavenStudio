import React, { useEffect, useState } from "react";
import { Copy, Minus, Square, X } from "lucide-react";
import { getCurrentWindow } from "@tauri-apps/api/window";

const WindowControls = ({ isLight = false }) => {
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    let unlisten = null;
    const appWindow = getCurrentWindow();

    appWindow.isMaximized().then(setIsMaximized).catch(() => {});
    appWindow
      .onResized(async () => {
        try {
          setIsMaximized(await appWindow.isMaximized());
        } catch {
          // ignore resize query failures
        }
      })
      .then((fn) => {
        unlisten = fn;
      })
      .catch(() => {});

    return () => {
      if (typeof unlisten === "function") unlisten();
    };
  }, []);

  const btnBase = isLight
    ? "w-11 h-full flex items-center justify-center text-slate-600 hover:bg-black/10 hover:text-slate-900 transition-colors"
    : "w-11 h-full flex items-center justify-center text-gray-400 hover:bg-white/10 hover:text-white transition-colors";

  const closeBtn = isLight
    ? "w-11 h-full flex items-center justify-center text-slate-600 hover:bg-red-600 hover:text-white transition-colors"
    : "w-11 h-full flex items-center justify-center text-gray-400 hover:bg-red-600 hover:text-white transition-colors";

  return (
    <div className="flex items-center h-full" style={{ WebkitAppRegion: "no-drag" }}>
      <button
        type="button"
        onClick={() => getCurrentWindow().minimize()}
        className={btnBase}
        title="Minimize"
        aria-label="Minimize"
      >
        <Minus size={13} />
      </button>
      <button
        type="button"
        onClick={() => getCurrentWindow().toggleMaximize()}
        className={btnBase}
        title={isMaximized ? "Restore" : "Maximize"}
        aria-label={isMaximized ? "Restore" : "Maximize"}
      >
        {isMaximized ? <Copy size={11} /> : <Square size={11} />}
      </button>
      <button
        type="button"
        onClick={() => getCurrentWindow().close()}
        className={closeBtn}
        title="Close"
        aria-label="Close"
      >
        <X size={14} />
      </button>
    </div>
  );
};

export default WindowControls;
