import React from "react";
import { ChevronRight, Home } from "lucide-react";

const HomeBreadcrumbs = ({
  currentPath,
  setCurrentPath,
  setSelection,
  getDraggedDocumentIds,
  moveDocumentsToParent,
  className = "",
}) => {
  return (
    <div className={`flex items-center gap-2 text-sm min-w-0 ${className}`}>
      <div
        onDragEnter={(e) => {
          e.preventDefault();
          e.stopPropagation();
          e.dataTransfer.dropEffect = "move";
          e.currentTarget.classList.add("text-indigo-400");
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          e.dataTransfer.dropEffect = "move";
          e.currentTarget.classList.add("text-indigo-400");
        }}
        onDragLeave={(e) => {
          e.currentTarget.classList.remove("text-indigo-400");
        }}
        onDrop={async (e) => {
          e.preventDefault();
          e.currentTarget.classList.remove("text-indigo-400");
          const draggedIds = getDraggedDocumentIds(e);
          if (draggedIds.length === 0) return;
          await moveDocumentsToParent(draggedIds, null);
        }}
      >
        <button
          onClick={() => {
            setCurrentPath([]);
            setSelection([]);
          }}
          className={`flex items-center gap-1 font-black uppercase tracking-wider transition-colors select-none ${
            currentPath.length === 0 ? "text-white" : "text-gray-500 hover:text-white"
          }`}
        >
          <Home size={14} className="pointer-events-none" />
          <span className="pointer-events-none">Home</span>
        </button>
      </div>
      {currentPath.map((folder, index) => (
        <React.Fragment key={folder.id}>
          <ChevronRight size={12} className="text-gray-700 pointer-events-none" />
          <div
            onDragEnter={(e) => {
              e.preventDefault();
              e.stopPropagation();
              e.dataTransfer.dropEffect = "move";
              e.currentTarget.classList.add("text-indigo-400");
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              e.dataTransfer.dropEffect = "move";
              e.currentTarget.classList.add("text-indigo-400");
            }}
            onDragLeave={(e) => {
              e.currentTarget.classList.remove("text-indigo-400");
            }}
            onDrop={async (e) => {
              e.preventDefault();
              e.currentTarget.classList.remove("text-indigo-400");
              const draggedIds = getDraggedDocumentIds(e);
              if (draggedIds.length === 0) return;
              await moveDocumentsToParent(draggedIds, folder.id, { excludeId: folder.id });
            }}
          >
            <button
              onClick={() => {
                setCurrentPath(currentPath.slice(0, index + 1));
                setSelection([]);
              }}
              className={`font-black uppercase tracking-wider transition-colors select-none ${
                index === currentPath.length - 1 ? "text-white" : "text-gray-500 hover:text-white"
              }`}
            >
              <span className="pointer-events-none">{folder.title}</span>
            </button>
          </div>
        </React.Fragment>
      ))}
    </div>
  );
};

export default HomeBreadcrumbs;
