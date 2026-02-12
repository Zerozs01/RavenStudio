import React from "react";
import { Archive, Folder, Hash, Star, Upload } from "lucide-react";

const ResearchImportOverlays = ({ ghostPreview, currentPath, importProgress }) => {
  return (
    <>
      {ghostPreview.active && (
        <div className="absolute inset-0 z-[300] pointer-events-none animate-in fade-in duration-150">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" />

          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex flex-col items-center gap-4 text-center">
              <div
                className={`
                p-6 rounded-3xl 
                ${
                  ghostPreview.targetFolder
                    ? "bg-gradient-to-br from-emerald-500/30 to-teal-600/30 border-2 border-emerald-400/50"
                    : "bg-gradient-to-br from-indigo-500/30 to-purple-600/30 border-2 border-indigo-400/50"
                }
                shadow-2xl shadow-indigo-500/20
                animate-pulse
              `}
              >
                {ghostPreview.targetFolder ? (
                  <Folder size={48} className="text-emerald-300" />
                ) : (
                  <Upload size={48} className="text-indigo-300" />
                )}
              </div>

              <div>
                <h2
                  className={`text-2xl font-bold mb-2 ${
                    ghostPreview.targetFolder ? "text-emerald-300" : "text-indigo-300"
                  }`}
                >
                  {ghostPreview.targetFolder
                    ? `Drop to "${ghostPreview.targetFolder.name}"`
                    : currentPath.length > 0
                      ? `Import to "${currentPath[currentPath.length - 1].name}"`
                      : "Import to Uncategorized Evidence"}
                </h2>
                <p className="text-gray-400 text-sm">
                  {ghostPreview.fileCount} file{ghostPreview.fileCount > 1 ? "s" : ""} ready to
                  import
                  {ghostPreview.fileTypes.length > 0 && (
                    <span className="text-gray-500 ml-1">
                      ({ghostPreview.fileTypes.slice(0, 3).join(", ")}
                      {ghostPreview.fileTypes.length > 3 ? "..." : ""})
                    </span>
                  )}
                </p>
              </div>

              <div className="flex gap-4 mt-4 text-xs text-gray-500">
                <div className="flex items-center gap-1.5 bg-white/5 px-3 py-1.5 rounded-full">
                  <Archive size={12} className="text-purple-400" />
                  <span>UUID Obfuscation</span>
                </div>
                <div className="flex items-center gap-1.5 bg-white/5 px-3 py-1.5 rounded-full">
                  <Hash size={12} className="text-cyan-400" />
                  <span>Auto-Tag from EXIF</span>
                </div>
                <div className="flex items-center gap-1.5 bg-white/5 px-3 py-1.5 rounded-full">
                  <Star size={12} className="text-amber-400" />
                  <span>Preserve Timestamps</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {importProgress.active && (
        <div className="absolute inset-0 z-[310] flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="bg-[#111] border border-white/10 rounded-2xl p-8 shadow-2xl min-w-[320px]">
            <div className="flex items-center gap-4 mb-4">
              <div className="animate-spin">
                <Upload size={24} className="text-indigo-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Importing Files...</h3>
                <p className="text-sm text-gray-500">
                  {importProgress.current} / {importProgress.total} complete
                </p>
              </div>
            </div>

            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-300"
                style={{
                  width: `${
                    importProgress.total > 0
                      ? (importProgress.current / importProgress.total) * 100
                      : 0
                  }%`,
                }}
              />
            </div>

            {importProgress.currentFile && (
              <p className="text-xs text-gray-600 mt-2 truncate">{importProgress.currentFile}</p>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default ResearchImportOverlays;
