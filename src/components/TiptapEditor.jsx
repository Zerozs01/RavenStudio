import React, { useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import Placeholder from '@tiptap/extension-placeholder';
import { CustomClasses } from '../extensions/CustomClasses';

const TiptapEditor = ({ content, onChange, setEditorRef, isIncognito, isRawMode }) => {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
            levels: [1, 2, 3],
        },
      }),
      Underline,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      CustomClasses,
      Placeholder.configure({
        placeholder: 'พิมพ์ / เพื่อเรียกใช้คำสั่ง... หรือเริ่มจารึกความเร้าใจลงในหน้ากระดาษ',
        editorProps: { 
            class: 'text-gray-500' 
        }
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
            // Only update if content is significantly different to avoid cursor jumps
            // Ideally we should use JSON state for more robustness
            if(Math.abs(content.length - editor.getHTML().length) > 10) {
                 editor.commands.setContent(content);
            }
      }
  }, [content, editor]);

  return (
    <div className="tiptap-container h-full overflow-y-auto custom-scrollbar pt-8 pb-32">
      <EditorContent editor={editor} />
    </div>
  );
};

export default TiptapEditor;
