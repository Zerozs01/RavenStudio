# RavenStudio

Local-first desktop studio for long-form writing, research, and story planning.

---

## Overview

RavenStudio is built for authors who want a private offline workflow with structured project data.

Core goals:
- Keep writing and project data on your machine.
- Support long-form structure (project > chapter > scene).
- Provide planning surfaces (timeline and canvas) alongside the editor.
- Export AI-ready context bundles when needed.

---

## Current Status (v11.x)

- Refactor baseline is stabilized.
- App shell and overlay systems are split into modular orchestrators.
- Vault I/O logic is separated into focused hooks (`loaders`, `document ops`, `trash ops`, `global cleanup`).
- Global entity delete flows now clean imported project copies and chapter-level character refs before the next feature batch.
- Lazy loading is active for major pages and editor-heavy modules.
- Home UI now includes configurable banner controls (cover history, darkness mask, focal-position pan) with persisted user preferences.
- Sidebar navigation states are standardized for dark-theme clarity (hover accent vs active-route highlight).
- `npm run test` and `npm run build` both pass on the latest snapshot.

Reference:
- `document/CHANGELOG.md`
- `document/REFACTOR_PLAN_V2.md`

---

## Main Features

- Writer workspace with chapter/scene binder.
- Multiple writing views: Document, Outliner, Corkboard, Timeline.
- Global entities: Characters, Places, Atlas, Library, Ideas, Tags.
- Research workspace for imported reference files.
- Canvas workspace for visual plotting (node-based).
- Project trash + global trash with restore and permanent delete flows.
- Raven Dossier export modes (focused scene or full narrative).

Detailed feature breakdown: `document/FEATURES.md`

---

## Tech Stack

- Electron 28
- React 18
- Vite 5
- Zustand (state)
- TipTap (editor)
- ReactFlow (canvas)
- Vitest (unit tests)

---

## Getting Started

Prerequisites:
- Node.js 18+
- npm 9+

Install and run:

```bash
npm install
npm run dev
```

Quality gates:

```bash
npm run test
npm run build
```

Packaging:

```bash
npm run electron:build
```

---

## Project Layout

```text
RavenStudio/
├── electron/
│   ├── main.cjs
│   └── preload.cjs
├── src/
│   ├── App.jsx
│   ├── components/
│   ├── hooks/
│   ├── stores/
│   └── utils/
├── document/
│   ├── Readme.md
│   ├── FEATURES.md
│   ├── CHANGELOG.md
│   ├── REFACTOR_PLAN_V2.md
│   └── archive/
└── package.json
```

---

## Documentation Index

- Product readme: `document/Readme.md`
- Feature catalog: `document/FEATURES.md`
- Release history: `document/CHANGELOG.md`
- Refactor status: `document/REFACTOR_PLAN_V2.md`
- Historical docs archive: `document/archive/`

---

## Notes

- This repository currently uses `document/Readme.md` as the maintained project readme.
- If you need root-level README for Git hosting display, add a thin wrapper `README.md` that points here.
