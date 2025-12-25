import React, { useEffect, useCallback, useState } from 'react';
import { useEditor, EditorContent, ReactRenderer } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import Placeholder from '@tiptap/extension-placeholder';
import Dropcursor from '@tiptap/extension-dropcursor';
import { Callout } from '../extensions/Callout';
import EditorToolbar from './EditorToolbar';
import { SlashCommands, slashCommandItems } from '../extensions/SlashCommands';
import SlashCommandList from './SlashCommandList';
import tippy from 'tippy.js';
import 'tippy.js/dist/tippy.css';

const TiptapEditor = ({ content, onChange, setEditorRef, isIncognito, isRawMode }) => {
  const [fontSize, setFontSize] = useState(18); // Default font size
  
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
        blockquote: {
          HTMLAttributes: {
            class: 'quote-block',
          },
        },
        dropcursor: false, // Disable to use custom config below
      }),
      Underline,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      Callout,
      SlashCommands.configure({
        suggestion: getSuggestionConfig(),
      }),
      Dropcursor.configure({
        color: '#6366f1',
        width: 3,
      }),
      Placeholder.configure({
        placeholder: 'พิมพ์ / เพื่อเรียกใช้คำสั่ง...',
      }),
    ],
    content: content,
    autofocus: 'end',
    editorProps: {
      attributes: {
        class: `prose prose-invert max-w-none focus:outline-none min-h-[400px] transition-all duration-500 font-serif leading-relaxed ${isIncognito ? 'blur-3xl opacity-5 select-none grayscale' : 'opacity-100'} ${isRawMode ? 'prose-red' : 'prose-indigo'}`,
        style: 'font-size: 1.15rem;',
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

  // Handle external content updates (e.g. loading from DB)
  useEffect(() => {
      if (editor && content !== editor.getHTML()) {
            if(Math.abs(content.length - editor.getHTML().length) > 10) {
                 editor.commands.setContent(content);
            }
      }
  }, [content, editor]);

  return (
    <div className="tiptap-container h-full flex flex-col">
      {/* Fixed Header Toolbar - Google Docs Style */}
      <EditorToolbar editor={editor} fontSize={fontSize} setFontSize={setFontSize} />
      
      {/* Editor Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="max-w-4xl mx-auto px-8 py-6" style={{ fontSize: `${fontSize}px` }}>
        <style>{`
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

        /* Drag Handle - Appears on hover */
        .ProseMirror > * {
          position: relative;
        }
        
        .ProseMirror > *:hover::before {
          content: '⋮⋮';
          position: absolute;
          left: -28px;
          top: 50%;
          transform: translateY(-50%);
          color: #4a5568;
          font-size: 14px;
          cursor: grab;
          opacity: 0.6;
          transition: opacity 0.2s, color 0.2s;
          user-select: none;
          letter-spacing: -2px;
        }
        
        .ProseMirror > *:hover::before:hover {
          opacity: 1;
          color: #6366f1;
        }
        
        .ProseMirror > *:active::before {
          cursor: grabbing;
        }

        /* Drop Cursor Indicator */
        .ProseMirror .drop-cursor {
          background-color: #6366f1 !important;
          box-shadow: 0 0 8px rgba(99, 102, 241, 0.5);
        }

        /* Dragging State */
        .ProseMirror [draggable="true"] {
          opacity: 0.5;
        }

        /* Block Selection Highlight */
        .ProseMirror .ProseMirror-selectednode {
          outline: 2px solid #6366f1;
          outline-offset: 2px;
          border-radius: 4px;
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

        /* Toggle List (Details/Summary) */
        .ProseMirror details {
          background: rgba(99, 102, 241, 0.05);
          border: 1px solid rgba(99, 102, 241, 0.2);
          border-radius: 0.5rem;
          margin: 0.5rem 0;
          padding: 0;
          overflow: hidden;
        }
        
        .ProseMirror details summary {
          padding: 0.75rem 1rem;
          cursor: pointer;
          font-weight: 600;
          color: #a5b4fc;
          background: rgba(99, 102, 241, 0.1);
          list-style: none;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        
        .ProseMirror details summary::before {
          content: '▶';
          font-size: 0.7em;
          transition: transform 0.2s;
        }
        
        .ProseMirror details[open] summary::before {
          transform: rotate(90deg);
        }
        
        .ProseMirror details summary::-webkit-details-marker {
          display: none;
        }
        
        .ProseMirror details > *:not(summary) {
          padding: 0.75rem 1rem;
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
      `}</style>
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
};

export default TiptapEditor;
