import React, { useEffect, useCallback, useState } from 'react';
import { useEditor, EditorContent, ReactRenderer } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import Placeholder from '@tiptap/extension-placeholder';
import Dropcursor from '@tiptap/extension-dropcursor';
import { ResizableImage } from '../extensions/ResizableImage';
import GlobalDragHandle from 'tiptap-extension-global-drag-handle';
import { Callout } from '../extensions/Callout';
import { CustomBlockquote } from '../extensions/CustomBlockquote';
import { ToggleItem, ToggleSummary, ToggleContent } from '../extensions/ToggleList';
import EditorToolbar from './EditorToolbar';
import { SlashCommands, slashCommandItems } from '../extensions/SlashCommands';
import SlashCommandList from './SlashCommandList';
import tippy from 'tippy.js';
import 'tippy.js/dist/tippy.css';
import BlockContextMenu from './BlockContextMenu';
import FloatingMenu from './FloatingMenu';
import { debugLog } from '../utils/debug';

const TiptapEditor = ({ content, onChange, setEditorRef, isIncognito, isRawMode }) => {
  const [fontSize, setFontSize] = useState(18);
  const [contextMenu, setContextMenu] = useState({ show: false, x: 0, y: 0 });
  
  // Slash Command Suggestion Config
  const getSuggestionConfig = useCallback(() => ({
    items: ({ query }) => {
      const q = query.toLowerCase().trim();
      if (!q) return slashCommandItems.slice(0, 10);
      
      return slashCommandItems.filter(item => {
        const title = item.title.toLowerCase();
        const aliases = item.aliases || [];
        
        // Check title match
        if (title.includes(q) || title.startsWith(q)) return true;
        
        // Check aliases match
        for (const alias of aliases) {
          if (alias.toLowerCase().includes(q) || alias.toLowerCase().startsWith(q)) return true;
        }
        
        // Check without spaces
        const qNoSpace = q.replace(/\s+/g, '');
        if (title.replace(/\s+/g, '').includes(qNoSpace)) return true;
        
        return false;
      }).slice(0, 10);
    },
    render: () => {
      let component;
      let popup;

      return {
        onStart: (props) => {
          component = new ReactRenderer(SlashCommandList, {
            props,
            editor: props.editor,
          });

          if (!props.clientRect) return;

          popup = tippy('body', {
            getReferenceClientRect: props.clientRect,
            appendTo: () => document.body,
            content: component.element,
            showOnCreate: true,
            interactive: true,
            trigger: 'manual',
            placement: 'bottom-start',
            theme: 'dark',
          });
        },
        onUpdate(props) {
          component?.updateProps(props);
          if (!props.clientRect) return;
          popup?.[0]?.setProps({
            getReferenceClientRect: props.clientRect,
          });
        },
        onKeyDown(props) {
          if (props.event.key === 'Escape') {
            popup?.[0]?.hide();
            return true;
          }
          return component?.ref?.onKeyDown(props);
        },
        onExit() {
          popup?.[0]?.destroy();
          component?.destroy();
        },
      };
    },
  }), []);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
            levels: [1, 2, 3],
        },
        blockquote: false, // Disable to use CustomBlockquote
        dropcursor: false,
      }),
      CustomBlockquote, // Custom blockquote with background color support
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      Callout,
      // Resizable Image extension (from Research Page) - Google Docs style
      ResizableImage.configure({
        inline: false,
        allowBase64: false, // Use vault:// protocol URLs
      }),
      SlashCommands.configure({
        suggestion: getSuggestionConfig(),
      }),
      Dropcursor.configure({
        color: '#6366f1',
        width: 3,
      }),
      GlobalDragHandle.configure({
        dragHandleWidth: 20,
        scrollTreshold: 100,
      }),
      Placeholder.configure({
        placeholder: 'พิมพ์ / เพื่อเรียกใช้คำสั่ง...',
      }),
      // Custom Toggle List
      ToggleItem,
      ToggleSummary,
      ToggleContent,
    ],
    content: content,
    autofocus: 'end',
    editorProps: {
      attributes: {
        class: `prose prose-invert max-w-none focus:outline-none min-h-[400px] transition-all duration-500 font-serif leading-relaxed ${isIncognito ? 'blur-3xl opacity-5 select-none grayscale' : 'opacity-100'} ${isRawMode ? 'prose-red' : 'prose-indigo'}`,
      },
      // Handle drop from Research Page
      handleDrop: (view, event, slice, moved) => {
        // Check for Research Page image drop
        const ravenData = event.dataTransfer?.getData('application/raven-research');
        const imageUrl = event.dataTransfer?.getData('application/raven-image-url');
        
        if (imageUrl) {
          // Insert image at drop position
          const coordinates = view.posAtCoords({ left: event.clientX, top: event.clientY });
          if (coordinates) {
            const { schema } = view.state;
            const node = schema.nodes.image?.create({ src: imageUrl });
            if (node) {
              const transaction = view.state.tr.insert(coordinates.pos, node);
              view.dispatch(transaction);
              debugLog('📸 Inserted image from Research:', imageUrl);
              return true; // Prevent default handling
            }
          }
        }
        
        return false; // Let TipTap handle other drops
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  // Expose editor instance to parent
  useEffect(() => {
    if (editor && setEditorRef) {
      setEditorRef(editor);
    }
  }, [editor, setEditorRef]);

  // Handle external content updates (e.g. loading from DB, switching scenes)
  useEffect(() => {
      if (editor && content !== editor.getHTML()) {
           editor.commands.setContent(content || '');
      }
  }, [content, editor]);

  // Update editor classes when modes change (Incognito / Raw Mode)
  useEffect(() => {
    if (!editor) return;
    
    editor.setOptions({
      editorProps: {
        attributes: {
          class: `prose prose-invert max-w-none focus:outline-none min-h-[400px] transition-all duration-500 font-serif leading-relaxed ${isIncognito ? 'blur-3xl opacity-5 select-none grayscale' : 'opacity-100'} ${isRawMode ? 'prose-red' : 'prose-indigo'}`,
        },
      },
    });
  }, [editor, isIncognito, isRawMode]);

  // Handle right-click on drag handle
  useEffect(() => {
    const handleDragHandleContext = (e) => {
      if (e.target.classList.contains('drag-handle') && editor) {
        e.preventDefault();
        
        // หาตำแหน่ง node จาก drag handle position
        const pos = editor.view.posAtCoords({ left: e.clientX + 30, top: e.clientY });
        if (pos) {
          // Focus และ select block ที่ drag handle ชี้อยู่
          editor.chain().focus().setTextSelection(pos.pos).run();
        }
        
        // เปิด context menu หลังจาก focus
        setTimeout(() => {
          setContextMenu({ show: true, x: e.clientX, y: e.clientY });
        }, 50);
      }
    };
    document.addEventListener('contextmenu', handleDragHandleContext);
    return () => document.removeEventListener('contextmenu', handleDragHandleContext);
  }, [editor]);

  return (
    <div className="tiptap-container h-full flex flex-col">
      {/* Fixed Header Toolbar - Google Docs Style */}
      <EditorToolbar editor={editor} fontSize={fontSize} setFontSize={setFontSize} />
      
      {/* Editor Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="max-w-4xl mx-auto px-8 py-6" style={{ fontSize: `${fontSize}px` }}>
        <style>{`
        /* Dynamic Font Size Override for Tailwind Prose */
        .ProseMirror {
           font-size: 1em; /* Inherit from wrapper */
        }
        .ProseMirror p, .ProseMirror ul, .ProseMirror ol, .ProseMirror span {
           font-size: 1em !important;
        }
        .ProseMirror h1 { font-size: 2.25em !important; }
        .ProseMirror h2 { font-size: 1.75em !important; }
        .ProseMirror h3 { font-size: 1.5em !important; }

        /* Quote Block - Notion Style */
        .ProseMirror .quote-block,
        .ProseMirror blockquote {
          border-left: 4px solid #6366f1;
          background: rgba(99, 102, 241, 0.08);
          padding: 1rem 1.5rem;
          margin: 1rem 0;
          border-radius: 0 0.75rem 0.75rem 0;
          font-style: italic;
          color: #a5b4fc;
        }

        /* Callout Block - Notion Style */
        .ProseMirror .callout-block {
          background: rgba(45, 45, 45, 0.8);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 0.75rem;
          padding: 1rem 1.25rem;
          margin: 1rem 0;
          display: flex;
          align-items: flex-start;
          gap: 0.75rem;
        }
        .ProseMirror .callout-block::before {
          content: '💡';
          font-size: 1.25rem;
          flex-shrink: 0;
        }
        .ProseMirror .callout-block[data-type="warning"]::before {
          content: '⚠️';
        }
        .ProseMirror .callout-block[data-type="success"]::before {
          content: '✅';
        }
        .ProseMirror .callout-block[data-type="error"]::before {
          content: '❌';
        }

        /* Horizontal Rule */
        .ProseMirror hr {
          border: none;
          border-top: 2px solid rgba(255, 255, 255, 0.1);
          margin: 2rem 0;
        }

        /* Placeholder */
        .ProseMirror p.is-editor-empty:first-child::before {
          color: #4a5568;
          content: attr(data-placeholder);
          float: left;
          height: 0;
          pointer-events: none;
        }

        /* Global Drag Handle - Notion-like styling */
        .drag-handle {
          position: fixed;
          opacity: 0;
          transition: opacity 0.15s ease, transform 0.1s ease;
          border-radius: 0.2rem;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 16' fill='%236b7280'%3E%3Cpath d='M4 2a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM4 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM4 14a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM10 2a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM10 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM10 14a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z'/%3E%3C/svg%3E");
          background-size: contain;
          background-repeat: no-repeat;
          background-position: center;
          width: 0.85rem;
          height: 1.1rem;
          z-index: 100;
          cursor: grab;
        }
        
        /* Show drag handle when hovering over editor content */
        .ProseMirror:hover ~ .drag-handle,
        .drag-handle:hover,
        .drag-handle.show {
          opacity: 0.5;
        }
        
        .drag-handle:hover {
          opacity: 1;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 16' fill='%236366f1'%3E%3Cpath d='M4 2a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM4 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM4 14a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM10 2a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM10 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM10 14a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z'/%3E%3C/svg%3E");
          transform: scale(1.1);
        }
        
        .drag-handle:active {
          cursor: grabbing;
          opacity: 1;
        }

        /* Drop Cursor Indicator - Notion-like blue line */
        .ProseMirror .drop-cursor,
        .ProseMirror-dropcursor {
          background-color: #6366f1 !important;
          height: 2px !important;
          border-radius: 1px;
          box-shadow: 0 0 10px rgba(99, 102, 241, 0.6);
          animation: dropPulse 0.8s ease infinite;
        }
        
        @keyframes dropPulse {
          0%, 100% { box-shadow: 0 0 8px rgba(99, 102, 241, 0.4); }
          50% { box-shadow: 0 0 15px rgba(99, 102, 241, 0.8); }
        }

        /* Dragging State - smooth fade */
        .ProseMirror [draggable="true"],
        .ProseMirror .is-dragging {
          opacity: 0.4;
          transition: opacity 0.15s ease;
        }

        /* Block Selection Highlight */
        .ProseMirror .ProseMirror-selectednode {
          outline: 2px solid #6366f1;
          outline-offset: 2px;
          border-radius: 4px;
          box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.1);
        }

        /* Bullet List Styling */
        .ProseMirror ul {
          list-style-type: disc;
          padding-left: 1.5rem;
          margin: 0.5rem 0;
        }
        
        .ProseMirror ul li {
          margin-bottom: 0.25rem;
        }
        
        .ProseMirror ul li::marker {
          color: #6366f1;
        }

        /* Ordered List Styling */
        .ProseMirror ol {
          list-style-type: decimal;
          padding-left: 1.5rem;
          margin: 0.5rem 0;
        }
        
        .ProseMirror ol li {
          margin-bottom: 0.25rem;
        }
        
        .ProseMirror ol li::marker {
          color: #a855f7;
          font-weight: bold;
        }

        /* Custom Toggle List */
        .ProseMirror .toggle-item {
          background: rgba(99, 102, 241, 0.02);
          border: 1px solid rgba(99, 102, 241, 0.12);
          border-radius: 0.5rem;
          margin: 0.5rem 0;
          overflow: hidden;
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
        }
        
        .ProseMirror .toggle-item:hover {
          border-color: rgba(99, 102, 241, 0.25);
        }
        
        .ProseMirror .toggle-summary {
          padding: 0.5rem 0.75rem;
          cursor: pointer;
          font-weight: 500;
          color: #c7d2fe;
          background: rgba(99, 102, 241, 0.06);
          display: flex;
          align-items: center;
          gap: 0.5rem;
          transition: background 0.15s ease;
        }
        
        .ProseMirror .toggle-summary:hover {
          background: rgba(99, 102, 241, 0.12);
        }
        
        .ProseMirror .toggle-arrow {
          font-size: 0.6em;
          color: #818cf8;
          transition: transform 0.2s ease;
          display: inline-block;
          cursor: pointer;
          padding: 0.25rem;
          border-radius: 0.25rem;
        }
        
        .ProseMirror .toggle-arrow:hover {
          background: rgba(99, 102, 241, 0.2);
        }
        
        .ProseMirror .toggle-summary-text {
          flex: 1;
        }
        
        .ProseMirror .toggle-item.is-open .toggle-arrow {
          transform: rotate(90deg);
        }
        
        .ProseMirror .toggle-content {
          padding: 0.75rem 1rem;
          padding-left: 1.5rem;
          border-top: 1px solid rgba(99, 102, 241, 0.08);
          animation: toggleOpen 0.2s ease;
        }
        
        @keyframes toggleOpen {
          from {
            opacity: 0;
            transform: translateY(-8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .ProseMirror .toggle-item.is-closed .toggle-content {
          display: none;
        }
        
        .ProseMirror .toggle-item-content {
          display: contents;
        }

        /* Code Block */
        .ProseMirror pre {
          background: #0d0d0d;
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 0.5rem;
          padding: 1rem;
          font-family: 'JetBrains Mono', 'Fira Code', monospace;
          font-size: 0.9rem;
          overflow-x: auto;
        }
        
        .ProseMirror code {
          background: rgba(99, 102, 241, 0.15);
          color: #c4b5fd;
          padding: 0.15rem 0.4rem;
          border-radius: 0.25rem;
          font-size: 0.9em;
        }
        
        .ProseMirror pre code {
          background: none;
          color: inherit;
          padding: 0;
        }

        /* Inline Images from Research Page */
        .ProseMirror img {
          max-width: 100%;
          height: auto;
          border-radius: 0.75rem;
          border: 1px solid rgba(255, 255, 255, 0.1);
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
          margin: 1rem auto;
          display: block;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        
        .ProseMirror img:hover {
          transform: scale(1.01);
          box-shadow: 0 8px 30px rgba(99, 102, 241, 0.2);
        }
        
        .ProseMirror img.ProseMirror-selectednode {
          outline: 3px solid #6366f1;
          outline-offset: 3px;
        }
      `}</style>
          <EditorContent editor={editor} />
          
          {/* Floating Menu - appears when text is selected */}
          {editor && <FloatingMenu editor={editor} />}
        </div>
      </div>

      {/* Block Context Menu (Right-click on drag handle) */}
      {contextMenu.show && editor && (
        <BlockContextMenu
          editor={editor}
          position={{ x: contextMenu.x, y: contextMenu.y }}
          onClose={() => setContextMenu({ show: false, x: 0, y: 0 })}
        />
      )}
    </div>
  );
};

export default TiptapEditor;
