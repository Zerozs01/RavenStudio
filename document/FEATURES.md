# 🎯 Features Overview - RavenStudio v9.1.0

> A comprehensive guide to all features available in RavenStudio - The Local-First Novel Writing Tool

---

## 📚 Core Concepts

### What is RavenStudio?
RavenStudio is a **local-first, privacy-focused** writing application designed for:
- 📖 Creative writing (novels, stories, scripts)
- 🔒 NSFW/Dark Romance content without censorship
- 🤖 AI-assisted writing with exportable context
- 💾 100% offline operation with encrypted storage

### Key Principles
| Principle | Description |
|-----------|-------------|
| **Local Autonomy** | All data stays on your machine, no cloud sync |
| **Privacy First** | AES-256 encryption for local storage |
| **Context Awareness** | Structured data that AI can understand |
| **Flexible Lexicon** | Switch between Poetic and Explicit modes |

---

## 🖥️ Application Structure

### Navigation Tabs
```
├── 🏠 Home          → File explorer (folders, projects, documents)
├── ✍️ Writer        → Main writing interface (opens when project selected)
├── 🏷️ Tags          → Tag hierarchy browser
├── 💡 Ideas         → Idea capture and management
├── 📚 Library       → Knowledge archive
├── 🌍 Atlas         → Physicality reference database
├── 👥 Characters    → Character profiles
├── 🔬 Research      → External references
├── ⚙️ Settings      → Maintenance and app info
└── 🗑️ Trash         → Deleted items management
```

---

## ✍️ Writer Page Features

### 1. Manuscript Structure
```
📖 Project
├── 📁 Chapter 1
│   ├── 📄 Scene 1.1
│   ├── 📄 Scene 1.2
│   └── 📄 Scene 1.3
├── 📁 Chapter 2
│   ├── 📄 Scene 2.1
│   └── 📄 Scene 2.2
└── 🗑️ Trash
    └── 📄 Deleted Scene
```

### 2. View Modes

| Mode | Description |
|------|-------------|
| **Document** | Rich text editor with formatting |
| **Corkboard** | Visual scene cards grouped by chapter |
| **Outliner** | Table view with status/progress bars |

### 3. Binder Sidebar
The left sidebar contains:
- **Manuscript**: Chapters and scenes list
- **Characters**: Linked character profiles
- **Places**: Location references
- **Front Matter**: Title pages, copyright
- **Notes**: Project notes
- **Research**: External links
- **Trash**: Deleted items (project-specific)

### 4. Scene Metadata
Each scene has:
- 📝 **Synopsis**: Brief summary
- 🔴 **Label**: Color coding (Red/Yellow/Green/Blue/None)
- 📊 **Status**: TODO → IN_PROGRESS → FIRST_DRAFT → REVISED_DRAFT → FINAL_DRAFT → DONE
- 📈 **Word Count**: Live tracking with progress bar

### 5. Editor Features
- **Rich Text Formatting**: Bold, Italic, Underline, Strikethrough
- **Headings**: H1, H2, H3
- **Lists**: Bullet, Numbered
- **Alignment**: Left, Center, Right, Justify
- **Colors**: Text coloring via color picker
- **Highlight**: Background highlighting
- **Bubble Menu**: Selection-based quick formatting

---

## 🗑️ Trash System

### Project-Specific Trash (Binder Sidebar)
```
🗑️ Trash (3)
├── 📁 Deleted Chapter     [🔄] [🗑️]
├── 📄 Old Scene 1         [🔄] [🗑️]
└── 📄 Old Scene 2         [🔄] [🗑️]
                     [Restore All] [Delete All]
```

**Features:**
- ✅ Instant delete (no confirmation needed for move to trash)
- ✅ Hover to reveal Restore/Delete buttons
- ✅ Restore All / Delete All bulk actions
- ✅ Syncs with Main Trash Page

### Main Trash Page
```
🗑️ TRASH
├── 📁 Project Trash (5 items)
│   ├── 📖 Project A (3 items) [Restore All] [Delete All]
│   │   ├── 📁 Chapter X
│   │   └── 📄 Scene Y
│   └── 📖 Project B (2 items) [Restore All] [Delete All]
│       └── 📄 Scene Z
├── 📄 Documents (global trash)
├── 💡 Ideas (global trash)
└── 🏷️ Tags (global trash)

                                        [Empty Trash]
```

**Features:**
- ✅ Groups trash by source project
- ✅ Auto-refresh when opened
- ✅ Restore/Delete individual items
- ✅ Restore All / Delete All per project
- ✅ Empty Trash clears everything (with confirmation)

---

## 💾 Auto-Save System

### When Does Auto-Save Trigger?
1. **Tab Switch**: When leaving Writer tab
2. **Document Close**: When closing current project
3. **Manual Save**: Ctrl+S (if implemented)

### Technical Details
```javascript
// Uses React ref for latest content
const contentRef = useRef("");
useEffect(() => { contentRef.current = content; }, [content]);

// Saves on tab switch
handleTabSwitch → saves manuscript → calls loadVault()
```

---

## 🏠 Home Page

### File Structure
```
🏠 Home
├── 📁 Folder A/
│   ├── 📄 Document 1
│   └── 📁 Subfolder/
│       └── 📄 Document 2
├── 📖 Project Novel
├── 📄 Standalone Doc
└── ➕ New Folder / New Document
```

### Features
- **Create Folder**: With custom icon and glow color
- **Create Document**: Plain document or project
- **Context Menu**: Right-click for actions
- **Tag Assignment**: Apply tags to items
- **Move to Trash**: Preserves original location for restore

---

## 🏷️ Tags & Ideas

### Tag System
```
🏷️ Tags
├── 📁 Category (parent tag)
│   ├── 🏷️ Subtag 1
│   └── 🏷️ Subtag 2
└── 🏷️ Standalone Tag
```

- Hierarchical structure
- Custom colors
- Apply to documents and ideas
- Filter items by tag

### Ideas Capture
```
💡 Ideas
├── 💡 "What if the villain was the hero all along?"
│   └── Tags: [Plot Twist] [Character Arc]
├── 💡 "Scene at the midnight garden"
│   └── Tags: [Setting] [Romance]
```

---

## 📤 Export System

### Markdown Export
Exports project as `.md` file containing:
- Project metadata
- All chapters and scenes content
- Character profiles
- Place descriptions
- Notes and research

**Purpose**: Feed to AI (Claude, GPT, Gemini) for context-aware assistance

---

## ⚙️ Settings & Maintenance

### Cleanup Tools
- **Orphan Tag Cleanup**: Remove invalid tag references

### App Info
- Version: 9.0.0 → 9.1.0
- Encryption: AES-256
- Document count
- Tag count

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `F2` | Rename selected item |
| `Enter` | Add new scene (when scene selected) |
| `Delete` | Move to trash |
| `Ctrl+B` | Bold |
| `Ctrl+I` | Italic |
| `Ctrl+U` | Underline |

---

## 🛠️ Technical Stack

| Component | Technology |
|-----------|------------|
| **Shell** | Electron 28 |
| **Build** | Vite 5 |
| **Frontend** | React 18 |
| **Styling** | Tailwind CSS 3 |
| **Editor** | Tiptap |
| **Icons** | Lucide React |

---

*Documentation Version: 9.1.0*
*Last Updated: 2024-12-27*
