/**
 * Utility for detecting and converting Markdown table strings to HTML table structures.
 * Supports standard GFM (GitHub Flavored Markdown) table syntax:
 * - With or without outer pipes (| Header | vs Header |)
 * - Text alignments (:---, :---:, ---:)
 * - Inline formatting (bold, italic, code) inside cell content
 *
 * @format
 */

/**
 * Checks if a line is a Markdown table separator (e.g. "| --- | :---: | ---: |")
 */
function isSeparatorLine(line) {
  if (!line || !line.includes("-")) return false;
  const cleaned = line.replace(/^\|/, "").replace(/\|$/, "").trim();
  if (!cleaned) return false;
  const parts = cleaned.split("|");
  if (parts.length < 1) return false;

  return parts.every((part) => {
    const p = part.trim();
    return /^:?-+:?$/.test(p);
  });
}

/**
 * Splits a row line into individual cell text.
 */
function parseRowCells(line) {
  let trimmed = line.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
  return trimmed.split("|").map((cell) => cell.trim());
}

/**
 * Parses alignment from separator cells.
 * Returns array of alignment strings: 'left', 'center', 'right', or null.
 */
function parseAlignments(separatorLine) {
  const cleaned = separatorLine.replace(/^\|/, "").replace(/\|$/, "").trim();
  const parts = cleaned.split("|");
  return parts.map((part) => {
    const p = part.trim();
    if (p.startsWith(":") && p.endsWith(":")) return "center";
    if (p.endsWith(":")) return "right";
    if (p.startsWith(":")) return "left";
    return null;
  });
}

/**
 * Simple HTML escaping and basic inline Markdown parser for cell content
 */
function formatCellContent(cellText) {
  if (!cellText) return "";
  let html = cellText
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Bold (**text** or __text__)
  html = html.replace(/(\*\*|__)(.*?)\1/g, "<strong>$2</strong>");
  // Italic (*text* or _text_)
  html = html.replace(/(\*|_)(.*?)\1/g, "<em>$2</em>");
  // Code (`text`)
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");

  return html;
}

/**
 * Checks if a string contains Markdown table format.
 * A markdown table requires at least 2 lines (header + separator line).
 *
 * @param {string} text - The input plain text
 * @returns {boolean}
 */
export function isMarkdownTableText(text) {
  if (!text || typeof text !== "string") return false;

  const lines = text
    .trim()
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length < 2) return false;

  let separatorIdx = -1;
  for (let i = 1; i < lines.length; i++) {
    if (isSeparatorLine(lines[i])) {
      separatorIdx = i;
      break;
    }
  }

  if (separatorIdx === -1) return false;

  const headerLine = lines[separatorIdx - 1];
  if (!headerLine.includes("|")) return false;

  const headerCells = parseRowCells(headerLine);
  if (headerCells.length < 1) return false;

  const separatorCells = parseRowCells(lines[separatorIdx]);
  if (separatorCells.length < 1) return false;

  return true;
}

/**
 * Converts a Markdown table text string into an HTML table string.
 *
 * @param {string} text - Markdown table text
 * @returns {string|null} - HTML table string or null if invalid
 */
export function markdownTableToHTML(text) {
  if (!isMarkdownTableText(text)) return null;

  const lines = text
    .trim()
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  let separatorIdx = -1;
  for (let i = 1; i < lines.length; i++) {
    if (isSeparatorLine(lines[i])) {
      separatorIdx = i;
      break;
    }
  }

  if (separatorIdx === -1) return null;

  const headerLine = lines[separatorIdx - 1];
  const separatorLine = lines[separatorIdx];
  const alignments = parseAlignments(separatorLine);

  const headerCells = parseRowCells(headerLine);

  let html = '<table class="raven-table"><thead><tr>';
  headerCells.forEach((cell, idx) => {
    const align = alignments[idx] || null;
    const styleAttr = align ? ` style="text-align: ${align}"` : "";
    html += `<th${styleAttr}>${formatCellContent(cell)}</th>`;
  });
  html += "</tr></thead><tbody>";

  for (let i = separatorIdx + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.includes("|")) continue;
    const cells = parseRowCells(line);

    html += "<tr>";
    const colCount = headerCells.length;
    for (let c = 0; c < colCount; c++) {
      const cellValue = cells[c] || "";
      const align = alignments[c] || null;
      const styleAttr = align ? ` style="text-align: ${align}"` : "";
      html += `<td${styleAttr}>${formatCellContent(cellValue)}</td>`;
    }
    html += "</tr>";
  }

  html += "</tbody></table>";
  return html;
}

/**
 * Attempts to extract and convert Markdown table format from pasted text or HTML snippet.
 * Returns converted HTML table string if found, otherwise returns null.
 */
export function tryConvertMarkdownTable(inputStr) {
  if (!inputStr || typeof inputStr !== "string") return null;

  if (isMarkdownTableText(inputStr)) {
    return markdownTableToHTML(inputStr);
  }

  if (
    inputStr.includes("<pre") ||
    inputStr.includes("<p") ||
    inputStr.includes("<div")
  ) {
    try {
      if (typeof DOMParser !== "undefined") {
        const parser = new DOMParser();
        const doc = parser.parseFromString(inputStr, "text/html");
        const textContent = doc.body.textContent || "";
        if (isMarkdownTableText(textContent)) {
          return markdownTableToHTML(textContent);
        }
      }
    } catch {
      // Ignore parser errors
    }
  }

  return null;
}
