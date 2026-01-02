# RavenStudio 🪽

<div align="center">

![Version](https://img.shields.io/badge/version-9.5.0-blue.svg)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey.svg)
![License](https://img.shields.io/badge/license-Private-red.svg)
![Electron](https://img.shields.io/badge/Electron-28-47848F.svg)
![React](https://img.shields.io/badge/React-18-61DAFB.svg)

**Local-First Novel Writing Studio for Creative Writers**

*Privacy-focused • AI-ready • Censorship-free*

</div>

---

## 📖 Overview

RavenStudio is a **local-first, privacy-focused** creative writing application designed for authors who need:
- 🔒 **Complete Privacy**: All data stays on your machine with AES-256 encryption
- ✍️ **Structured Writing**: Chapters → Scenes → Content hierarchy
- 🤖 **AI Integration**: Export structured context for LLMs (Claude, GPT, Gemini)
- 🚫 **No Censorship**: Full control over your content including NSFW/Dark Romance

---

## ✨ Features

### 📝 Writing Experience
| Feature | Description |
|---------|-------------|
| **Manuscript Editor** | Rich text editor with Tiptap |
| **Binder Sidebar** | Chapters, Scenes, Characters, Places |
| **View Modes** | Document / Corkboard / Outliner |
| **Scene Metadata** | Synopsis, Status, Labels |
| **Auto-Save** | Content saved automatically on tab switch |

### 🗑️ Smart Trash System (v9.1.0)
| Feature | Description |
|---------|-------------|
| **Project Trash** | Each project has its own trash bin |
| **Instant Delete** | No confirmation for move-to-trash |
| **Smart Restore** | Returns items to original position |
| **Bulk Actions** | Restore All / Delete All buttons |
| **Main Trash Page** | View all trash grouped by project |

### 📁 File Management
| Feature | Description |
|---------|-------------|
| **Hierarchical Folders** | Organize projects in nested folders |
| **Custom Icons & Colors** | Personalize folder appearance |
| **Tags System** | Hierarchical tags with colors |
| **Path Preservation** | Trash remembers original location |

### 📤 Export & Integration (v9.3.0)
| Feature | Description |
|---------|-------------|
| **Raven Dossier Protocol** | Standardized, prompt-engineered markdown output |
| **Focus Beam** | Export single scenes with character context for Gacha/AI |
| **Grand Narrative** | Full project export for archival or long-context AI |
| **Clean Markdown** | Auto-conversion of HTML to clean Markdown |

### 🕸️ The Plotting Canvas (v9.5.0)
| Feature | Description |
|---------|-------------|
| **Infinite Canvas** | ReactFlow-based pan/zoom canvas for plot mapping |
| **Custom Nodes** | Character, Place, Scene, Text, Image nodes |
| **Edge System** | 16 colors, labels, dashed lines for relationships |
| **Real-time Sync** | Live updates from database to canvas |
| **Quick Create** | Create Characters/Places directly from Canvas |

---

## 🛠️ Tech Stack

```
├── Electron 28      → Desktop shell with file system access
├── Vite 5           → Fast development and build
├── React 18         → UI framework
├── Tailwind CSS 3   → Styling
├── Tiptap           → Rich text editor
└── Lucide React     → Icon library
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm 9+

### Installation

```bash
# Clone repository
git clone <repository-url>
cd RavenStudio

# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run electron:build
```

---

## 📂 Project Structure

```
RavenStudio/
├── electron/
│   ├── main.cjs         → Electron main process
│   └── preload.cjs      → IPC bridge
├── src/
│   ├── App.jsx          → Main application component
│   ├── components/      → React components
│   │   └── TiptapEditor.jsx
│   ├── index.css        → Tailwind styles
│   └── main.jsx         → React entry point
├── document/
│   ├── Readme.md        → This file
│   ├── CHANGELOG.md     → Version history
│   └── FEATURES.md      → Detailed features guide
└── package.json
```

---

## 📋 Roadmap

| Phase | Description | Status |
|-------|-------------|--------|
| **Phase 1** | The Shell - Electron Setup | ✅ Complete |
| **Phase 2** | The Vault - Database CRUD | ✅ Complete |
| **Phase 3** | Intelligent Editor | ✅ Complete |
| **Phase 4** | The Bridge - Export .md | ✅ Complete |
| **Phase 5** | Polish - UX & Incognito | ✅ Complete |
| **Phase 6** | Trash System Revamp | ✅ Complete (v9.1.0) |
| **Phase 7** | Lexicon System (Poetic/Explicit) | ✅ Complete (v9.2.0) |
| **Phase 8** | The Plotting Canvas | ✅ Complete (v9.5.0) |
| **Phase 9** | Statistics Dashboard | 🔜 Planned |

---

## 📚 Documentation

- [📜 Changelog](./CHANGELOG.md) - Version history and updates
- [🎯 Features Guide](./FEATURES.md) - Detailed feature documentation

---

## 🔐 Security

- **Local Storage**: All data stored locally on your machine
- **AES-256 Encryption**: Sensitive data encrypted at rest
- **No Cloud**: Zero network communication
- **No Telemetry**: No usage tracking or analytics

---

## 📜 Version History

### v9.5.0 (The Plotting Canvas)
- 🕸️ **Infinite Canvas**: ReactFlow-based pan/zoom for plot mapping
- 🎭 **Custom Nodes**: Character, Place, Scene, Text, Image
- 🔴 **Edge System**: 16 colors, labels, dashed lines
- ⚡ **Quick Create**: Create Characters/Places from Canvas
- 🔄 **Real-time Sync**: Live database updates to canvas

### v9.4.0 (Places Management)
- 🏛️ **Places System**: Full CRUD with import/export
- ✅ **Delete Confirmation**: Type name to confirm
- 🔗 **Export Status Sync**: Visual indicators for Global/Project

### v9.3.0 (Raven Dossier Protocol)
- ✨ **Focus Beam Export**: Export single scenes with context
- ✨ **Grand Narrative Export**: Full project export
- ✨ **Clean Markdown**: HTML-to-Markdown conversion
- ✨ **Raven Dossier Protocol**: Standardized prompt engineering output

### v9.2.0 (RavenVault)
- ✨ **20 Category Lexicon**: Extensive vocabulary database
- ✨ **Tone Filtering**: Gold vs Iron tones
- ✨ **Paradox Sets**: Contrast vocabulary

### v9.1.0
- ✨ Project-specific trash system
- ✨ Smart restore functionality
- ✨ Bulk trash actions (Restore All / Delete All)
- ✨ Auto-save on tab switch
- 🐛 Fixed focus loss after delete
- 🐛 Fixed rename input freeze

### v9.0.0
- Initial release with core writing features
- Manuscript structure (Chapters/Scenes)
- Binder sidebar navigation
- Tags and Ideas management
- Markdown export for AI

---

## 🤝 Contributing

This is a private project. For feature requests or bug reports, please contact the maintainer.

---

## 📄 License

Private - All rights reserved.

---

<div align="center">

**Built with ❤️ for Creative Writers**

*RavenStudio v9.5.0 • Local-First • Privacy-Focused • Censorship-Free*

</div>