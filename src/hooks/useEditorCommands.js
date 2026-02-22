/** @format */

import { debugLog } from "../utils/debug";

export const useEditorCommands = ({ editorRef }) => {
  const insertText = (text) => {
    if (editorRef) {
      editorRef
        .chain()
        .focus()
        .insertContent(" " + text)
        .run();
    }
  };

  const insertResearchImage = (imageSrc, imageName) => {
    debugLog("🖼️ insertResearchImage called:", { imageSrc, imageName });
    if (!editorRef) return;
    editorRef
      .chain()
      .focus()
      .setImage({ src: imageSrc, alt: imageName, title: imageName })
      .run();
    debugLog("✅ Image inserted:", imageSrc);
  };

  const applyFormat = (type, val) => {
    if (!editorRef) return;
    switch (type) {
      case "color":
        editorRef.chain().focus().setColor(val).run();
        break;
      case "bold":
        editorRef.chain().focus().toggleBold().run();
        break;
      case "italic":
        editorRef.chain().focus().toggleItalic().run();
        break;
      case "underline":
        editorRef.chain().focus().toggleUnderline().run();
        break;
      case "strike":
        editorRef.chain().focus().toggleStrike().run();
        break;
      case "h1":
        editorRef.chain().focus().toggleHeading({ level: 1 }).run();
        break;
      case "h2":
        editorRef.chain().focus().toggleHeading({ level: 2 }).run();
        break;
      case "quote":
        editorRef.chain().focus().toggleBlockquote().run();
        break;
      case "callout":
        editorRef
          .chain()
          .focus()
          .setParagraph()
          .setMark("textStyle", { color: "#fb923c" })
          .insertContent("> [!CALLOUT] ")
          .run();
        break;
      case "center":
        editorRef.chain().focus().setTextAlign("center").run();
        break;
      case "right":
        editorRef.chain().focus().setTextAlign("right").run();
        break;
      case "justify":
        editorRef.chain().focus().setTextAlign("justify").run();
        break;
      case "left":
        editorRef.chain().focus().setTextAlign("left").run();
        break;
      default:
        return;
    }
  };

  return { insertText, insertResearchImage, applyFormat };
};
