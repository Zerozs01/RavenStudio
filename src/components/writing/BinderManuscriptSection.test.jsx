import React from "react";
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import BinderManuscriptSection from "./BinderManuscriptSection";

vi.mock("./BinderChapterItem", () => ({
  default: ({ chapter }) => <div data-testid="chapter-item">{chapter.title}</div>,
}));

describe("BinderManuscriptSection", () => {
  const baseProps = {
    selectedScene: null,
    selectedChapter: null,
    expandedChapters: {},
    setExpandedChapters: vi.fn(),
    selectScene: vi.fn(),
    selectChapter: vi.fn(),
    addChapter: vi.fn(),
    addScene: vi.fn(),
    renameChapter: vi.fn(),
    renameScene: vi.fn(),
    moveChapter: vi.fn(),
    moveScene: vi.fn(),
    isRenamingBinder: null,
    setIsRenamingBinder: vi.fn(),
    renameValue: "",
    setRenameValue: vi.fn(),
    showBinderContextMenu: vi.fn(),
    onPinRelationships: vi.fn(),
  };

  it("does not crash when getManuscript returns non-array values", () => {
    for (const badValue of [null, undefined, "null", "{}", { chapters: [] }, 123]) {
      expect(() =>
        render(<BinderManuscriptSection {...baseProps} getManuscript={() => badValue} />)
      ).not.toThrow();
    }
  });

  it("renders chapters when getManuscript returns a valid array", () => {
    render(
      <BinderManuscriptSection
        {...baseProps}
        getManuscript={() => [{ id: "c1", title: "Chapter 1", scenes: [] }]}
      />
    );
    expect(screen.getByTestId("chapter-item")).toHaveTextContent("Chapter 1");
  });
});
