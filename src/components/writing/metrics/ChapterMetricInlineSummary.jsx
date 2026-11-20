import React from "react";
import {
  buildChapterMetricSummary,
} from "../../../utils/chapterMetrics";
import SceneMetricStrip from "./SceneMetricStrip";

const ChapterMetricInlineSummary = ({
  chapter,
  chapterIdx,
  className = "",
}) => {
  const summary = buildChapterMetricSummary(chapter, chapterIdx);

  if (summary.sceneCount === 0) {
    return null;
  }

  return (
    <SceneMetricStrip
      entries={summary.averageEntries}
      variant="summary"
      className={className}
      titlePrefix={`${summary.chapterTitle} average pulse`}
    />
  );
};

export default ChapterMetricInlineSummary;
