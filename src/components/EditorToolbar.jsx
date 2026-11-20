import React, { useState } from 'react';
import { 
  Bold, Italic, Underline as UnderlineIcon, Strikethrough, 
  Highlighter, AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, Quote, Minus, Code, Undo2, Redo2,
  ChevronDown, Type, Plus
} from 'lucide-react';

const EditorToolbar = ({ editor, fontSize, setFontSize }) => {
  const [showHeadingDropdown, setShowHeadingDropdown] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showHighlightPicker, setShowHighlightPicker] = useState(false);
  const [showFontDropdown, setShowFontDropdown] = useState(false);

  // ป้องกันการแครชหาก Editor ถูกทำลายแล้ว (เช่น ตอนสลับฉากใน React StrictMode)
  if (!editor || editor.isDestroyed) return null;

  const currentInlineSize = editor.getAttributes('textStyle').fontSize;
  const parsedSize = currentInlineSize ? parseInt(currentInlineSize, 10) : (fontSize || 18);
  const displaySize = isNaN(parsedSize) ? (fontSize || 18) : parsedSize;

  const handleDecreaseSize = () => {
    const newSize = Math.max(8, displaySize - 2);
    editor.chain().focus().setFontSize(`${newSize}px`).run();
  };

  const handleIncreaseSize = () => {
    const newSize = Math.min(96, displaySize + 2);
    editor.chain().focus().setFontSize(`${newSize}px`).run();
  };

  const colors = [
    '#c08457', '#ff7369', '#ff9b57', '#ffd043',
    '#52c48e', '#38d9a9', '#63b3ed', '#4299e1',
    '#b794f4', '#f687b3', '#94a3b8', '#f8fafc'
  ];

  const fonts = [
    { name: 'Default', value: '' },
    { name: 'Sarabun', value: 'Sarabun' },
    { name: 'Kanit', value: 'Kanit' },
    { name: 'Mitr', value: 'Mitr' },
    { name: 'Supermarket', value: 'RavenSupermarket' },
    { name: 'Mahaniyom', value: 'RavenMahaniyom' },
  ];

  const highlightColors = [
    '#d9c3b0', // น้ำตาล (Brown light)
    '#fca5a5', // แดง (Red light)
    '#fdba74', // ส้ม (Orange light)
    '#fde68a', // เหลือง (Yellow light)
    '#bbf7d0', // เขียว (Green light)
    '#99f6e4', // เขียวออกฟ้า (Teal light)
    '#bae6fd', // ฟ้า (Sky light)
    '#bfdbfe', // น้ำเงิน (Blue light)
    '#ddd6fe', // ม่วง (Purple light)
    '#f5d0fe', // ชมพู (Pink light)
    '#3c3c3c', // เทา Antigravity
    '#f8fafc', // ขาว (White light)
  ];

  const ToolButton = ({ onClick, isActive, children, title, disabled }) => (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`p-1.5 rounded transition-all ${
        isActive 
          ? 'bg-indigo-600 text-white' 
          : 'text-gray-400 hover:bg-white/10 hover:text-white'
      } ${disabled ? 'opacity-30 cursor-not-allowed' : ''}`}
    >
      {children}
    </button>
  );

  const Divider = () => (
    <div className="w-px h-6 bg-white/10 mx-1" />
  );

  const getCurrentFont = () => {
    const font = editor.getAttributes('textStyle').fontFamily;
    if (!font) return 'Font';
    const found = fonts.find(f => f.value === font);
    return found ? found.name : font;
  };


  const getCurrentHeading = () => {
    if (editor.isActive('heading', { level: 1 })) return 'Heading 1';
    if (editor.isActive('heading', { level: 2 })) return 'Heading 2';
    if (editor.isActive('heading', { level: 3 })) return 'Heading 3';
    return 'Normal';
  };

  return (
    <div className="bg-[#151515] border-b border-white/10 px-4 py-1.5 flex items-center gap-1 flex-wrap z-50">
      {/* Undo / Redo */}
      <ToolButton 
        onClick={() => editor.chain().focus().undo().run()}
        disabled={!editor.can().undo()}
        title="Undo (Ctrl+Z)"
      >
        <Undo2 size={16} />
      </ToolButton>
      <ToolButton 
        onClick={() => editor.chain().focus().redo().run()}
        disabled={!editor.can().redo()}
        title="Redo (Ctrl+Y)"
      >
        <Redo2 size={16} />
      </ToolButton>

      <Divider />

      {/* Heading Dropdown */}
      <div className="relative">
        <button
          onClick={() => setShowHeadingDropdown(!showHeadingDropdown)}
          className="flex items-center gap-1 px-2 py-1 rounded text-sm text-gray-300 hover:bg-white/10 hover:text-white transition-all min-w-[100px] justify-between"
        >
          <span className="font-medium">{getCurrentHeading()}</span>
          <ChevronDown size={14} />
        </button>
        
        {showHeadingDropdown && (
          <div className="absolute top-full left-0 mt-1 bg-[#1a1a1a] border border-white/10 rounded-lg shadow-xl py-1 min-w-[140px] z-50">
            <button 
              onClick={() => { editor.chain().focus().setParagraph().run(); setShowHeadingDropdown(false); }}
              className="w-full px-3 py-1.5 text-left text-sm text-gray-300 hover:bg-white/10 flex items-center gap-2"
            >
              <Type size={14} /> Normal
            </button>
            <button 
              onClick={() => { editor.chain().focus().toggleHeading({ level: 1 }).run(); setShowHeadingDropdown(false); }}
              className="w-full px-3 py-1.5 text-left text-xl font-bold text-gray-300 hover:bg-white/10"
            >
              Heading 1
            </button>
            <button 
              onClick={() => { editor.chain().focus().toggleHeading({ level: 2 }).run(); setShowHeadingDropdown(false); }}
              className="w-full px-3 py-1.5 text-left text-lg font-bold text-gray-300 hover:bg-white/10"
            >
              Heading 2
            </button>
            <button 
              onClick={() => { editor.chain().focus().toggleHeading({ level: 3 }).run(); setShowHeadingDropdown(false); }}
              className="w-full px-3 py-1.5 text-left text-base font-bold text-gray-300 hover:bg-white/10"
            >
              Heading 3
            </button>
          </div>
        )}
      </div>

      <Divider />

      {/* Font Family Dropdown */}
      <div className="relative">
        <button
          onClick={() => setShowFontDropdown(!showFontDropdown)}
          className="flex items-center gap-1 px-2 py-1 rounded text-sm text-gray-300 hover:bg-white/10 hover:text-white transition-all min-w-[110px] justify-between"
        >
          <span className="font-medium truncate max-w-[80px]">{getCurrentFont()}</span>
          <ChevronDown size={14} />
        </button>
        
        {showFontDropdown && (
          <div className="absolute top-full left-0 mt-1 bg-[#1a1a1a] border border-white/10 rounded-lg shadow-xl py-1 min-w-[160px] z-50">
            {fonts.map(font => (
              <button 
                key={font.name}
                onClick={() => { 
                  if (font.value) {
                    editor.chain().focus().setFontFamily(font.value).run();
                  } else {
                    editor.chain().focus().unsetFontFamily().run();
                  }
                  setShowFontDropdown(false); 
                }}
                className="w-full px-3 py-1.5 text-left text-sm text-gray-300 hover:bg-white/10 flex items-center justify-between"
                style={{ fontFamily: font.value || 'inherit' }}
              >
                {font.name}
                {editor.isActive('textStyle', { fontFamily: font.value }) && (
                  <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      <Divider />

      {/* Font Size Controls */}
      <div className="flex items-center gap-1">
        <button
          onClick={handleDecreaseSize}
          className="p-1 rounded text-gray-400 hover:bg-white/10 hover:text-white transition-all"
          title="Decrease Font Size"
        >
          <Minus size={14} />
        </button>
        <span className="text-xs text-gray-400 min-w-[28px] text-center font-mono" title="Current Font Size">
          {displaySize}
        </span>
        <button
          onClick={handleIncreaseSize}
          className="p-1 rounded text-gray-400 hover:bg-white/10 hover:text-white transition-all"
          title="Increase Font Size"
        >
          <Plus size={14} />
        </button>
      </div>

      <Divider />

      {/* Text Formatting */}
      <ToolButton 
        onClick={() => editor.chain().focus().toggleBold().run()}
        isActive={editor.isActive('bold')}
        title="Bold (Ctrl+B)"
      >
        <Bold size={16} />
      </ToolButton>
      <ToolButton 
        onClick={() => editor.chain().focus().toggleItalic().run()}
        isActive={editor.isActive('italic')}
        title="Italic (Ctrl+I)"
      >
        <Italic size={16} />
      </ToolButton>
      <ToolButton 
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        isActive={editor.isActive('underline')}
        title="Underline (Ctrl+U)"
      >
        <UnderlineIcon size={16} />
      </ToolButton>
      <ToolButton 
        onClick={() => editor.chain().focus().toggleStrike().run()}
        isActive={editor.isActive('strike')}
        title="Strikethrough"
      >
        <Strikethrough size={16} />
      </ToolButton>
      <ToolButton 
        onClick={() => editor.chain().focus().toggleCode().run()}
        isActive={editor.isActive('code')}
        title="Inline Code"
      >
        <Code size={16} />
      </ToolButton>

      <Divider />

      {/* Colors (Text & Highlight) */}
      <div className="relative">
        <button
          onClick={() => { setShowColorPicker(!showColorPicker); setShowHighlightPicker(false); }}
          className="p-1 px-2 rounded hover:bg-white/10 transition-all flex items-center gap-1 group"
          title="Text & Formatting Colors"
        >
          <div className="flex flex-col items-center">
            <span className="font-serif font-black text-sm leading-none text-gray-300 group-hover:text-white">A</span>
            <div className="w-5 h-1 rounded-full mt-0.5 transition-colors" style={{ 
               backgroundColor: editor.getAttributes('textStyle').color || '#ffffff',
               boxShadow: editor.isActive('highlight') ? `0 0 5px ${editor.getAttributes('highlight').color}` : 'none'
            }} />
          </div>
          <ChevronDown size={10} className="text-gray-500 group-hover:text-white" />
        </button>
        
        {showColorPicker && (
          <div className="absolute top-full left-0 mt-2 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl p-3 z-50 min-w-[220px] animate-in zoom-in-95">
            <div className="mb-3">
               <div className="text-[10px] font-black uppercase text-gray-500 mb-2 px-1 tracking-widest">Text Color</div>
               <div className="grid grid-cols-6 gap-1.5">
                  <button 
                     onClick={() => editor.chain().focus().unsetColor().run()} 
                     className="w-full aspect-square rounded-md border border-white/10 flex items-center justify-center hover:bg-white/10 transition-all group" title="Default"
                  >
                     <Type size={12} className="text-gray-500 group-hover:text-white"/>
                  </button>
                  {colors.map(color => (
                    <button
                      key={color}
                      onClick={() => { editor.chain().focus().setColor(color).run(); setShowColorPicker(false); }}
                      className="w-full aspect-square rounded-md border border-white/10 hover:border-white hover:scale-110 transition-all"
                      style={{ backgroundColor: color }}
                    />
                  ))}
               </div>
            </div>
            
            <div className="h-px bg-white/5 my-3" />
            
            <div>
               <div className="text-[10px] font-black uppercase text-gray-500 mb-2 px-1 tracking-widest">Highlight</div>
               <div className="grid grid-cols-6 gap-1.5">
                  <button 
                     onClick={() => editor.chain().focus().unsetHighlight().run()} 
                     className="w-full aspect-square rounded-md border border-white/10 flex items-center justify-center hover:bg-white/10 transition-all group" title="None"
                  >
                     <Minus size={12} className="text-gray-500 group-hover:text-white"/>
                  </button>
                  {highlightColors.map(color => (
                    <button
                      key={color}
                      onClick={() => { editor.chain().focus().toggleHighlight({ color }).run(); setShowColorPicker(false); }}
                      className="w-full aspect-square rounded-md border border-white/10 hover:border-white hover:scale-110 transition-all"
                      style={{ backgroundColor: color }}
                    />
                  ))}
               </div>
            </div>
          </div>
        )}
      </div>

      <Divider />

      {/* Alignment */}
      <ToolButton 
        onClick={() => editor.chain().focus().setTextAlign('left').run()}
        isActive={editor.isActive({ textAlign: 'left' })}
        title="Align Left"
      >
        <AlignLeft size={16} />
      </ToolButton>
      <ToolButton 
        onClick={() => editor.chain().focus().setTextAlign('center').run()}
        isActive={editor.isActive({ textAlign: 'center' })}
        title="Align Center"
      >
        <AlignCenter size={16} />
      </ToolButton>
      <ToolButton 
        onClick={() => editor.chain().focus().setTextAlign('right').run()}
        isActive={editor.isActive({ textAlign: 'right' })}
        title="Align Right"
      >
        <AlignRight size={16} />
      </ToolButton>
      <ToolButton 
        onClick={() => editor.chain().focus().setTextAlign('justify').run()}
        isActive={editor.isActive({ textAlign: 'justify' })}
        title="Justify"
      >
        <AlignJustify size={16} />
      </ToolButton>

      <Divider />

      {/* Lists */}
      <ToolButton 
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        isActive={editor.isActive('bulletList')}
        title="Bullet List"
      >
        <List size={16} />
      </ToolButton>
      <ToolButton 
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        isActive={editor.isActive('orderedList')}
        title="Numbered List"
      >
        <ListOrdered size={16} />
      </ToolButton>

      <Divider />

      {/* Block Elements */}
      <ToolButton 
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        isActive={editor.isActive('blockquote')}
        title="Quote Block"
      >
        <Quote size={16} />
      </ToolButton>
      <ToolButton 
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
        title="Horizontal Line"
      >
        <Minus size={16} />
      </ToolButton>

      {/* Close dropdowns on outside click */}
      {(showHeadingDropdown || showColorPicker || showHighlightPicker || showFontDropdown) && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => { 
            setShowHeadingDropdown(false); 
            setShowColorPicker(false); 
            setShowHighlightPicker(false);
            setShowFontDropdown(false);
          }}
        />
      )}
    </div>
  );
};

export default EditorToolbar;
