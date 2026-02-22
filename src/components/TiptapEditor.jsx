/**
 * TiptapEditor — Rich text editor component (Notion/Google Docs style)
 * 
 * v11.x Phase D5: Decomposed into focused modules.
 * - editor/TiptapEditor.css — ProseMirror styles (~280 lines)
 * - editor/useTiptapConfig.js — Extension config + slash command suggestion
 * 
 * @format
 */

import React, { useEffect, useCallback, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import EditorToolbar from './EditorToolbar';
import BlockContextMenu from './BlockContextMenu';
import FloatingMenu from './FloatingMenu';
import { debugLog } from '../utils/debug';
import {
  useSlashCommandSuggestion,
  buildEditorExtensions,
  getEditorProseClass,
} from './editor/useTiptapConfig';
import './editor/TiptapEditor.css';
import 'tippy.js/dist/tippy.css';

const TiptapEditor = ({ content, onChange, setEditorRef, isIncognito, isRawMode }) => {
  const [fontSize, setFontSize] = useState(18);
  const [contextMenu, setContextMenu] = useState({ show: false, x: 0, y: 0 });
  
  const getSuggestionConfig = useSlashCommandSuggestion();

  const editor = useEditor({
    extensions: buildEditorExtensions({ getSuggestionConfig }),
    content: content,
    autofocus: 'end',
    editorProps: {
      attributes: {
        class: getEditorProseClass(isIncognito, isRawMode),
      },
      // Handle drop from Research Page
      handleDrop: (view, event, slice, moved) => {
        const imageUrl = event.dataTransfer?.getData('application/raven-image-url');
        
        if (imageUrl) {
          const coordinates = view.posAtCoords({ left: event.clientX, top: event.clientY });
          if (coordinates) {
            const { schema } = view.state;
            const node = schema.nodes.image?.create({ src: imageUrl });
            if (node) {
              const transaction = view.state.tr.insert(coordinates.pos, node);
              view.dispatch(transaction);
              debugLog('📸 Inserted image from Research:', imageUrl);
              return true;
            }
          }
        }
        
        return false;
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
          class: getEditorProseClass(isIncognito, isRawMode),
        },
      },
    });
  }, [editor, isIncognito, isRawMode]);

  // Handle right-click on drag handle
  useEffect(() => {
    const handleDragHandleContext = (e) => {
      if (e.target.classList.contains('drag-handle') && editor) {
        e.preventDefault();
        
        const pos = editor.view.posAtCoords({ left: e.clientX + 30, top: e.clientY });
        if (pos) {
          editor.chain().focus().setTextSelection(pos.pos).run();
        }
        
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
