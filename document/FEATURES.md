# 🎯 Features Overview - RavenStudio v10.0.0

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

## 🏗️ Application Architecture

### Component Structure (v10.0)
```
src/
├── App.jsx                    # Main app shell & routing
├── components/
│   ├── pages/
│   │   ├── WriterPage.jsx     # Writing interface (~1,900 lines)
│   │   ├── HomePage.jsx       # Document browser (~623 lines)
│   │   ├── TagsPage.jsx       # Tag management (~232 lines)
│   │   ├── TrashPage.jsx      # Trash management (~422 lines)
│   │   ├── CanvasPage.jsx     # Visual canvas
│   │   └── ResearchPage.jsx   # Research management
│   ├── writing/
│   │   └── TimelineView.jsx   # Timeline component
│   ├── canvas/
│   │   └── CanvasWorkspace.jsx
│   └── ui/                    # Reusable UI components
├── stores/                    # Zustand state management
└── extensions/                # TipTap editor extensions
```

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

| Mode | Icon | Description |
|------|------|-------------|
| **Document** | 📄 | Rich text editor with formatting |
| **Outline** | ☰ | Table view with status/progress/chapter columns |
| **Corkboard** | ▦ | Visual scene cards grouped by chapter |
| **Timeline** | ⊷ | Timeline visualization |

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
- 🔴 **Label**: Color coding (Red/Yellow/Green/Blue/Purple)
- 📊 **Status**: TODO → IN_PROGRESS → FIRST_DRAFT → REVISED_DRAFT → FINAL_DRAFT → DONE
- 📈 **Word Count**: Live tracking with progress bar
- 🎯 **Target Words**: Configurable word count goal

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

## 🦅 RavenVault Lexicon System (v9.2.0)

> "The Ultimate Weapon for Psychological & Dark Romance Writing"

RavenVault is a specialized vocabulary database with **20 emotional categories**, designed to help writers find the perfect word to create visceral impact.

### 📚 Category Structure

#### 🟢 Core Categories (1-7)
Foundational elements for every scene.
- **ANATOMY 🫀**: General, Explicit, and Symbolic body descriptions.
- **SENSORY 👂**: Sound, Scent, Texture, Taste.
- **ACTIONS ⚡**: Movement, Gentle, Aggressive.
- **DIALOGUE 💬**: Pleading, Dirty Talk, Command, Bridges.
- **ATMOSPHERE 🌙**: Lighting, Mood, Weather.
- **RESPONSE 💫**: Involuntary, Psychological, Aftermath.
- **POWER_DYNAMICS 👑**: Dominant, Submissive, Switch.

#### 🟡 Advanced Categories (8-10)
Specific themes for specialized scenes.
- **KINKS 🔞**: Bondage, Voyeurism, CNC, Breeding.
- **METAPHORS 🖋️**: Elevated imagery and symbolic comparisons.
- **TOOLS 🛠️**: Ritual implements and sensory objects.

#### 🟠 Extreme Categories (11-13)
High-intensity concepts for breaking points.
- **EXTREME_DEGRADATION ⛓️**: Objectification and animalization.
- **VISCERAL_CARNALITY 🔥**: Raw sounds and deep penetration.
- **MIND_BREAK 🧠**: Psychological shattering and body betrayal.

#### 🔴 Forbidden Categories (14-16)
Paradoxical concepts where pleasure meets pain.
- **BODY_TREASON 💔**: Conflict between mind and instinct.
- **SENSORY_OVERLOAD 🌊**: When senses happen all at once.
- **SACRED_PROFANITY 🌑**: Mixing religious/holiness with corruption.

#### 🟣 Ultimate Categories (17-20)
The final touches for a masterpiece.
- **UNVEILING 👗**: The art of undressing and texture.
- **CHEMICAL_SIGNALS 🧪**: Pheromones and biological reactions.
- **AFTERCARE ❤️**: Tenderness after the storm.
- **TABOO_NUANCE 🥀**: The subtle shades of moral corruption.

### 🎭 Tone System
Every word in RavenVault is tagged with a tone to help you match the scene's mood:
- **GOLD Tone 🌟**: Poetic, elevated, psychological, "The Art".
- **IRON Tone ⛓️**: Raw, explicit, degradation, "The Carnal".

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
