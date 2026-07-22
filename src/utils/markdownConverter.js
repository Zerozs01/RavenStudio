/**
 * Utility to convert Tiptap HTML string to Clean Markdown
 * Used for "Raven Dossier Protocol" exports.
 *
 * @format
 */

export const convertHtmlToMarkdown = (html) => {
  if (!html) return "";

  let md = html;

  // 1. Basic cleaning
  md = md.replace(/&nbsp;/g, " ");

  // 2. Blockquotes
  // Strategy: Add '> ' to the beginning, but real parsing is hard with regex.
  // Simple approach: Replace opening tag with marker, and formatting content.
  // Note: Tiptap puts <p> inside <blockquote>.
  // Example: <blockquote><p>Text</p></blockquote>
  // We want: > Text
  md = md.replace(/<blockquote[^>]*>/g, "\n> "); // Start blockquote
  md = md.replace(/<\/blockquote>/g, "\n");

  // 3. Headers
  md = md.replace(/<h1[^>]*>(.*?)<\/h1>/g, "# $1\n\n");
  md = md.replace(/<h2[^>]*>(.*?)<\/h2>/g, "## $1\n\n");
  md = md.replace(/<h3[^>]*>(.*?)<\/h3>/g, "### $1\n\n");
  md = md.replace(/<h4[^>]*>(.*?)<\/h4>/g, "#### $1\n\n");

  // 4. Bold / Italic
  md = md.replace(/<(strong|b)[^>]*>(.*?)<\/\1>/g, "**$2**");
  md = md.replace(/<(em|i)[^>]*>(.*?)<\/\1>/g, "*$2*");

  // 5. Lists
  // Unordered
  md = md.replace(/<ul[^>]*>/g, "");
  md = md.replace(/<\/ul>/g, "\n");
  // Ordered
  md = md.replace(/<ol[^>]*>/g, "");
  md = md.replace(/<\/ol>/g, "\n");
  // List Items
  md = md.replace(/<li[^>]*>(.*?)<\/li>/g, "- $1\n");

  // 6. Paragraphs
  md = md.replace(/<p[^>]*>/g, "");
  md = md.replace(/<\/p>/g, "\n\n");

  // 7. Line Breaks and Horizontal Rules
  md = md.replace(/<br\s*\/?>/g, "\n");
  md = md.replace(/<hr\s*\/?>/g, "\n---\n");

  // 8. Code Blocks
  md = md.replace(
    /<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/g,
    "```\n$1\n```\n"
  );
  md = md.replace(/<code[^>]*>(.*?)<\/code>/g, "`$1`");

  // 9. Links (Basic)
  md = md.replace(/<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/g, "[$2]($1)");

  // 10. Clean up multiple newlines (max 2)
  md = md.replace(/\n{3,}/g, "\n\n");

  // 11. Decode basic HTML entities (Manual for common ones)
  const entities = {
    "&lt;": "<",
    "&gt;": ">",
    "&amp;": "&",
    "&quot;": '"',
    "&#39;": "'",
  };
  md = md.replace(/&[a-z0-9#]+;/g, (match) => entities[match] || match);

  // 12. Strip any remaining tags (Sanitize)
  // Be careful not to strip generic < tag-like text if user wrote it, but it's HTML source so it should be strictly tags.
  md = md.replace(/<[^>]+>/g, "");

  // Trim
  return md.trim();
};

/**
 * Utility to convert HTML string to Clean Plain Text (.txt)
 */
export const convertHtmlToPlainText = (html) => {
  if (!html) return "";
  let text = html;
  text = text.replace(/&nbsp;/g, " ");
  text = text.replace(/<br\s*\/?>/gi, "\n");
  text = text.replace(/<\/p>/gi, "\n\n");
  text = text.replace(/<\/div>/gi, "\n");
  text = text.replace(/<\/h[1-6]>/gi, "\n\n");
  text = text.replace(/<li[^>]*>/gi, "• ");
  text = text.replace(/<\/li>/gi, "\n");
  text = text.replace(/<hr\s*\/?>/gi, "\n----------------------------------------\n");
  text = text.replace(/<[^>]+>/g, "");

  const entities = {
    "&lt;": "<",
    "&gt;": ">",
    "&amp;": "&",
    "&quot;": '"',
    "&#39;": "'",
  };
  text = text.replace(/&[a-z0-9#]+;/g, (match) => entities[match] || match);
  text = text.replace(/\n{3,}/g, "\n\n");
  return text.trim();
};

/**
 * Utility to strip Markdown formatting and yield pure Plain Text (.txt)
 */
export const convertMarkdownToPlainText = (md) => {
  if (!md) return "";
  let text = md;
  text = text.replace(/^#{1,6}\s+/gm, "");
  text = text.replace(/(\*\*|__|\*|_)(.*?)\1/g, "$2");
  text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  text = text.replace(/^>\s+/gm, "");
  text = text.replace(/^---+$/gm, "----------------------------------------");
  text = text.replace(/\n{3,}/g, "\n\n");
  return text.trim();
};

/**
 * Utility to convert Markdown bundle to HTML for Clipboard (Google Docs compatibility)
 */
export const convertMarkdownToHtml = (md) => {
  if (!md) return "";
  let html = md;

  // Escape HTML entities to prevent accidental XML rendering
  html = html
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Headers
  html = html.replace(/^#### (.*$)/gim, "<h4>$1</h4>");
  html = html.replace(/^### (.*$)/gim, "<h3>$1</h3>");
  html = html.replace(/^## (.*$)/gim, "<h2>$1</h2>");
  html = html.replace(/^# (.*$)/gim, "<h1>$1</h1>");

  // Horizontal rules
  html = html.replace(/^---$/gim, "<hr>");

  // Blockquotes
  html = html.replace(/^&gt; (.*$)/gim, "<blockquote>$1</blockquote>");

  // Bold & Italic
  html = html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*(.*?)\*/g, "<em>$1</em>");

  // Unordered Lists
  html = html.replace(/^- (.*$)/gim, "<li>$1</li>");
  html = html.replace(/(<li>.*<\/li>)/g, "<ul>$1</ul>");

  // Split into paragraphs for double newlines
  const paragraphs = html.split(/\n\n+/);
  html = paragraphs
    .map((p) => {
      const trimmed = p.trim();
      if (!trimmed) return "";
      if (/^<(h[1-6]|hr|blockquote|ul|ol|li)/i.test(trimmed)) {
        return trimmed;
      }
      return `<p>${trimmed.replace(/\n/g, "<br>")}</p>`;
    })
    .join("\n");

  return html;
};

