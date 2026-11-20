import React, { Suspense, useEffect, useRef, useState } from "react";
import { useWriterTimelineLayout } from "../../hooks";
import EditorToolbar from "../EditorToolbar";
import TimelineView from "./TimelineView";
import CorkboardView from "./CorkboardView";
import OutlinerView from "./OutlinerView";
import WriterViewToolbar from "./WriterViewToolbar";
import WriterEditorLoadingFallback from "./WriterEditorLoadingFallback";

const TiptapEditor = React.lazy(() => import("../TiptapEditor"));

const buildFocusedExpandedChapters = (manuscript, activeChapterIdx) =>
  manuscript.reduce((expanded, _chapter, chapterIdx) => {
    expanded[chapterIdx] =
      activeChapterIdx !== null && activeChapterIdx === chapterIdx;
    return expanded;
  }, {});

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
  setToolkitTab,
  isRightSidebarOpen,
  setRightSidebarOpen,
  editorRef,
  setEditorRef,
  content,
  setContent,
  isIncognito,
  inspectScene,
  selectScene,
  selectChapter,
  updateDocumentById,
}) => {
  const manuscript = getManuscript();
  const [viewExpandedChapters, setViewExpandedChapters] = useState({});
  const [expandedOutlineChapters, setExpandedOutlineChapters] = useState({});
  const [editorialFilterKeys, setEditorialFilterKeys] = useState([]);
  const initializedViewModesRef = useRef({
    outline: false,
    corkboard: false,
    docId: null,
  });

  const { handleTimelineLayoutChange } = useWriterTimelineLayout({
    currentDoc,
    updateDocumentById,
  });

  useEffect(() => {
    if (initializedViewModesRef.current.docId === currentDoc?.id) return;

    initializedViewModesRef.current = {
      outline: false,
      corkboard: false,
      docId: currentDoc?.id || null,
    };
    setViewExpandedChapters({});
    setExpandedOutlineChapters({});
    setEditorialFilterKeys([]);
  }, [currentDoc?.id]);

  useEffect(() => {
    if (viewMode !== "outline" && viewMode !== "corkboard") return;

    const activeChapterIdx =
      selectedScene?.chapterIdx ??
      selectedChapter ??
      (manuscript.length > 0 ? 0 : null);
    const nextExpanded = buildFocusedExpandedChapters(
      manuscript,
      activeChapterIdx,
    );

    if (viewMode === "outline" && !initializedViewModesRef.current.outline) {
      setExpandedOutlineChapters(nextExpanded);
      initializedViewModesRef.current.outline = true;
    }

    if (
      viewMode === "corkboard" &&
      !initializedViewModesRef.current.corkboard
    ) {
      setViewExpandedChapters(nextExpanded);
      initializedViewModesRef.current.corkboard = true;
    }
  }, [manuscript, selectedChapter, selectedScene?.chapterIdx, viewMode]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#111]">
      <WriterViewToolbar
        isBinderOpen={isBinderOpen}
        setBinderOpen={setBinderOpen}
        selectedScene={selectedScene}
        selectedChapter={selectedChapter}
        getManuscript={() => manuscript}
        getSelectedSceneObj={getSelectedSceneObj}
        currentDocTitle={currentDoc.title}
        viewMode={viewMode}
        setViewMode={setViewMode}
        isRightSidebarOpen={isRightSidebarOpen}
        setRightSidebarOpen={setRightSidebarOpen}
      />

      {viewMode === "document" && (
        <div className="flex-1 flex flex-col overflow-hidden bg-[#1e1e1e]">
          <EditorToolbar editor={editorRef?.current} />

          <div className="flex-1 overflow-y-auto custom-scrollbar bg-[#1e1e1e]">
            <Suspense fallback={<WriterEditorLoadingFallback />}>
              <TiptapEditor
                content={content}
                onChange={setContent}
                setEditorRef={setEditorRef}
                isIncognito={isIncognito}
                characters={currentDoc?.characters || []}
              />
            </Suspense>
          </div>

        </div>
      )}

      {viewMode === "outline" && (
        <OutlinerView
          manuscript={manuscript}
          selectedScene={selectedScene}
          selectedChapter={selectedChapter}
          selectScene={selectScene}
          selectChapter={selectChapter}
          expandedOutlineChapters={expandedOutlineChapters}
          setExpandedOutlineChapters={setExpandedOutlineChapters}
          symbolRegistry={currentDoc?.symbolRegistry ?? []}
          editorialFilterKeys={editorialFilterKeys}
          setEditorialFilterKeys={setEditorialFilterKeys}
        />
      )}

      {viewMode === "corkboard" && (
        <CorkboardView
          manuscript={manuscript}
          viewExpandedChapters={viewExpandedChapters}
          setViewExpandedChapters={setViewExpandedChapters}
          selectedScene={selectedScene}
          selectedChapter={selectedChapter}
          selectScene={selectScene}
          selectChapter={selectChapter}
          symbolRegistry={currentDoc?.symbolRegistry ?? []}
          editorialFilterKeys={editorialFilterKeys}
          setEditorialFilterKeys={setEditorialFilterKeys}
        />
      )}

      {viewMode === "timeline" && (
        <TimelineView
          manuscript={manuscript}
          timelineLayout={currentDoc?.timelineLayout}
          onLayoutChange={handleTimelineLayoutChange}
          onSceneClick={(chapterIdx, sceneIdx) => {
            inspectScene(chapterIdx, sceneIdx);
            setRightSidebarOpen(true);
          }}
          onSceneDoubleClick={(chapterIdx, sceneIdx) => {
            selectScene(chapterIdx, sceneIdx);
            setViewMode("document");
          }}
          onMetricPointClick={(chapterIdx, sceneIdx) => {
            inspectScene(chapterIdx, sceneIdx);
            setToolkitTab("metrics");
            setRightSidebarOpen(true);
          }}
          selectedScene={selectedScene}
        />
      )}
    </div>
  );
};

export default WriterCenterPane;
