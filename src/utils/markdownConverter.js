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
