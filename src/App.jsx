import React, { useState, useEffect, useRef } from 'react';
import TiptapEditor from './components/TiptapEditor';
import { 
  Home, Book, Flame, Shield, Settings, Trash2, Plus, Save, Zap, Layers, Wind, 
  Volume2, Maximize2, Eye, EyeOff, ChevronRight, ChevronLeft, Lock, 
  Unlock, Move, Users, Calendar, GitGraph, Activity, Droplets, Heart,
  Clipboard, CheckCircle2, AlertCircle, Info, ChevronDown, ShieldCheck, Map,
  Bold, Italic, Underline, Type, Palette, AlignLeft, Quote, Minus, Edit3, UserPlus,
  Code, List, Type as TypeIcon, Strikethrough, Highlighter, Hash, GripVertical, 
  MoreHorizontal, MousePointer2, ListOrdered, AlignCenter, AlignRight,
  Search, ExternalLink, RefreshCw, Download, FileText, Share2, LayoutGrid, LayoutList,
  Target
} from 'lucide-react';

// --- DATA ARCHITECTURE (Global Mockup Data) ---
const { ipcRenderer } = window.require('electron');

// --- DATA ARCHITECTURE (Global Mockup Data) ---
const WORD_CATEGORIES = {
  iron: {
    Actions: ["ตอกอัด", "กระทุ้ง", "บดขยี้", "จิกเกร็ง", "รัดคอ", "กระแทกสวน", "ขยี้เม็ดเสียว", "กระชากผม", "ฝังเขี้ยว", "บี้ติ่งเสียว"],
    Anatomy: ["รูร่าน", "หี", "ควย", "หัวเห็ด", "ร่องแฉะ", "ปากมดลูก", "กลีบเนื้อบวมเป่ง", "น้ำเงี่ยน", "หลืบเสียว", "ผนังมดลูก"],
    Dialogue: ["อีร่าน", "อมซะ", "ชอบไหม", "แตกใส่หน้า", "เป็นหมาของกู", "เลียให้สะอาด", "อยากโดนอีกเหรอ", "ร้องออกมาดังๆ"]
  },
  gold: {
    Actions: ["สอดใส่", "รุกราน", "โอบกอด", "จุมพิต", "คลอเคลีย", "แทรกซึม", "ร่ายมนตร์", "ประทับจูบ", "สัมผัสแผ่ว", "กระซิบแผ่ว"],
    Anatomy: ["กลีบเนื้อ", "ลำรัก", "ช่องทางนุ่ม", "ยอดอก", "ความเป็นสาว", "ถ้ำลึกลับ", "น้ำหวาน", "เกสร", "กายสาว", "บัวงาม"],
    Dialogue: ["รักคุณ", "เป็นของฉัน", "งดงาม", "ปรารถนา", "ยอดรัก", "ร่วมเป็นหนึ่งเดียว", "คนดีของผม", "ขอบคุณนะ"]
  }
};

const AFTERMATH_TAGS = [
  { label: "Sore", value: "ร่างกายระบมจากการถูกกระแทกซ้ำๆ" },
  { label: "Marks", value: "รอยนิ้วมือสีแดงเข้มและรอยฟันยังคงประทับเด่นชัด" },
  { label: "Messy", value: "คราบน้ำรักขาวขุ่นเปรอะเปื้อนตามหน้าขา" },
  { label: "The Drop", value: "ภาวะความดิ่งลึกเข้าจู่โจมหลังพายุสงบ" }
];

