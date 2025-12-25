import React, { useEffect, useCallback } from 'react';
import { useEditor, EditorContent, ReactRenderer } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import Placeholder from '@tiptap/extension-placeholder';
import { Callout } from '../extensions/Callout';
import EditorToolbar from './EditorToolbar';
import { SlashCommands, slashCommandItems } from '../extensions/SlashCommands';
import SlashCommandList from './SlashCommandList';
import tippy from 'tippy.js';
import 'tippy.js/dist/tippy.css';

const TiptapEditor = ({ content, onChange, setEditorRef, isIncognito, isRawMode }) => {
  
  // Slash Command Suggestion Config
  const getSuggestionConfig = useCallback(() => ({
    items: ({ query }) => {
      return slashCommandItems.filter(item =>
        item.title.toLowerCase().startsWith(query.toLowerCase())
      ).slice(0, 10);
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
      <EditorToolbar editor={editor} />
      
      {/* Editor Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar pb-32 px-4">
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
      `}</style>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
};

export default TiptapEditor;
