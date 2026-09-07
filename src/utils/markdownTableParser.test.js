import { describe, it, expect } from "vitest";
import {
  isMarkdownTableText,
  markdownTableToHTML,
  tryConvertMarkdownTable,
} from "./markdownTableParser";

describe("markdownTableParser", () => {
  it("detects valid markdown table text", () => {
    const tableStr = `
| Header 1 | Header 2 |
| --- | --- |
| Cell 1 | Cell 2 |
    `;
    expect(isMarkdownTableText(tableStr)).toBe(true);
  });

  it("detects table text without outer pipes", () => {
    const tableStr = `
Header 1 | Header 2 | Header 3
--- | --- | ---
Val 1 | Val 2 | Val 3
    `;
    expect(isMarkdownTableText(tableStr)).toBe(true);
  });

  it("rejects non-table text", () => {
    const normalText = "This is a normal paragraph with | pipe symbol but not a table.";
    expect(isMarkdownTableText(normalText)).toBe(false);
  });

  it("converts markdown table to valid HTML table structure", () => {
    const tableStr = `
| Name | Role | Score |
| :--- | :---: | ---: |
| Alice | Protagonist | 100 |
| Bob | Antagonist | **50** |
    `;
    const html = markdownTableToHTML(tableStr);
    expect(html).toContain('<table class="raven-table">');
    expect(html).toContain('<thead><tr><th style="text-align: left">Name</th>');
    expect(html).toContain('<th style="text-align: center">Role</th>');
    expect(html).toContain('<th style="text-align: right">Score</th>');
    expect(html).toContain('<td style="text-align: left">Alice</td>');
    expect(html).toContain('<strong>50</strong>');
  });

  it("tryConvertMarkdownTable parses raw and HTML wrapped table strings", () => {
    const rawTable = `| Title | Author |\n| --- | --- |\n| Raven | Author A |`;
    const res = tryConvertMarkdownTable(rawTable);
    expect(res).not.toBeNull();
    expect(res).toContain("Raven");
    expect(res).toContain("Author A");
  });
});