const App = () => {
  const [content, setContent] = useState("");
  const [activeTab, setActiveTab] = useState("home");
  const [isRawMode, setIsRawMode] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isIncognito, setIsIncognito] = useState(false);
  const [viewMode, setViewMode] = useState("list");
  const [wordCat, setWordCat] = useState("Actions");
  const [atlasCat, setAtlasCat] = useState("standing");
  const [selectedAftermath, setSelectedAftermath] = useState([]);
  
  // Real Database State
  const [dbCharacters, setDbCharacters] = useState([]);
  const [dbLibrary, setDbLibrary] = useState([]);
  const [dbAtlas, setDbAtlas] = useState({ standing: [], sitting: [], laying_down: [] });
  const [dbDocuments, setDbDocuments] = useState([]);
  const [currentDoc, setCurrentDoc] = useState(null);

  // Advanced Modal State
  const [modals, setModals] = useState({ active: null, data: null });

  // --- VAULT LINK ---
  const loadVault = async () => {
    const chars = await ipcRenderer.invoke('vault:list', { category: 'characters' });
    const library = await ipcRenderer.invoke('vault:list', { category: 'archive' });
    const atlasItems = await ipcRenderer.invoke('vault:list', { category: 'atlas' });
    const docs = await ipcRenderer.invoke('vault:list', { category: 'documents' });
    
    // Process Atlas into categories
    const processedAtlas = { standing: [], sitting: [], laying_down: [] };
    atlasItems.forEach(item => {
        if(processedAtlas[item.category]) processedAtlas[item.category].push(item);
    });

    setDbCharacters(chars);
    setDbLibrary(library);
    setDbAtlas(processedAtlas);
    setDbDocuments(docs);
  };

  useEffect(() => {
    loadVault();
  }, []);

  const saveToVault = async (category, data) => {
    // Generate ID if new
    const id = data.id || `raven_${Date.now()}`;
    await ipcRenderer.invoke('vault:save', { category, id, data: { ...data, id } });
    await loadVault(); // Refresh
    closeModals();
  };

  // Export System (Phase 4)
  const handleExport = async () => {
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `Context_Bundle_${timestamp}.md`;
    
    let bundle = `# RAVENSTUDIO CONTEXT BUNDLE [${timestamp}]\n\n`;
    
    bundle += `## 1. CURRENT MANUSCRIPT\n\n${content}\n\n---\n\n`;
    
    bundle += `## 2. CHARACTER DATABASE (${dbCharacters.length})\n\n`;
    dbCharacters.forEach(c => {
        bundle += `### ${c.name} [${c.role}]\n`;
        bundle += `> ${c.desc}\n`;
        bundle += `- **Stamina**: ${c.stamina}%\n`;
        bundle += `- **Kinks**: ${c.kinks.join(', ')}\n`;
        bundle += `- **Dynamic**: ${c.relationship}\n\n`;
    });
    
    bundle += `## 3. ATLAS DATABASE (${Object.keys(dbAtlas).join(', ')})\n\n`;
    Object.values(dbAtlas).flat().forEach(a => {
        bundle += `- **${a.name}** (${a.category}): ${a.desc} [Target: ${a.target}]\n`;
    });
    
    bundle += `\n## 4. KNOWLEDGE ARCHIVE\n\n`;
    dbLibrary.forEach(l => {
        bundle += `- **${l.title}**: ${l.desc}\n`;
    });
    
    await ipcRenderer.invoke('vault:export', { filename, content: bundle });
    alert(`Export Complete: Documents/RavenVault/exports/${filename}`);
    closeModals();
  };

  const insertText = (text) => {
    if (editorRef) {
        editorRef.chain().focus().insertContent(" " + text).run();
    }
  };
  const closeModals = () => setModals({ active: null, data: null });

  // Save current document
  const saveCurrentDoc = async () => {
    if (!currentDoc) return;
    const updatedDoc = {
      ...currentDoc,
      content: content,
      updatedAt: new Date().toISOString()
    };
    await saveToVault('documents', updatedDoc);
    setCurrentDoc(updatedDoc);
  };

  // --- EDITOR TOOLBAR LOGIC (TIPTAP) ---
  const [editorRef, setEditorRef] = useState(null);

  const applyFormat = (type, val) => {
    if (!editorRef) return;

    switch (type) {
      case 'color': editorRef.chain().focus().setColor(val).run(); break;
      case 'bold': editorRef.chain().focus().toggleBold().run(); break;
      case 'italic': editorRef.chain().focus().toggleItalic().run(); break;
      case 'underline': editorRef.chain().focus().toggleUnderline().run(); break;
      case 'strike': editorRef.chain().focus().toggleStrike().run(); break;
      case 'h1': editorRef.chain().focus().toggleHeading({ level: 1 }).run(); break;
      case 'h2': editorRef.chain().focus().toggleHeading({ level: 2 }).run(); break;
      case 'quote': editorRef.chain().focus().toggleBlockquote().run(); break;
      case 'callout': editorRef.chain().focus().setParagraph().setMark('textStyle', { color: '#fb923c' }).insertContent("> [!CALLOUT] ").run(); break; // Simplified for now
      case 'center': editorRef.chain().focus().setTextAlign('center').run(); break;
      case 'right': editorRef.chain().focus().setTextAlign('right').run(); break;
      case 'justify': editorRef.chain().focus().setTextAlign('justify').run(); break;
      case 'left': editorRef.chain().focus().setTextAlign('left').run(); break;
      default: return;
    }
  };

  // Logic: Context Detective (Triggered by Text Content)
  // Improved: Find all characters mentioned
  const detectedChars = dbCharacters.filter(c => content.includes(c.name));
  const detectedChar = detectedChars[0]; // Primary focus

  const css = `
    .custom-scrollbar::-webkit-scrollbar { width: 3px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #1a1a1a; border-radius: 10px; }
    textarea { caret-color: ${isRawMode ? '#ef4444' : '#8b5cf6'}; line-height: 1.8; }
    .alchemist-section { border-bottom: 1px solid rgba(255,255,255,0.03); padding-bottom: 1.25rem; }
    .alchemist-label { font-size: 8px; font-weight: 900; letter-spacing: 0.15em; color: #444; text-transform: uppercase; margin-bottom: 0.75rem; display: block; }
    .pulse-glow { animation: pulse-glow 2s infinite; }
    @keyframes pulse-glow { 0%, 100% { opacity: 0.3; } 50% { opacity: 0.7; } }
  `;

  return (
    <div className={`flex h-screen w-full bg-[#050505] text-gray-300 font-sans overflow-hidden transition-all duration-700 ${isRawMode ? 'border-t-2 border-red-700' : 'border-t-2 border-purple-700'}`}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      
      {/* --- SIDEBAR LEFT (NAVIGATION) --- */}
      <nav className={`${isSidebarOpen ? 'w-64' : 'w-16'} bg-[#0a0a0a] border-r border-[#1a1a1a] flex flex-col transition-all duration-300 z-30 shadow-2xl`}>
        <div className={`p-5 border-b border-[#1a1a1a] flex items-center ${isSidebarOpen ? 'justify-between' : 'justify-center'} transition-all`}>
          {isSidebarOpen ? (
            <>
              <div className="flex items-center gap-3">
                 <div className={`p-1.5 rounded bg-gradient-to-br ${isRawMode ? 'from-red-600 to-black' : 'from-purple-600 to-black'}`}>
                    <Zap size={20} className="text-white" />
                 </div>
                 <span className="font-black tracking-widest text-sm text-white italic uppercase">RAVENSTUDIO</span>
              </div>
              <button onClick={() => setIsSidebarOpen(false)} className="bg-indigo-600 text-white p-1.5 rounded-lg hover:bg-indigo-500 shadow-[0_0_15px_rgba(79,70,229,0.5)] transition-all transform hover:scale-105">
                <ChevronLeft size={14} />
              </button>
            </>
          ) : (
             <button onClick={() => setIsSidebarOpen(true)} className="bg-[#111] text-indigo-500 border border-indigo-900/30 p-2 rounded-lg hover:bg-indigo-600 hover:text-white hover:border-indigo-500 shadow-lg transition-all transform hover:scale-110">
                <ChevronRight size={18} />
             </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
           <div className="py-2">
              <NavItem icon={<Home size={18}/>} label="Home" active={activeTab === 'home'} onClick={() => { setActiveTab('home'); setCurrentDoc(null); }} isOpen={isSidebarOpen} />
              <NavItem icon={<Layers size={18}/>} label="Writer" active={activeTab === 'writing'} onClick={() => setActiveTab('writing')} isOpen={isSidebarOpen} />
              <NavItem icon={<Book size={18}/>} label="Archive" active={activeTab === 'library'} onClick={() => setActiveTab('library')} isOpen={isSidebarOpen} />
              <NavItem icon={<Users size={18}/>} label="Database" active={activeTab === 'characters'} onClick={() => setActiveTab('characters')} isOpen={isSidebarOpen} />
              <NavItem icon={<Map size={18}/>} label="Roadmap" active={activeTab === 'roadmap'} onClick={() => setActiveTab('roadmap')} isOpen={isSidebarOpen} />
              <NavItem icon={<Wind size={18}/>} label="Atlas" active={activeTab === 'atlas_page'} onClick={() => setActiveTab('atlas_page')} isOpen={isSidebarOpen} />
           </div>

           {/* --- BINDER / FILE EXPLORER (Scrivener Style) --- */}
           {isSidebarOpen && (activeTab === 'home' || currentDoc) && (
             <div className="px-3 py-4 border-t border-[#1a1a1a]">
               <div className="text-[8px] font-black text-gray-600 uppercase tracking-[0.25em] mb-3 px-2">Binder</div>
               <BinderSection icon="💡" label="Ideas" count={0} isOpen={isSidebarOpen} />
               <BinderSection icon="👤" label="Characters" count={dbCharacters.length} isOpen={isSidebarOpen}>
                 {dbCharacters.slice(0, 5).map(c => (
                   <button key={c.id} onClick={() => setModals({active: 'editChar', data: c})} className="w-full text-left px-6 py-1.5 text-[10px] text-gray-500 hover:text-white hover:bg-white/5 transition-colors truncate">{c.name}</button>
                 ))}
               </BinderSection>
               <BinderSection icon="📍" label="Places" count={0} isOpen={isSidebarOpen} />
               <BinderSection icon="📝" label="Notes" count={dbLibrary.length} isOpen={isSidebarOpen}>
                 {dbLibrary.slice(0, 5).map(n => (
                   <button key={n.id} className="w-full text-left px-6 py-1.5 text-[10px] text-gray-500 hover:text-white hover:bg-white/5 transition-colors truncate">{n.title}</button>
                 ))}
               </BinderSection>
               <BinderSection icon="🔬" label="Research" count={0} isOpen={isSidebarOpen} />
               <BinderSection icon="🗑️" label="Trash" count={0} isOpen={isSidebarOpen} />
             </div>
           )}
        </div>

        <div className="p-4 border-t border-[#1a1a1a] bg-[#080808]">
           <div className="flex items-center gap-2 opacity-50 justify-center">
              <ShieldCheck size={14} className="text-green-600" />
              {isSidebarOpen && <span className="text-[8px] font-mono uppercase text-green-700">AES-256 SECURED</span>}
           </div>
        </div>
      </nav>

      {/* --- MAIN AREA --- */}
      <main className="flex-1 flex flex-col bg-[#050505] relative overflow-hidden">
        <header className="h-14 border-b border-[#1a1a1a] bg-[#080808] flex items-center justify-between px-8 z-20 shadow-lg">
          <div className="flex items-center gap-6">
            <div className={`w-2 h-2 rounded-full ${isRawMode ? 'bg-red-500 shadow-[0_0_10px_red] animate-pulse' : 'bg-purple-500 shadow-[0_0_10px_purple]'}`}></div>
            <div className="flex flex-col">
               <span className="text-[10px] font-black text-white italic tracking-tighter uppercase">{currentDoc?.title || 'RavenVault v.9.0'}</span>
               <span className="text-[8px] text-gray-700 uppercase font-bold tracking-widest">Sovereign Studio Active</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
             <div className="flex bg-black border border-[#1a1a1a] rounded-lg p-0.5 mr-2">
                <button onClick={() => setViewMode('list')} className={`p-1.5 rounded ${viewMode === 'list' ? 'bg-[#1a1a1a] text-white shadow-inner' : 'text-gray-600'}`}><LayoutList size={14}/></button>
                <button onClick={() => setViewMode('corkboard')} className={`p-1.5 rounded ${viewMode === 'corkboard' ? 'bg-[#1a1a1a] text-white shadow-inner' : 'text-gray-600'}`}><LayoutGrid size={14}/></button>
             </div>
             <button onClick={() => setIsIncognito(!isIncognito)} className={`p-2 rounded-lg transition-all ${isIncognito ? 'bg-blue-600 text-white' : 'text-gray-600 hover:text-white'}`}><EyeOff size={16}/></button>
             <button onClick={() => setModals({active: 'export', data: null})} className="p-2 text-gray-600 hover:text-white transition-all"><Download size={16}/></button>
             
             <div onClick={() => setIsRawMode(!isRawMode)} className={`flex items-center gap-2 px-4 py-1.5 rounded-full cursor-pointer border text-[9px] font-black tracking-widest transition-all ${isRawMode ? 'bg-red-950/20 border-red-500 text-red-500' : 'bg-purple-950/20 border-purple-500 text-purple-500'}`}>
                <Flame size={12} /> {isRawMode ? 'IRON' : 'GOLD'}
             </div>
             <button onClick={saveCurrentDoc} className="bg-white text-black px-6 py-1.5 rounded-lg text-[10px] font-black hover:bg-gray-100 shadow-xl transition-all">SAVE</button>
          </div>
        </header>

        <div className="flex-1 flex overflow-hidden">
          {/* CONTENT AREA */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-12 bg-[#18181b]">
                        {/* --- HOME PAGE --- */}
            {activeTab === 'home' && (
              <div className="max-w-5xl mx-auto pb-40 animate-in fade-in duration-500">
                {/* Banner Area */}
                <div className="relative h-48 mb-8 rounded-[2.5rem] overflow-hidden bg-gradient-to-br from-indigo-900/30 via-purple-900/20 to-black border border-white/5 shadow-2xl group">
                  <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1200')] bg-cover bg-center opacity-30 group-hover:opacity-40 transition-opacity"></div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent"></div>
                  <div className="absolute bottom-6 left-8 z-10">
                    <h1 className="text-5xl font-black italic text-white tracking-tighter mb-2">{currentDoc?.title || 'RavenStudio'}</h1>
                    <span className="text-sm text-gray-400 uppercase tracking-widest font-bold">Local Private Workspace</span>
                  </div>
                  <button 
                    onClick={() => setModals({active: 'changeCover', data: null})}
                    className="absolute top-4 right-4 px-4 py-2 bg-black/50 text-white/70 text-[10px] uppercase font-black rounded-full border border-white/10 opacity-0 group-hover:opacity-100 transition-all hover:bg-white hover:text-black"
                  >
                    Change Cover
                  </button>
                </div>

                {/* Callout Block */}
                <div className="bg-[#1c1c1e] border border-white/5 rounded-2xl p-6 mb-10 flex items-start gap-4 shadow-xl">
                  <span className="text-3xl">💡</span>
                  <div>
                    <h4 className="text-white font-black mb-2 uppercase tracking-wider text-sm">Welcome to RavenStudio</h4>
                    <p className="text-gray-400 text-sm leading-relaxed">สร้างเอกสารใหม่โดยกดปุ่ม "New Document" ด้านล่าง หรือเลือกเอกสารที่มีอยู่เพื่อเริ่มเขียน ข้อมูลทั้งหมดถูกเก็บแบบ Local + Encrypted ไม่มี Cloud Sync</p>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="flex gap-4 mb-12">
                  <button 
                    onClick={() => setModals({active: 'newDocument', data: null})}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white py-5 rounded-2xl font-black uppercase tracking-widest text-sm shadow-2xl shadow-indigo-900/30 transition-all flex items-center justify-center gap-3"
                  >
                    <Plus size={20}/> New Document
                  </button>
                  <button 
                    onClick={() => setModals({active: 'newFolder', data: null})}
                    className="flex-1 bg-[#1a1a1a] hover:bg-[#222] text-white py-5 rounded-2xl font-black uppercase tracking-widest text-sm border border-white/5 shadow-xl transition-all flex items-center justify-center gap-3"
                  >
                    <Layers size={20}/> New Folder
                  </button>
                </div>

                {/* Documents Grid */}
                <div className="mb-8">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xs font-black text-gray-500 uppercase tracking-[0.3em]">Recent Documents ({dbDocuments.length})</h3>
                    <div className="flex gap-2">
                      <button className="p-2 rounded-lg bg-[#111] text-gray-500 hover:text-white transition-colors"><LayoutGrid size={14}/></button>
                      <button className="p-2 rounded-lg bg-[#111] text-gray-500 hover:text-white transition-colors"><LayoutList size={14}/></button>
                    </div>
                  </div>

                  {dbDocuments.length === 0 ? (
                    <div className="border-2 border-dashed border-[#222] rounded-[2rem] p-16 text-center">
                      <FileText size={48} className="mx-auto text-gray-800 mb-4"/>
                      <p className="text-gray-600 text-sm mb-6">ยังไม่มีเอกสาร สร้างเอกสารใหม่เพื่อเริ่มต้น</p>
                      <button 
                        onClick={() => setModals({active: 'newDocument', data: null})}
                        className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-black text-xs uppercase tracking-widest"
                      >
                        Create First Document
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-6">
                      {dbDocuments.map(doc => (
                        <div 
                          key={doc.id} 
                          onClick={() => { setCurrentDoc(doc); setContent(doc.content || ''); setActiveTab('writing'); }}
                          className="p-8 bg-[#0d0d0d] border border-[#1a1a1a] rounded-[2rem] relative group cursor-pointer hover:border-indigo-500/50 transition-all shadow-xl hover:shadow-indigo-900/10"
                        >
                          {doc.cover && (
                            <div className="h-24 mb-4 rounded-xl bg-cover bg-center opacity-60" style={{backgroundImage: `url(${doc.cover})`}}></div>
                          )}
                          <div className="flex items-center gap-2 mb-3">
                            <span className="text-2xl">{doc.icon || '📄'}</span>
                            <h4 className="text-lg font-black text-white truncate">{doc.title}</h4>
                          </div>
                          <p className="text-xs text-gray-600 line-clamp-2 mb-4">{doc.description || 'No description'}</p>
                          <div className="flex items-center gap-2 text-[10px] text-gray-700 uppercase font-bold">
                            <Calendar size={10}/>
                            <span>{new Date(doc.updatedAt || Date.now()).toLocaleDateString('th-TH')}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

                        {activeTab === 'writing' && (
              <div className="max-w-4xl mx-auto h-full relative group animate-in fade-in duration-500 flex flex-col">
                  <TiptapEditor 
                    content={content} 
                    onChange={setContent} 
                    setEditorRef={setEditorRef}
                    isIncognito={isIncognito}
                    isRawMode={isRawMode}
                  />
              </div>
            )}

            {activeTab === 'library' && (
               <div className="max-w-4xl mx-auto space-y-12 animate-in fade-in pb-40">
                  <div className="flex justify-between items-center border-l-4 border-purple-600 pl-6">
                    <h3 className="text-3xl font-black italic uppercase tracking-widest text-white">Knowledge Archive</h3>
                    <button onClick={() => setModals({active: 'addDoc', data: null})} className="bg-purple-600 px-5 py-2.5 rounded-xl text-white font-black text-[10px]"><Plus size={16} className="inline mr-2"/> ADD DOC</button>
                  </div>
                  <div className="grid grid-cols-2 gap-8">
                     {dbLibrary.map(lib => (
                        <div key={lib.id} className="p-10 bg-[#0d0d0d] border border-[#1a1a1a] rounded-[2.5rem] relative group shadow-2xl">
                           <div className="flex gap-2 mb-6">
                              {(lib.tags || []).map(t => <span key={t} className="text-[9px] px-3 py-1 rounded-full bg-purple-900/20 text-purple-400 font-black border border-purple-800/30 uppercase">{t}</span>)}
                           </div>
                           <h4 className="text-2xl font-black text-white italic mb-4">{lib.title}</h4>
                           <p className="text-sm text-gray-500 italic leading-relaxed">{lib.desc}</p>
                        </div>
                     ))}
                  </div>
               </div>
            )}

            {activeTab === 'atlas_page' && (
               <div className="max-w-5xl mx-auto space-y-16 pb-40 animate-in fade-in">
                  <div className="flex justify-between items-center border-l-4 border-indigo-600 pl-6">
                    <h3 className="text-3xl font-black italic uppercase tracking-widest text-white">Physicality Atlas</h3>
                    <button onClick={() => setModals({active: 'addPose', data: null})} className="bg-indigo-600 px-6 py-2.5 rounded-xl text-white font-black text-[10px] shadow-lg shadow-indigo-900/40"><Plus size={16} className="inline mr-2"/> NEW POSE</button>
                  </div>
                  {Object.keys(dbAtlas).map(key => (
                     <div key={key} className="space-y-8">
                        <div className="flex items-center justify-between border-b border-[#1a1a1a] pb-4">
                           <h4 className="text-xs font-black text-gray-600 uppercase tracking-[0.4em]">{key.replace('_', ' ')}</h4>
                        </div>
                        <div className="grid grid-cols-3 gap-8">
                           {dbAtlas[key].map(pose => (
                              <div key={pose.id || pose.name} className="p-8 bg-[#0d0d0d] border border-[#1a1a1a] rounded-[3.5rem] flex flex-col items-center text-center relative group overflow-hidden hover:border-indigo-500 transition-all shadow-2xl">
                                 <button onClick={() => setModals({active: 'editPose', data: pose})} className="absolute top-8 right-8 p-2 rounded-full bg-[#111] text-gray-600 hover:text-white opacity-0 group-hover:opacity-100 transition-all shadow-xl"><Edit3 size={14}/></button>
                                 <span className="text-7xl mb-10 group-hover:scale-110 transition-transform duration-700">{pose.icon}</span>
                                 <span className="font-black text-2xl text-white mb-2 italic tracking-tighter uppercase">{pose.name}</span>
                                 <div className="px-5 py-1.5 rounded-full bg-indigo-950/20 border border-indigo-900/30 text-[10px] text-indigo-400 font-black mb-10 uppercase">Target: {pose.target}</div>
                                 <button onClick={() => insertText(`[ท่า ${pose.name}]`)} className="text-[10px] font-black uppercase text-indigo-500 hover:text-white border-t border-white/5 w-full pt-6 tracking-[0.2em] transition-all">Apply Artifact</button>
                              </div>
                           ))}
                        </div>
                     </div>
                  ))}
               </div>
            )}

            {activeTab === 'characters' && (
               <div className="max-w-5xl mx-auto space-y-12 animate-in fade-in pb-40">
                  <div className="flex justify-between items-center border-l-4 border-indigo-600 pl-6">
                    <h3 className="text-3xl font-black italic uppercase tracking-widest text-white">Database Profiles</h3>
                    <button onClick={() => setModals({active: 'addChar', data: null})} className="bg-indigo-600 px-6 py-2.5 rounded-xl text-white font-black text-[10px] shadow-lg shadow-indigo-900/40"><UserPlus size={14} className="inline mr-2"/> NEW TARGET</button>
                  </div>
                  <div className="grid grid-cols-2 gap-10">
                     {dbCharacters.map(char => (
                        <div key={char.id} className="p-12 bg-[#0d0d0d] border border-[#1a1a1a] rounded-[3.5rem] relative group shadow-2xl hover:border-indigo-500/50 transition-all">
                           <button onClick={() => setModals({active: 'editChar', data: char})} className="absolute top-10 right-10 p-2.5 rounded-full bg-[#111] text-gray-600 hover:text-white opacity-0 group-hover:opacity-100 transition-all shadow-xl hover:bg-indigo-600"><Edit3 size={18}/></button>
                           <h3 className="text-5xl font-black italic text-white mb-2 tracking-tighter">{char.name}</h3>
                           <p className="text-xs text-indigo-500 font-black mb-12 uppercase tracking-[0.2em]">{char.role}</p>
                           <div className="space-y-10">
                              <div>
                                 <div className="flex justify-between text-[10px] font-black mb-3 text-gray-500 uppercase tracking-widest"><span>Stamina Capacity</span><span>{char.stamina}%</span></div>
                                 <div className="h-2 w-full bg-[#161616] rounded-full border border-white/5 overflow-hidden shadow-inner"><div className="h-full bg-indigo-600 shadow-[0_0_20px_indigo]" style={{width: `${char.stamina}%`}}></div></div>
                              </div>
                              <p className="text-sm text-gray-500 italic leading-relaxed border-l-2 border-indigo-900/50 pl-6">"{char.desc}"</p>
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
            )}

            {activeTab === 'roadmap' && (
               <div className="max-w-3xl mx-auto py-10 space-y-12 animate-in fade-in pb-40">
                  <div className="flex justify-between items-center border-l-4 border-indigo-600 pl-6 mb-12">
                     <h3 className="text-3xl font-black italic uppercase tracking-widest text-white tracking-tighter">STORY ROADMAP</h3>
                     <button onClick={() => setModals({active: 'timelineConfig', data: null})} className="text-[10px] bg-[#111] px-6 py-2.5 rounded-xl border border-[#222] hover:text-white uppercase font-black flex items-center gap-2 shadow-xl"><GitGraph size={14}/> Config System</button>
                  </div>
                  <div className="space-y-12 relative pb-40">
                     <div className="absolute left-[31px] top-0 bottom-0 w-[2px] bg-gradient-to-b from-indigo-600 to-transparent opacity-30"></div>
                     {[
                        { title: "The Breaking Point", status: "Done" },
                        { title: "Desk Servant Ritual", status: "In Progress" },
                        { title: "Total Submission", status: "Planned" }
                     ].map((step, i) => (
                        <div key={i} className="flex items-start gap-10 group relative z-10">
                           <div className={`w-16 h-16 rounded-full flex items-center justify-center text-3xl font-black transition-all shadow-2xl border-2 bg-[#0d0d0d] border-[#1a1a1a] text-gray-800 group-hover:border-indigo-500 group-hover:text-white`}>{i + 1}</div>
                           <div className="flex-1 p-10 bg-[#0d0d0d] border border-[#1a1a1a] rounded-[3rem] group-hover:bg-black group-hover:border-indigo-900/50 transition-all cursor-pointer shadow-2xl relative overflow-hidden">
                              <h4 className="font-black text-white text-2xl italic tracking-tight uppercase mb-2">{step.title}</h4>
                              <span className={`text-[10px] font-black uppercase px-3 py-1 rounded-full border ${step.status === 'Done' ? 'bg-green-900/30 text-green-500 border-green-800' : 'bg-indigo-950/30 text-indigo-400 border-indigo-800'}`}>{step.status}</span>
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
            )}
          </div>

          {/* --- ALCHEMIST LAB: STREAMLINED TOOLBOX (RIGHT) - Only show in Writing mode --- */}
          {activeTab === 'writing' && (
          <aside className="w-[330px] bg-[#080808] border-l border-[#1a1a1a] flex flex-col shadow-2xl z-20">
            <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-7 pb-80">
              
              {/* 1. Word Arsenal (Compact) */}
              <section className="alchemist-section">
                <div className="flex items-center justify-between mb-3">
                  <span className="alchemist-label mb-0">Arsenal</span>
                  <select value={wordCat} onChange={(e) => setWordCat(e.target.value)} className="bg-black text-[8px] font-black text-purple-500 outline-none uppercase border border-white/5 px-2 py-0.5 rounded shadow-lg">
                    {Object.keys(WORD_CATEGORIES[isRawMode ? 'iron' : 'gold']).map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(WORD_CATEGORIES[isRawMode ? 'iron' : 'gold'][wordCat] || []).map(word => (
                    <button key={word} onClick={() => insertText(word)} className={`px-2.5 py-1.5 text-[10px] font-bold rounded-xl border transition-all active:scale-90 shadow-sm ${isRawMode ? 'border-red-900/30 text-red-500 bg-red-900/5 hover:bg-red-700 hover:text-white shadow-red-900/10' : 'border-purple-900/30 text-purple-500 bg-purple-900/5 hover:bg-purple-700 hover:text-white shadow-purple-900/10'}`}>{word}</button>
                  ))}
                </div>
              </section>

              {/* 2. Quick Atlas (2x2 Grid) */}
              <section className="alchemist-section">
                <div className="flex items-center justify-between mb-3">
                   <span className="alchemist-label mb-0 text-gray-500">Quick Atlas</span>
                   <div className="flex gap-1 bg-black p-0.5 rounded-lg border border-white/5 shadow-inner">
                    {[
                      {id: 'standing', label: 'Stand'},
                      {id: 'sitting', label: 'Sit'},
                      {id: 'laying_down', label: 'Laydown'}
                    ].map(cat => (
                      <button key={cat.id} onClick={() => setAtlasCat(cat.id)} className={`text-[8px] font-black uppercase transition-all px-2.5 py-1 rounded ${atlasCat === cat.id ? 'bg-purple-900 text-white shadow-xl' : 'text-gray-700 hover:text-gray-400'}`}>
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {(dbAtlas[atlasCat] || []).slice(0, 4).map(pose => (
                    <button key={pose.name} onClick={() => insertText(`[${pose.name}]`)} className="flex flex-col items-center gap-1.5 p-4 bg-[#0d0d0d] border border-[#1a1a1a] rounded-[1.5rem] text-[9px] text-gray-600 hover:border-purple-600 hover:text-white transition-all group shadow-xl relative overflow-hidden">
                      <span className="text-3xl group-hover:scale-125 transition-transform duration-500 z-10">{pose.icon}</span>
                      <span className="truncate font-black uppercase tracking-widest z-10 text-[8px]">{pose.name}</span>
                    </button>
                  ))}
                </div>
              </section>

              {/* 3. Context Intelligence (Triggered by Text Content) */}
              <section className="alchemist-section">
                <span className="alchemist-label">Context Monitoring ({detectedChars.length})</span>
                {detectedChars.length > 0 ? (
                  <div className="space-y-3">
                    {detectedChars.map(char => (
                      <div key={char.id} className="p-4 bg-[#0d0d0d] rounded-2xl border border-indigo-900/30 shadow-xl animate-in slide-in-from-top-2 duration-300 group">
                        <div className="flex justify-between items-start mb-2">
                            <span className="text-sm font-black italic text-white group-hover:text-indigo-400 transition-colors">{char.name}</span>
                            <span className="text-[6px] bg-indigo-900/50 px-1.5 py-0.5 rounded text-indigo-300 font-black tracking-widest uppercase shadow-sm">Target Active</span>
                        </div>
                        <div className="flex flex-wrap gap-1 mb-3">
                            {char.kinks.slice(0, 3).map(k => <span key={k} className="text-[7px] px-1.5 py-0.5 rounded bg-red-950/20 text-red-500 font-bold border border-red-900/30 uppercase tracking-tighter">{k}</span>)}
                            {char.kinks.length > 3 && <span className="text-[7px] text-gray-600">+{char.kinks.length - 3}</span>}
                        </div>
                        <button 
                          onClick={() => setModals({active: 'editChar', data: char})}
                          className="w-full py-1.5 bg-black text-[8px] font-black text-gray-500 border border-[#1a1a1a] rounded-lg hover:text-white hover:border-indigo-600 transition-all uppercase tracking-widest shadow-lg flex items-center justify-center gap-2"
                        >
                          <Target size={10}/> Open Profile
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-5 border-2 border-dashed border-[#1a1a1a] rounded-3xl text-center shadow-inner">
                    <div className="flex flex-col items-center gap-2">
                       <RefreshCw size={16} className="text-gray-800 animate-spin pulse-glow" />
                       <span className="text-[9px] font-black text-gray-800 uppercase tracking-[0.3em]">Awaiting Target...</span>
                    </div>
                  </div>
                )}
              </section>

              {/* 4. Aftermath */}
              <section className="alchemist-section border-none pb-0">
                <div className="flex items-center justify-between mb-3">
                  <span className="alchemist-label mb-0 text-indigo-500">Aftermath</span>
                  {selectedAftermath.length > 0 && (
                     <button onClick={() => insertText("\n\n--- [ Scene Aftermath Report ] ---\n" + selectedAftermath.map(t => `> ${t.value}`).join('\n'))} className="text-[9px] bg-indigo-600 px-3 py-1 rounded-full text-white font-black hover:bg-indigo-500 shadow-lg shadow-indigo-900/40 active:scale-95 transition-all uppercase tracking-widest">Apply Report</button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {AFTERMATH_TAGS.map(tag => (
                    <button key={tag.label} onClick={() => setSelectedAftermath(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag])} className={`px-2.5 py-1.5 rounded-full text-[9px] font-black border transition-all ${selectedAftermath.includes(tag) ? 'bg-indigo-600 border-indigo-400 text-white shadow-lg' : 'bg-black border-[#222] text-gray-700 hover:text-gray-400'}`}>{tag.label}</button>
                  ))}
                </div>
              </section>

            </div>

            {/* --- GOOGLE DOCS STYLE TOOLBAR (BOTTOM) --- */}
            <div className="p-6 border-t border-[#1a1a1a] bg-[#0a0a0a] rounded-t-[3rem] mt-auto shadow-[0_-15px_40px_rgba(0,0,0,1)]">
               <div className="flex items-center justify-between mb-5">
                  <select onChange={(e) => applyFormat(e.target.value)} className="bg-black border border-white/10 text-[9px] font-black text-white px-4 py-2 rounded-2xl outline-none w-[60%] uppercase tracking-widest shadow-inner">
                     <option value="">Normal Paragraph</option>
                     <option value="h1">Heading Chapter</option>
                     <option value="quote">Focus Action Block</option>
                     <option value="callout">Dialogue Block</option>
                  </select>
                  <div className="flex items-center gap-1.5 bg-black px-3 py-1.5 rounded-2xl border border-white/10 shadow-inner">
                    <button className="text-gray-700 hover:text-white" title="Smaller"><Minus size={10}/></button>
                    <span className="text-[10px] font-black text-white w-5 text-center tracking-tighter">14</span>
                    <button className="text-gray-700 hover:text-white" title="Larger"><Plus size={10}/></button>
                  </div>
               </div>
               <div className="grid grid-cols-4 gap-2 mb-6">
                  <FormatBtn icon={<Bold size={14}/>} title="Bold" onClick={() => applyFormat('bold')} />
                  <FormatBtn icon={<Italic size={14}/>} title="Italic" onClick={() => applyFormat('italic')} />
                  <FormatBtn icon={<Underline size={14}/>} title="Underline" onClick={() => applyFormat('underline')} />
                  <FormatBtn icon={<Strikethrough size={14}/>} title="Strikethrough" onClick={() => applyFormat('strike')} />
                  <FormatBtn icon={<Palette size={14}/>} title="Color" onClick={() => setModals({active: 'colorPicker', data: null})} />
                  <FormatBtn icon={<AlignLeft size={14}/>} title="Left" onClick={() => applyFormat('left')} />
                  <FormatBtn icon={<AlignCenter size={14}/>} title="Center" onClick={() => applyFormat('center')} />
                  <FormatBtn icon={<AlignRight size={14}/>} title="Right" onClick={() => applyFormat('right')} />
                  <FormatBtn icon={<Minus size={14}/>} title="Divider" onClick={() => applyFormat('hr')} />
               </div>
               <div className="grid grid-cols-3 gap-2.5">
                  <button onClick={() => applyFormat('callout')} className="flex flex-col items-center justify-center gap-1.5 py-3 bg-[#111] border border-white/5 rounded-[1.25rem] text-[8px] font-black uppercase text-gray-500 hover:text-white hover:border-amber-500/50 transition-all shadow-lg hover:shadow-amber-900/10"><Info size={14}/> CALLOUT</button>
                  <button onClick={() => applyFormat('quote')} className="flex flex-col items-center justify-center gap-1.5 py-3 bg-[#111] border border-white/5 rounded-[1.25rem] text-[8px] font-black uppercase text-gray-500 hover:text-white hover:border-indigo-500/50 transition-all shadow-lg hover:shadow-indigo-900/10"><Quote size={14}/> QUOTE</button>
                  <button onClick={() => insertText("\n/page ")} className="flex flex-col items-center justify-center gap-1.5 py-3 bg-indigo-950/20 border border-indigo-500/30 rounded-[1.25rem] text-[8px] font-black uppercase text-indigo-400 hover:bg-indigo-900 hover:text-white transition-all shadow-lg shadow-indigo-900/10"><Layers size={14}/> PAGE</button>
               </div>
            </div>
          </aside>
          )}
        </div>
      </main>

      {/* --- RE-USABLE MODAL SYSTEM (RE-IMPLEMENTED ALL POPUPS) --- */}
      {modals.active && (
        <div className="fixed inset-0 bg-black/98 backdrop-blur-md z-[100] flex items-center justify-center p-6 animate-in fade-in duration-500">
          <div className="bg-[#0d0d0d] border border-white/10 max-w-2xl w-full rounded-[4rem] p-12 shadow-2xl relative overflow-hidden shadow-[0_0_100px_rgba(0,0,0,1)]">
            <div className="absolute -top-40 -right-40 w-80 h-80 bg-indigo-600/10 blur-[120px] pointer-events-none"></div>
            <button onClick={closeModals} className="absolute top-12 right-12 text-gray-600 hover:text-white transition-colors z-20"><EyeOff size={32}/></button>
            <h2 className="text-5xl font-black italic mb-12 border-b border-white/5 pb-8 text-white tracking-tighter uppercase flex items-center gap-5">
               {String(modals.active).replace(/([A-Z])/g, ' $1').trim()}
            </h2>
            
            <div className="max-h-[60vh] overflow-y-auto custom-scrollbar pr-6">
              {/* editChar / addChar */}
              {(modals.active === 'editChar' || modals.active === 'addChar') && (
                <form onSubmit={(e) => {
                    e.preventDefault();
                    const fd = new FormData(e.target);
                    const data = {
                        id: modals.data?.id,
                        name: fd.get('name'),
                        role: fd.get('role'),
                        stamina: parseInt(fd.get('stamina')) || 50,
                        kinks: fd.get('kinks').split(',').map(s => s.trim()).filter(Boolean),
                        desc: fd.get('desc')
                    };
                    saveToVault('characters', data);
                }} className="space-y-10 animate-in slide-in-from-bottom-4 duration-500">
                   <div className="grid grid-cols-2 gap-10">
                      <div><label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Target Name</label><input name="name" type="text" defaultValue={modals.data?.name || ''} className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-purple-600 shadow-inner text-lg font-black" required /></div>
                      <div><label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Role Status</label><input name="role" type="text" defaultValue={modals.data?.role || ''} className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-purple-600 shadow-inner text-lg font-black" /></div>
                   </div>
                   <div className="grid grid-cols-2 gap-10">
                      <div><label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Endurance (%)</label><input name="stamina" type="number" defaultValue={modals.data?.stamina || 50} className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-purple-600 shadow-inner text-lg font-black" /></div>
                      <div><label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Kinks (comma sep)</label><input name="kinks" type="text" defaultValue={modals.data?.kinks?.join(', ') || ''} className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-purple-600 shadow-inner text-lg font-black" /></div>
                   </div>
                   <div><label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Mental Bio / Profile</label><textarea name="desc" defaultValue={modals.data?.desc || ''} className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-purple-600 h-40 resize-none shadow-inner text-lg italic" /></div>
                   <button type="submit" className="w-full bg-indigo-600 text-white font-black py-7 rounded-[2.5rem] mt-6 shadow-2xl shadow-indigo-900/40 uppercase tracking-widest hover:bg-indigo-500 transition-all text-xl">Index Target Artifact</button>
                </form>
              )}

              {/* addDoc */}
              {modals.active === 'addDoc' && (
                <form onSubmit={(e) => {
                    e.preventDefault();
                    const fd = new FormData(e.target);
                    const data = {
                        title: fd.get('title'),
                        desc: fd.get('desc'),
                        tags: ['General'] // Default tag for now
                    };
                    saveToVault('archive', data);
                }} className="space-y-10 animate-in slide-in-from-bottom-4">
                  <div><label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Knowledge Document Title</label><input name="title" type="text" placeholder="Artifact Name" className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-purple-600 shadow-inner text-lg font-black" required /></div>
                  <div><label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Abstract Content</label><textarea name="desc" className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-purple-600 h-60 resize-none shadow-inner text-lg italic" /></div>
                  <button type="submit" className="w-full bg-purple-600 text-white font-black py-7 rounded-[2.5rem] shadow-2xl shadow-purple-900/40 uppercase tracking-widest text-xl">Archive Document</button>
                </form>
              )}

              {/* editPose / addPose */}
              {(modals.active === 'editPose' || modals.active === 'addPose') && (
                <form onSubmit={(e) => {
                     e.preventDefault();
                     const fd = new FormData(e.target);
                     const data = {
                         id: modals.data?.id,
                         name: fd.get('name'),
                         target: fd.get('target'),
                         desc: fd.get('desc'),
                         icon: fd.get('icon') || '✨',
                         category: fd.get('category')
                     };
                     saveToVault('atlas', data);
                }} className="space-y-10 animate-in slide-in-from-bottom-4">
                  <div className="grid grid-cols-2 gap-10">
                    <div><label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Pose Identity</label><input name="name" type="text" defaultValue={modals.data?.name || ''} className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-lg font-black" required /></div>
                    <div><label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Target Area</label><input name="target" type="text" defaultValue={modals.data?.target || ''} className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-lg font-black" /></div>
                  </div>
                   <div className="grid grid-cols-2 gap-10">
                      <div><label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Icon (Emoji)</label><input name="icon" type="text" defaultValue={modals.data?.icon || '🧘'} className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-2xl font-black text-center" /></div>
                      <div>
                          <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Category</label>
                          <select name="category" defaultValue={modals.data?.category || 'standing'} className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-lg font-black uppercase">
                              <option value="standing">STANDING</option>
                              <option value="sitting">SITTING</option>
                              <option value="laying_down">LAYING DOWN</option>
                          </select>
                      </div>
                   </div>
                  <div><label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Mechanics & Physics</label><textarea name="desc" defaultValue={modals.data?.desc || ''} className="w-full bg-black border border-white/5 rounded-3xl p-6 text-white outline-none focus:border-indigo-600 h-52 resize-none shadow-inner text-lg italic" /></div>
                  <button type="submit" className="w-full bg-indigo-600 text-white font-black py-7 rounded-[2.5rem] shadow-2xl shadow-indigo-900/40 uppercase tracking-widest text-xl">Save Physical Artifact</button>
                </form>
              )}

              {/* timelineConfig */}
              {modals.active === 'timelineConfig' && (
                <div className="space-y-12 animate-in slide-in-from-bottom-4">
                   <div className="p-12 bg-black/50 border border-white/5 rounded-[3.5rem] relative overflow-hidden shadow-inner">
                      <div className="absolute top-0 right-0 p-8 opacity-5"><GitGraph size={150}/></div>
                      <h4 className="text-[11px] font-black mb-10 text-indigo-400 uppercase tracking-[0.4em]">Power Dynamics Graph Simulation</h4>
                      <div className="h-10 w-full bg-[#111] rounded-full overflow-hidden border border-white/10 p-2 shadow-inner">
                         <div className="h-full bg-gradient-to-r from-red-600 via-indigo-600 to-indigo-900 rounded-full shadow-[0_0_35px_indigo]" style={{width: '72%'}}></div>
                      </div>
                      <div className="flex justify-between text-[12px] mt-8 font-black uppercase text-gray-500 tracking-[0.2em] px-4"><span>SUB STATUS: MAY</span><span>DOM STATUS: BOSS</span></div>
                   </div>
                   <div className="grid grid-cols-2 gap-8">
                      <button onClick={closeModals} className="py-7 bg-[#111] border border-white/5 rounded-[3rem] text-[12px] font-black uppercase text-white hover:bg-white hover:text-black transition-all shadow-2xl">Insert Milestone</button>
                      <button onClick={closeModals} className="py-7 bg-[#111] border border-white/5 rounded-[3rem] text-[12px] font-black uppercase text-white hover:bg-white hover:text-black transition-all shadow-2xl">Link Context</button>
                   </div>
                </div>
              )}

              {/* connections */}
              {modals.active === 'connections' && (
                <div className="space-y-10 animate-in zoom-in-95">
                   <div className="p-10 bg-black rounded-[3.5rem] border border-indigo-900/30 shadow-2xl relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-6 opacity-5"><RefreshCw size={120}/></div>
                      <h4 className="text-2xl font-black text-indigo-500 mb-10 italic uppercase tracking-tighter">Impact Links for "{modals.data?.title}"</h4>
                      <div className="space-y-6">
                         <div className="flex items-center justify-between p-7 bg-white/5 rounded-[2rem] border border-white/5">
                            <span className="text-lg font-black text-white italic">Target A: May</span>
                            <span className="text-[11px] text-green-500 font-mono font-black uppercase tracking-widest bg-green-950/20 px-4 py-1.5 rounded-full">BROKEN</span>
                         </div>
                         <div className="flex items-center justify-between p-7 bg-white/5 rounded-[2rem] border border-white/5">
                            <span className="text-lg font-black text-white italic">Context Type</span>
                            <span className="text-[11px] text-gray-400 font-mono font-black uppercase tracking-widest bg-white/5 px-4 py-1.5 rounded-full">OWNER/PET</span>
                         </div>
                      </div>
                   </div>
                </div>
              )}

                            {/* newDocument */}
              {modals.active === 'newDocument' && (
                <form onSubmit={(e) => {
                    e.preventDefault();
                    const fd = new FormData(e.target);
                    const data = {
                        id: 'doc_' + Date.now(),
                        title: fd.get('title') || 'Untitled',
                        description: fd.get('description') || '',
                        icon: fd.get('icon') || '📄',
                        cover: fd.get('cover') || '',
                        content: '',
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                        parentId: null,
                    };
                    saveToVault('documents', data);
                    setCurrentDoc(data);
                    setContent('');
                    setActiveTab('writing');
                }} className="space-y-10 animate-in slide-in-from-bottom-4">
                  <div className="grid grid-cols-4 gap-6">
                    <div className="col-span-1">
                      <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Icon</label>
                      <input name="icon" type="text" defaultValue="📄" className="w-full bg-black border border-white/5 rounded-2xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-3xl text-center" />
                    </div>
                    <div className="col-span-3">
                      <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Document Title</label>
                      <input name="title" type="text" placeholder="My New Document" className="w-full bg-black border border-white/5 rounded-2xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-lg font-black" required />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Description</label>
                    <textarea name="description" placeholder="Optional description..." className="w-full bg-black border border-white/5 rounded-2xl p-6 text-white outline-none focus:border-indigo-600 h-24 resize-none shadow-inner text-sm" />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-600 block mb-3 uppercase tracking-[0.2em]">Cover Image URL (Optional)</label>
                    <input name="cover" type="text" placeholder="https://..." className="w-full bg-black border border-white/5 rounded-2xl p-6 text-white outline-none focus:border-indigo-600 shadow-inner text-sm font-mono" />
                  </div>
                  <button type="submit" className="w-full bg-indigo-600 text-white font-black py-6 rounded-[2rem] shadow-2xl shadow-indigo-900/40 uppercase tracking-widest text-lg hover:bg-indigo-500 transition-all">Create Document</button>
                </form>
              )}

              {/* colorPicker */}
              {modals.active === 'colorPicker' && (
                <div className="space-y-12 animate-in zoom-in-95 py-10">
                   <h4 className="text-3xl font-black text-white italic uppercase tracking-tighter mb-8 text-center">Select Ink Color</h4>
                   <div className="grid grid-cols-5 gap-6 p-8">
                     {['#ffffff', '#9ca3af', '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#f43f5e'].map(color => (
                        <button key={color} onClick={() => { applyFormat('color', color); closeModals(); }} className="w-full aspect-square rounded-2xl shadow-2xl hover:scale-110 transition-all border-2 border-white/10 ring-2 ring-transparent hover:ring-white" style={{backgroundColor: color}}></button>
                     ))}
                   </div>
                </div>
              )}

              {/* export */}
              {modals.active === 'export' && (
                <div className="space-y-12 animate-in zoom-in-95 py-10">
                   <div className="grid grid-cols-2 gap-10">
                      <button onClick={handleExport} className="p-12 bg-black border border-white/5 rounded-[4rem] flex flex-col items-center gap-8 hover:border-indigo-500 transition-all group shadow-2xl">
                         <div className="p-8 bg-indigo-900/20 rounded-full text-indigo-500 group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-xl"><FileText size={56}/></div>
                         <div className="text-center">
                            <span className="text-2xl font-black text-white block italic mb-2 uppercase tracking-tighter">Markdown (.md)</span>
                            <span className="text-[11px] text-gray-600 font-bold uppercase tracking-widest">Universal AI Context</span>
                         </div>
                      </button>
                      <button className="p-12 bg-black border border-white/5 rounded-[4rem] flex flex-col items-center gap-8 opacity-20 cursor-not-allowed">
                         <div className="p-8 bg-purple-900/20 rounded-full text-purple-500"><Book size={56}/></div>
                         <div className="text-center">
                            <span className="text-2xl font-black text-white block italic mb-2 uppercase tracking-tighter">Archive (.pdf)</span>
                            <span className="text-[11px] text-gray-600 font-bold uppercase tracking-widest">Portable Book</span>
                         </div>
                      </button>
                   </div>
                   <div className="p-10 bg-indigo-950/10 border border-indigo-900/30 rounded-[3rem] shadow-inner text-center">
                      <p className="text-sm text-gray-500 italic leading-relaxed">AI Transfer Protocol Active: Bundle All Character Sheets + Atlas Data</p>
                   </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// --- HELPER COMPONENTS ---
const NavItem = ({ icon, label, active, onClick, isOpen }) => (
  <button onClick={onClick} className={`w-full flex items-center gap-4 px-6 py-5 transition-all group relative ${active ? 'bg-[#151515] text-white shadow-inner border-r-4 border-indigo-600' : 'text-gray-600 hover:text-gray-300 hover:bg-[#111]'}`}>
    <div className={`${active ? 'text-indigo-500 drop-shadow-[0_0_15px_rgba(79,70,229,0.8)]' : 'group-hover:text-gray-300'}`}>{icon}</div>
    {isOpen && <span className="text-[12px] font-black uppercase tracking-[0.25em]">{label}</span>}
  </button>
);

const FormatBtn = ({ icon, title, onClick }) => (
  <button onClick={onClick} title={title} className="p-3 bg-black border border-white/5 rounded-2xl flex items-center justify-center text-gray-500 hover:text-white hover:border-purple-600 transition-all shadow-xl active:scale-90 hover:shadow-purple-900/20">{icon}</button>
);

// Binder Section (Scrivener-style collapsible)
const BinderSection = ({ icon, label, count, isOpen, children }) => {
  const [expanded, setExpanded] = React.useState(false);
  return (
    <div className="mb-1">
      <button 
        onClick={() => setExpanded(!expanded)} 
        className="w-full flex items-center gap-2 px-2 py-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-lg transition-all group"
      >
        <span className="text-sm">{icon}</span>
        {isOpen && (
          <>
            <span className="flex-1 text-left text-[11px] font-bold uppercase tracking-wider">{label}</span>
            {count > 0 && <span className="text-[9px] bg-white/5 px-1.5 py-0.5 rounded text-gray-600">{count}</span>}
            <ChevronRight size={12} className={`text-gray-600 transition-transform ${expanded ? 'rotate-90' : ''}`}/>
          </>
        )}
      </button>
      {expanded && isOpen && children && (
        <div className="ml-2 border-l border-white/5 animate-in slide-in-from-top-2 duration-200">
          {children}
        </div>
      )}
    </div>
  );
};

export default App;
