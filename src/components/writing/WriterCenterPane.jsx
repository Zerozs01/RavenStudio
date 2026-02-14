import React, { Suspense, useState } from "react";
import { useWriterTimelineLayout } from "../../hooks";
import EditorToolbar from "../EditorToolbar";
import TimelineView from "./TimelineView";
import CorkboardView from "./CorkboardView";
import OutlinerView from "./OutlinerView";
import WriterViewToolbar from "./WriterViewToolbar";

const TiptapEditor = React.lazy(() => import("../TiptapEditor"));

const WriterCenterPane = ({
  isBinderOpen,
  setBinderOpen,
  selectedScene,
  selectedChapter,
  getManuscript,
  getSelectedSceneObj,
  currentDoc,
  viewMode,
  setViewMode,
  isRightSidebarOpen,
  setRightSidebarOpen,
  editorRef,
  setEditorRef,
  content,
  setContent,
  isIncognito,
  selectScene,
  selectChapter,
  updateDocumentById,
}) => {
  const [viewExpandedChapters, setViewExpandedChapters] = useState({});
  const [expandedOutlineChapters, setExpandedOutlineChapters] = useState({});

  const { handleTimelineLayoutChange } = useWriterTimelineLayout({
    currentDoc,
    updateDocumentById,
  });

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#111]">
      <WriterViewToolbar
        isBinderOpen={isBinderOpen}
        setBinderOpen={setBinderOpen}
        selectedScene={selectedScene}
        selectedChapter={selectedChapter}
        getManuscript={getManuscript}
        getSelectedSceneObj={getSelectedSceneObj}
        currentDocTitle={currentDoc.title}
        viewMode={viewMode}
        setViewMode={setViewMode}
        isRightSidebarOpen={isRightSidebarOpen}
        setRightSidebarOpen={setRightSidebarOpen}
      />

      {viewMode === "document" && (
        <div className="flex-1 flex flex-col overflow-hidden">
          <EditorToolbar editor={editorRef?.current} />

          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <Suspense
              fallback={
                <div className="h-full flex items-center justify-center text-xs text-gray-500 font-mono uppercase tracking-widest">
                  Loading editor...
                </div>
              }
            >
              <TiptapEditor
                content={content}
                onChange={setContent}
                setEditorRef={setEditorRef}
                isIncognito={isIncognito}
              />
            </Suspense>
          </div>

        </div>
      )}

      {viewMode === "outline" && (
        <OutlinerView
          manuscript={getManuscript()}
          selectedScene={selectedScene}
          selectedChapter={selectedChapter}
          selectScene={selectScene}
          selectChapter={selectChapter}
          expandedOutlineChapters={expandedOutlineChapters}
          setExpandedOutlineChapters={setExpandedOutlineChapters}
        />
      )}

      {viewMode === "corkboard" && (
        <CorkboardView
          manuscript={getManuscript()}
          viewExpandedChapters={viewExpandedChapters}
          setViewExpandedChapters={setViewExpandedChapters}
          selectedScene={selectedScene}
          selectedChapter={selectedChapter}
          selectScene={selectScene}
          selectChapter={selectChapter}
        />
      )}

      {viewMode === "timeline" && (
        <TimelineView
          manuscript={getManuscript()}
          timelineLayout={currentDoc?.timelineLayout}
          onLayoutChange={handleTimelineLayoutChange}
          onSceneClick={(chapterIdx, sceneIdx) => selectScene(chapterIdx, sceneIdx)}
          onSceneDoubleClick={(chapterIdx, sceneIdx) => {
            selectScene(chapterIdx, sceneIdx);
            setViewMode("document");
          }}
          selectedScene={selectedScene}
        />
      )}
    </div>
  );
};

export default WriterCenterPane;
