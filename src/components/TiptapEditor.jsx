/**
 * TiptapEditor — Rich text editor component (Notion/Google Docs style)
 * 
 * v11.x Phase D5: Decomposed into focused modules.
 * - editor/TiptapEditor.css — ProseMirror styles (~280 lines)
 * - editor/useTiptapConfig.js — Extension config + slash command suggestion
 * 
 * @format
 */

import React, { useEffect, useCallback, useMemo, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import EditorToolbar from './EditorToolbar';
import BlockContextMenu from './BlockContextMenu';
import FloatingMenu from './FloatingMenu';
import EditorSearchWidget from './editor/EditorSearchWidget';
import SomaticCuePromptPanel from './editor/SomaticCuePromptPanel';
import { debugLog } from '../utils/debug';
import { useSettingsStore } from '../stores';
import { getIpcRenderer } from '../utils/electronBridge';
import { extractImageFilesFromEvent, savePastedImageToVault } from '../utils/clipboardImageHelper';
import {
  useSlashCommandSuggestion,
  useCharacterMentionSuggestion,
  buildEditorExtensions,
  getEditorProseClass,
} from './editor/useTiptapConfig';
import {
  analyzeSomaticCueText,
  loadSomaticCueSuggestions,
} from '../utils/somaticCuePrompt';
import { tryConvertMarkdownTable } from '../utils/markdownTableParser';
import './editor/TiptapEditor.css';
import 'tippy.js/dist/tippy.css';

const TiptapEditor = ({ content, onChange, setEditorRef, isIncognito, isRawMode, characters }) => {
  const [fontSize, setFontSize] = useState(18);
  const [contextMenu, setContextMenu] = useState({ show: false, x: 0, y: 0 });
  const [somaticPrompt, setSomaticPrompt] = useState({
    key: null,
    analysis: null,
    suggestions: [],
    loading: false,
  });
  const [dismissedPromptKey, setDismissedPromptKey] = useState(null);
  
  const isUpdatingRef = React.useRef(false);
  const somaticRequestIdRef = React.useRef(0);
  const somaticCueCustomSuggestions = useSettingsStore(
    (state) => state.somaticCueCustomSuggestions,
  );

  const getSuggestionConfig = useSlashCommandSuggestion();
  const getCharacterMentionConfig = useCharacterMentionSuggestion(characters);

  const getActiveParagraphContext = useCallback((instance) => {
    // ป้องกันการแครชหาก Editor ถูกทำลายแล้ว (เช่น ตอนเปลี่ยนหน้า/สลับแท็บอย่างรวดเร็วใน React StrictMode)
    if (!instance || instance.isDestroyed || !instance.state) return null;

    const { $from } = instance.state.selection;
    for (let depth = $from.depth; depth >= 0; depth -= 1) {
      const node = $from.node(depth);
      if (node?.type?.name !== 'paragraph') continue;

      return {
        start: $from.start(depth),
        text: node.textContent || '',
      };
    }
    return null;
  }, []);

  const lastSyncedContentRef = React.useRef(content);

  const editorExtensions = useMemo(
    () => buildEditorExtensions({ getSuggestionConfig, getCharacterMentionConfig }),
    [getSuggestionConfig, getCharacterMentionConfig]
  );

  const editor = useEditor({
    extensions: editorExtensions,
    content: content,
    autofocus: 'end',
    editorProps: {
      attributes: {
        class: getEditorProseClass(isIncognito, isRawMode),
        spellcheck: 'false',
      },
      // Handle plain text paste (e.g. Markdown tables copied as plain text)
      transformPastedText(text) {
        if (!text) return text;
        const htmlTable = tryConvertMarkdownTable(text);
        if (htmlTable) {
          return htmlTable;
        }
        return text;
      },
      // Handle pasted HTML from external apps like Notion, VS Code, ChatGPT
      transformPastedHTML(html) {
        if (!html) return html;

        console.log("Raven Intercepted Paste HTML length:", html.length);

        // Check if pasted HTML contains a Markdown table format
        const markdownTableHtml = tryConvertMarkdownTable(html);
        if (markdownTableHtml) {
          return markdownTableHtml;
        }

        // 0. Pre-process literal '&lt;aside&gt;' text into true HTML tags before DOM is parsed
        html = html.replace(/&lt;aside&gt;/gi, '<aside>').replace(/&lt;\/aside&gt;/gi, '</aside>');

        try {
          const parser = new DOMParser();
          // Wrap in a body tag just to be safe
          const doc = parser.parseFromString('<body>' + html + '</body>', 'text/html');

          // Pre-process asides/callouts to see if they are actually Markdown Toggles from Notion
          const allAsides = doc.querySelectorAll('aside, .notion-callout');
          allAsides.forEach(aside => {
             const textContent = aside.textContent.trim();
             // Check if it's a markdown toggle export (Starts with #, ##, ###, or ▼, ►)
             const isMarkdownToggle = /^(#{1,3}\s|[▼►]\s*)/.test(textContent);
             
             if (isMarkdownToggle || aside.classList.contains('notion-toggle')) {
                 aside.setAttribute('data-is-toggle', 'true');
                 
                 // Set heading level explicitly for the converter
                 let level = null;
                 const match = textContent.match(/^(###|##|#)\s/);
                 if (match) {
                     if (match[1] === '###') level = '3';
                     else if (match[1] === '##') level = '2';
                     else if (match[1] === '#') level = '1';
                 }
                 if (level) aside.setAttribute('data-level', level);

                 // Restructure aside to <summary> and content <div class="content">
                 let htmlStr = aside.innerHTML.trim();
                 // Strip the prefix (###, ##, #, ▼, ►) keeping any HTML wrappers safe
                 htmlStr = htmlStr.replace(/^(\s*<[^>]+>)*\s*(#{1,3}\s+|[▼►]\s*)/i, '$1');

                 // We need to split the summary (first line/block) from the content (subsequent lines/blocks)
                 let summaryHtml = htmlStr;
                 let contentHtml = '';
                 
                 // We will temporarily wrap htmlStr in a div to query it safely
                 const tempDiv = document.createElement('div');
                 tempDiv.innerHTML = htmlStr;

                 // Basically the first child node that contains text is our summary.
                 // If it's pure text with BRs:
                 if (tempDiv.children.length === 0 || (tempDiv.children.length === 1 && tempDiv.firstChild.tagName === 'P')) {
                     const parts = htmlStr.split(/<br\s*\/?>|\n/i);
                     summaryHtml = parts[0];
                     contentHtml = parts.slice(1).join('<br>');
                 } else {
                     // Get the first child that isn't empty, make it the summary
                     const firstElem = tempDiv.firstElementChild;
                     if (firstElem) {
                         summaryHtml = firstElem.innerHTML || firstElem.textContent;
                         firstElem.remove();
                         contentHtml = tempDiv.innerHTML;
                     }
                 }

                 aside.innerHTML = `<summary>${summaryHtml}</summary><div class="toggle-content">${contentHtml}</div>`;
             } else {
                 aside.setAttribute('data-is-callout', 'true');
             }
          });

          // 1. Convert <details> or Notion toggles (or Asides shaped like toggles) to Raven Toggle
          const toggles = doc.querySelectorAll('details, ul.toggle, .notion-toggle, [data-block-type="toggle"], aside[data-is-toggle="true"]');
          toggles.forEach(toggle => {
            const div = doc.createElement('div');
            div.setAttribute('data-type', 'toggle-item');
            div.setAttribute('data-open', toggle.hasAttribute('open') || toggle.getAttribute('data-block-type') === 'toggle' ? 'true' : 'false');
            
            const bgColor = toggle.style.backgroundColor || toggle.style.background;
            if (bgColor) {
              div.style.backgroundColor = bgColor;
            }

            const summaryDiv = doc.createElement('div');
            summaryDiv.setAttribute('data-type', 'toggle-summary');

            let summaryContent = null;
            if (toggle.tagName === 'DETAILS' || toggle.getAttribute('data-is-toggle') === 'true') {
              summaryContent = toggle.querySelector('summary');
            } else {
              summaryContent = toggle.firstElementChild; 
            }
            
            if (summaryContent) {
              // Extract heading level if any
              let level = toggle.getAttribute('data-level'); // From our Markdown override
              
              const headingNode = summaryContent.querySelector('h1, h2, h3') || 
                                 (['H1', 'H2', 'H3'].includes(summaryContent.tagName) ? summaryContent : null);
              
              if (headingNode) {
                 level = headingNode.tagName.replace('H', '');
              }
              if (level) {
                 div.setAttribute('data-level', level);
              }

              // Extract inline colors from summary if any
              const summaryColor = summaryContent.style?.color || headingNode?.style?.color;
              const innerHtmlToUse = headingNode ? headingNode.innerHTML : summaryContent.innerHTML;

              if (summaryColor) {
                 summaryDiv.innerHTML = `<span style="color: ${summaryColor}">${innerHtmlToUse}</span>`;
              } else {
                 summaryDiv.innerHTML = innerHtmlToUse;
              }
              summaryContent.remove(); 
            } else {
              summaryDiv.textContent = 'Toggle';
            }
            div.appendChild(summaryDiv);

            const contentDiv = doc.createElement('div');
            contentDiv.setAttribute('data-type', 'toggle-content');
            // Move remaining children to contentDiv
            while (toggle.firstChild) {
              const child = toggle.firstChild;
              if (child.nodeType === 3 && child.textContent.trim() !== '') {
                const p = doc.createElement('p');
                p.textContent = child.textContent;
                contentDiv.appendChild(p);
                child.remove();
              } else {
                contentDiv.appendChild(child);
              }
            }
            if (contentDiv.childNodes.length === 0) {
              contentDiv.innerHTML = '<p></p>';
            }
            div.appendChild(contentDiv);

            toggle.parentNode.replaceChild(div, toggle);
          });

          // 2. Convert remaining asides OR .notion-callout to Raven Callout
          const asides = doc.querySelectorAll('aside:not([data-is-toggle="true"]), .notion-callout:not([data-is-toggle="true"])');
          asides.forEach(aside => {
            const div = doc.createElement('div');
            div.setAttribute('data-callout', '');
            
            // Extract colors from Notion styles
            const bgColor = aside.style.backgroundColor || aside.style.background;
            if (bgColor) {
              div.style.backgroundColor = bgColor;
            }
            
            // Tiptap Callout schema requires `block+`. 
            // If aside contains only text, we must wrap it in a <p>
            while (aside.firstChild) {
              const child = aside.firstChild;
              if (child.nodeType === 3 && child.textContent.trim() !== '') {
                // Text node
                const p = doc.createElement('p');
                p.textContent = child.textContent;
                div.appendChild(p);
                child.remove();
              } else if (child.nodeType === 1 && child.tagName === 'DIV' && child.childNodes.length === 1 && child.firstChild.nodeType === 3) {
                 // Single div with text
                 const p = doc.createElement('p');
                 p.innerHTML = child.innerHTML;
                 div.appendChild(p);
                 child.remove();
              } else {
                div.appendChild(child);
              }
            }
            if (div.childNodes.length === 0) {
              div.innerHTML = '<p></p>';
            }

            aside.parentNode.replaceChild(div, aside);
          });

          // Strip inline text colors inside table cells when pasting HTML to prevent dark-on-dark text
          const tableElements = doc.querySelectorAll('table td, table th');
          tableElements.forEach(el => {
            const childrenWithColor = el.querySelectorAll('[style*="color"]');
            childrenWithColor.forEach(child => {
              child.style.color = '';
              if (!child.getAttribute('style')) {
                child.removeAttribute('style');
              }
            });
          });

          const parserResult = doc.body.innerHTML;
          return parserResult;
        } catch (err) {
          console.error('Error transforming pasted HTML:', err);
          return html;
        }
      },
      // Handle paste (e.g. Snipping tool / clipboard images)
      handlePaste: (view, event) => {
        const imageFiles = extractImageFilesFromEvent(event);
        if (imageFiles.length > 0) {
          event.preventDefault();

          (async () => {
            const ipc = getIpcRenderer();
            if (!ipc) return;

            for (const file of imageFiles) {
              try {
                const res = await savePastedImageToVault(ipc, {
                  file,
                  targetFolder: 'assets',
                });
                if (res?.success && res.url) {
                  const { schema } = view.state;
                  const node =
                    schema.nodes.resizableImage?.create({ src: res.url }) ||
                    schema.nodes.image?.create({ src: res.url });
                  if (node) {
                    const transaction = view.state.tr.replaceSelectionWith(node);
                    view.dispatch(transaction);
                    debugLog('📸 Inserted pasted image:', res.url);
                  }
                }
              } catch (err) {
                console.error('Failed to insert pasted image in Tiptap:', err);
              }
            }
          })();

          return true;
        }

        return false;
      },
      // Handle drop from Research Page or external files
      handleDrop: (view, event, slice, moved) => {
        const imageUrl = event.dataTransfer?.getData('application/raven-image-url');
        
        if (imageUrl) {
          const coordinates = view.posAtCoords({ left: event.clientX, top: event.clientY });
          if (coordinates) {
            const { schema } = view.state;
            const node =
              schema.nodes.resizableImage?.create({ src: imageUrl }) ||
              schema.nodes.image?.create({ src: imageUrl });
            if (node) {
              const transaction = view.state.tr.insert(coordinates.pos, node);
              view.dispatch(transaction);
              debugLog('📸 Inserted image from Research:', imageUrl);
              return true;
            }
          }
        }

        // Handle external dropped image files (e.g. from desktop or Snipping Tool)
        const imageFiles = extractImageFilesFromEvent(event);
        if (imageFiles.length > 0) {
          event.preventDefault();
          const coordinates = view.posAtCoords({ left: event.clientX, top: event.clientY });
          const insertPos = coordinates ? coordinates.pos : view.state.selection.from;

          (async () => {
            const ipc = getIpcRenderer();
            if (!ipc) return;

            for (const file of imageFiles) {
              try {
                const res = await savePastedImageToVault(ipc, {
                  file,
                  targetFolder: 'assets',
                });
                if (res?.success && res.url) {
                  const { schema } = view.state;
                  const node =
                    schema.nodes.resizableImage?.create({ src: res.url }) ||
                    schema.nodes.image?.create({ src: res.url });
                  if (node) {
                    const transaction = view.state.tr.insert(insertPos, node);
                    view.dispatch(transaction);
                    debugLog('📸 Inserted dropped image:', res.url);
                  }
                }
              } catch (err) {
                console.error('Failed to insert dropped image in Tiptap:', err);
              }
            }
          })();

          return true;
        }
        
        return false;
      },
    },
    onUpdate: ({ editor }) => {
      isUpdatingRef.current = true;
      const newHtml = editor.getHTML();
      lastSyncedContentRef.current = newHtml;
      onChange(newHtml);
    },
  });

  // Expose editor instance to parent
  useEffect(() => {
    if (editor && setEditorRef) {
      setEditorRef(editor);
    }
  }, [editor, setEditorRef]);

  useEffect(() => {
    // หลีกเลี่ยงการรันเอฟเฟกต์หาก editor ถูกทำลายแล้วในระหว่าง cleanup/re-mount ของ React DEV mode
    if (!editor || editor.isDestroyed) return;

    let active = true;
    let debounceTimer = null;

    const syncSomaticPrompt = async () => {
      const context = getActiveParagraphContext(editor);
      const text = String(context?.text || '').trim();

      if (!text) {
        if (active) {
          setSomaticPrompt({ key: null, analysis: null, suggestions: [], loading: false });
        }
        return;
      }

      const analysis = analyzeSomaticCueText(text);
      const promptKey = `${context?.start || 0}:${text}`;

      if (!analysis.hasPrompt || dismissedPromptKey === promptKey) {
        if (active) {
          setSomaticPrompt({ key: promptKey, analysis: null, suggestions: [], loading: false });
        }
        return;
      }

      const requestId = somaticRequestIdRef.current + 1;
      somaticRequestIdRef.current = requestId;

      setSomaticPrompt({
        key: promptKey,
        analysis,
        suggestions: [],
        loading: true,
      });

      const suggestions = await loadSomaticCueSuggestions(analysis.primaryIntentKey, {
        limit: 6,
        customSuggestions: somaticCueCustomSuggestions,
      });

      if (!active || somaticRequestIdRef.current !== requestId) return;

      setSomaticPrompt({
        key: promptKey,
        analysis,
        suggestions,
        loading: false,
      });
    };

    const debouncedSyncSomaticPrompt = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        if (active) syncSomaticPrompt();
      }, 250);
    };

    syncSomaticPrompt();
    editor.on('selectionUpdate', debouncedSyncSomaticPrompt);
    editor.on('update', debouncedSyncSomaticPrompt);

    return () => {
      active = false;
      if (debounceTimer) clearTimeout(debounceTimer);
      editor.off('selectionUpdate', debouncedSyncSomaticPrompt);
      editor.off('update', debouncedSyncSomaticPrompt);
    };
  }, [
    dismissedPromptKey,
    editor,
    getActiveParagraphContext,
    somaticCueCustomSuggestions,
  ]);

  // Handle external content updates (e.g. loading from DB, switching scenes)
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;

    if (content !== lastSyncedContentRef.current) {
      lastSyncedContentRef.current = content;
      if (!isUpdatingRef.current) {
        editor.commands.setContent(content || "", false);
      }
    }
    isUpdatingRef.current = false;
  }, [content, editor]);

  // Update editor classes when modes change (Incognito / Raw Mode)
  useEffect(() => {
    // ป้องกันการเรียกใช้ setOptions บนอินสแตนซ์ที่หมดอายุการใช้งานแล้ว
    if (!editor || editor.isDestroyed) return;
    
    editor.setOptions({
      editorProps: {
        attributes: {
          class: getEditorProseClass(isIncognito, isRawMode),
        },
      },
    });
  }, [editor, isIncognito, isRawMode]);

  // Handle right-click and left-click on drag handle
  useEffect(() => {
    const handleDragHandleContext = (e) => {
      // The drag-handle check OR right-click on toggle arrow
      const isDragHandle = e.target.classList.contains('drag-handle') || e.target.closest('.drag-handle');
      const isToggleArrowContextMenu = e.type === 'contextmenu' && e.target.closest('.toggle-arrow');
      
      // ป้องกันการคำนวณตำแหน่งพิกัดของ เมาส์ บน editor ที่ถูกทำลายไปแล้ว
      if ((isDragHandle || isToggleArrowContextMenu) && editor && !editor.isDestroyed) {
        e.preventDefault();
        
        const pos = editor.view?.posAtCoords({ left: e.clientX + 30, top: e.clientY });
        if (pos) {
          editor.chain().focus().setTextSelection(pos.pos).run();
        }
        
        setTimeout(() => {
          setContextMenu({ show: true, x: e.clientX, y: e.clientY });
        }, 50);
      }
    };
    document.addEventListener('contextmenu', handleDragHandleContext);
    document.addEventListener('click', handleDragHandleContext);
    return () => {
      document.removeEventListener('contextmenu', handleDragHandleContext);
      document.removeEventListener('click', handleDragHandleContext);
    };
  }, [editor]);

  const handleInsertSomaticSuggestion = useCallback(
    (value) => {
      if (!editor || !value) return;
      editor.chain().focus().insertContent(`${value} `).run();
      setDismissedPromptKey(somaticPrompt?.key || null);
    },
    [editor, somaticPrompt?.key],
  );

  const visibleSomaticPrompt = useMemo(
    () =>
      somaticPrompt?.analysis?.hasPrompt
        ? somaticPrompt
        : null,
    [somaticPrompt],
  );

  return (
    <div className="tiptap-container h-full flex flex-col relative bg-[#1e1e1e]">
      <EditorSearchWidget editor={editor} />
      {/* Fixed Header Toolbar - Google Docs Style */}
      <EditorToolbar editor={editor} fontSize={fontSize} setFontSize={setFontSize} />
      
      {/* Editor Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar bg-[#1e1e1e]">
        <div className="max-w-4xl mx-auto px-8 py-6" style={{ fontSize: `${fontSize}px` }}>
          {visibleSomaticPrompt && (
            <SomaticCuePromptPanel
              analysis={visibleSomaticPrompt.analysis}
              suggestions={visibleSomaticPrompt.suggestions}
              loading={visibleSomaticPrompt.loading}
              onInsertSuggestion={handleInsertSomaticSuggestion}
              onDismiss={() => setDismissedPromptKey(visibleSomaticPrompt.key)}
            />
          )}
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
