<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="src/assets/logo-dark.svg" />
  <img src="src/assets/logo-light.svg" alt="Notekeeper" height="56" />
</picture>

**A fast, offline-first note-taking app that keeps your notes organized in
notebooks — right in your browser.**

[![License: MIT](https://img.shields.io/badge/license-MIT-orange.svg)](./LICENSE)
![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-PWA-646cff?logo=vite&logoColor=white)

<!-- Live demo: add a link here once the app is deployed, e.g. [Live demo](https://…) -->

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/dark.png" />
  <img src="docs/screenshots/light.png" alt="Notekeeper showing the Work notebook with a Markdown checklist open in the split editor" />
</picture>

</div>

## What is Notekeeper?

Notekeeper is a note-taking app that runs entirely in your browser. You group
notes into **notebooks**, write them in **Markdown**, tag them, and find
anything instantly with full-text search.

There is **no account, no server, and no sign-up**: your notes are saved on
your own device, and the app keeps working with no internet connection. You
can install it like a native app on desktop or mobile, and export a backup
whenever you like.

It started as a vanilla HTML/CSS/JavaScript project and has been rebuilt as a
modern React + TypeScript + Vite progressive web app (PWA).

### Highlights

- 📒 **Notebooks, tags, and smart views** — All notes, Recent, Pinned,
  Favorites, Archive, and Trash.
- ✍️ **Markdown editor** — live preview, task lists, tables, and code
  highlighting.
- 🔎 **Command palette** — fuzzy search across every notebook plus quick actions.
- 📴 **Works offline** — installable PWA; your data never leaves the browser.
- 🌗 **Light & dark themes** — plus accent color, font size, density, and
  high-contrast options.
- 🌍 **English, French, and Arabic** — with full right-to-left support.
- ⌨️ **Keyboard-first** — customizable shortcuts and an in-app cheat sheet.
- 💾 **Export & import** — JSON or Markdown backups of everything, a notebook,
  or a single note.

## Quick start

**Prerequisites:** [Node.js](https://nodejs.org) 22+ (see `.nvmrc`) and
[pnpm](https://pnpm.io). The project enforces pnpm — other package managers are
blocked at install time. If you don't have pnpm yet, run `corepack enable`.

```bash
git clone https://github.com/billalben/notekeeper-rc.git
cd notekeeper-rc
pnpm install
pnpm dev
```

Then open <http://localhost:5173>. A short guided tour runs on first launch.

To try the production build (including offline support):

```bash
pnpm build
pnpm preview
```

## How to use it

1. **Create a notebook** with the **+** next to _Notebooks_ in the sidebar.
2. **Add a note** with **New note** (or the shortcut shown on the button).
   Write in Markdown and switch between **Edit** and **Preview**.
3. **Tag it** — type tags in the tag field; click a tag above the note list to
   filter by it.
4. **Find anything** — open the command palette from the header search to
   search every note or run actions like _New notebook_ or _Export backup_.
5. **Make it yours** — open **Settings** to change the theme, language, editor
   layout (modal, full screen, or split view), and shortcuts.
6. **Keep it safe** — export a backup from **Settings → Data**, and install the
   app from your browser's address bar to use it offline.

## Available scripts

| Command                    | What it does                                       |
| -------------------------- | -------------------------------------------------- |
| `pnpm dev`                 | Start the dev server at <http://localhost:5173>    |
| `pnpm build`               | Type-check (`tsc -b`) and build for production     |
| `pnpm preview`             | Preview the production build locally               |
| `pnpm lint`                | Lint with oxlint                                   |
| `pnpm typecheck`           | Type-check without building                        |
| `pnpm test`                | Run Vitest in watch mode                           |
| `pnpm test:run`            | Run the test suite once                            |
| `pnpm test:coverage`       | Run the suite with a coverage report               |
| `pnpm test:ui`             | Open the interactive Vitest dashboard              |
| `pnpm format`              | Format the repo with Prettier                      |
| `pnpm format:check`        | Check formatting without writing                   |
| `pnpm arch:check`          | Enforce the `app` → `features` → `shared` layering |
| `pnpm knip`                | Find unused files, exports, and dependencies       |
| `pnpm generate:pwa-assets` | Regenerate PWA icons from `public/favicon.svg`     |

A Husky pre-commit hook runs Prettier and oxlint on staged files via
lint-staged. See [CONTRIBUTING.md](./CONTRIBUTING.md) for the full workflow.

## Features

### Organizing

- **Notebooks** — create, rename, pin, reorder, and delete notebooks to group
  your notes. Deleted notebooks go to the trash and can be restored.
- **Notes** — create, read, update, and delete notes. Pin, favorite, archive,
  reorder within a notebook, or move a note to another notebook (with undo).
- **Tags** — tag notes inline, with suggestions and usage counts, and filter
  the note list by one or more tags.
- **Trash** — soft-delete notes and notebooks, restore them, or empty the
  trash. Items are auto-purged after a configurable retention window
  (7 / 30 / 90 days or forever).
- **Smart views** — All notes, Recent, Pinned, Favorites, and Archive.

### Writing & finding

- **Markdown editor** — GitHub-flavored Markdown with a live preview, plus
  sanitized syntax highlighting.
- **Editor presentations** — open notes in a modal, full screen, or a
  resizable split pane beside the list. Autosave and a word count are
  available as options.
- **Command palette** — fuzzy full-text search across every notebook and
  quick actions like new notebook, theme toggle, and backup export.
- **Statistics** — per-notebook and tag-level insights into your notes.
- **Export & import** — download everything, a single notebook, or one note as
  JSON or Markdown. Restore a full JSON backup from Settings → Data; imported
  notebooks are added alongside your existing ones.

### Making it yours

- **Light & dark theme** — follows your system preference by default, can be
  toggled manually, and is applied before first paint to avoid a flash.
- **Appearance** — accent color, font scale, density, corner radius, and a
  high-contrast mode.
- **Languages** — English, French, and Arabic, including full RTL support.
- **Keyboard shortcuts** — fully customizable bindings with an in-app cheat
  sheet.
- **Onboarding tour** — a guided walkthrough that covers the smart views,
  notebooks, note cards, tags, the Markdown editor, search, theme, shortcuts,
  and settings. It runs once on first launch, skips steps that need data you
  don't have yet, and can be replayed from Settings → About.
- **Notifications** — configure toast position, duration, and stacking.
- **Responsive** — a collapsible sidebar for small screens and a static,
  resizable one for larger displays.

### Platform

- **Installable & offline** — a PWA you can install with its own icon; the app
  shell and fonts are cached so it loads and works without a connection, and
  new versions surface as an in-app notification.
- **Share target & shortcuts** — share text or links from other apps into a
  prefilled note (Android/ChromeOS), and long-press the installed icon for
  **New note** or **Search**.
- **Persistent storage** — ask the browser to protect local data from eviction,
  from a one-time prompt or Settings → Data.
- **Deep links** — browser-path routing keeps the current view, notebook, note,
  tag filters, and open overlay in the URL, and legacy `#/...` links redirect
  automatically.

## Tech stack

| Layer            | Choice                                                                                                |
| ---------------- | ----------------------------------------------------------------------------------------------------- |
| UI               | [React 19](https://react.dev)                                                                         |
| Routing          | [React Router](https://reactrouter.com) (data mode)                                                   |
| Language         | [TypeScript](https://www.typescriptlang.org)                                                          |
| Build tool       | [Vite](https://vite.dev)                                                                              |
| State            | [Zustand](https://zustand.docs.pmnd.rs) (with `persist`)                                              |
| Markdown         | [react-markdown](https://github.com/remarkjs/react-markdown) + remark-gfm, rehype-sanitize, lowlight  |
| Search           | [Fuse.js](https://www.fusejs.io)                                                                      |
| i18n             | [i18next](https://www.i18next.com) + react-i18next                                                    |
| Shortcuts        | [react-hotkeys-hook](https://github.com/JohannesKlauss/react-hotkeys-hook)                            |
| Onboarding       | [react-joyride](https://react-joyride.com)                                                            |
| PWA              | [vite-plugin-pwa](https://vite-pwa-org.netlify.app) (Workbox)                                         |
| Testing          | [Vitest](https://vitest.dev) + jsdom                                                                  |
| Linting          | [oxlint](https://oxc.rs)                                                                              |
| Formatting       | [Prettier](https://prettier.io)                                                                       |
| Dead-code checks | [knip](https://knip.dev)                                                                              |
| Git hooks        | [Husky](https://typicode.github.io/husky) + [lint-staged](https://github.com/lint-staged/lint-staged) |
| Package manager  | [pnpm](https://pnpm.io)                                                                               |

## Project structure

```text
├── index.html                  # App shell, fonts, and theme-bootstrap placeholder
├── public/                     # Static assets (favicon, PWA icons)
├── docs/screenshots/           # Images used in this README
├── src/
│   ├── app/                    # App shell + infrastructure
│   │   ├── hooks/              # App-level effects (appearance, language, actions, session)
│   │   ├── router/             # React Router tree, guards, route-derived state
│   │   ├── i18n/               # i18next setup + en/fr/ar resources
│   │   ├── App.tsx             # Root composition
│   │   ├── MainPanel.tsx       # View switcher (notes/recent/pinned/favorites/stats/trash)
│   │   ├── WorkspaceModals.tsx # Dialog/overlay stack
│   │   ├── SplitEditorPane.tsx # Split-view editor pane
│   │   ├── Header.tsx          # Top bar (greeting, search, settings, theme)
│   │   ├── main.tsx            # React entry point
│   │   ├── launchIntent.ts     # Captures share/shortcut params before render
│   │   ├── themeBootstrap.ts   # Pre-paint theme/appearance setup (inlined at build)
│   │   └── pwa.ts              # Service-worker registration + update toasts
│   ├── features/               # Feature slices (UI + feature-only logic)
│   │   ├── notes/              # Note list, card, editor, tags, toolbar
│   │   ├── notebooks/          # Sidebar + notebook navigation
│   │   ├── tags/               # Tag filter bar
│   │   ├── search/             # Note search + Fuse index
│   │   ├── commands/           # Command palette + action registry
│   │   ├── statistics/         # Statistics view, cards, stats math
│   │   ├── trash/              # Trash view
│   │   ├── archive/            # Archive view + archived note preview
│   │   ├── shortcuts/          # Shortcut help + hotkey binding
│   │   └── settings/           # Settings modal and its sections
│   ├── shared/                 # Cross-cutting code (no feature imports)
│   │   ├── ui/                 # Design-system primitives (Button, IconButton, …)
│   │   ├── hooks/              # Reusable React hooks
│   │   ├── lib/                # Pure helpers (notes, tags, search, export, …)
│   │   ├── markdown/           # Markdown renderer + highlight subset
│   │   ├── stores/             # Zustand stores + settings schema/persistence
│   │   └── types/              # Shared domain types
│   ├── assets/                 # Light/dark logos
│   └── styles/                 # Global CSS, split by concern
├── tests/                      # Vitest suite (mirrors src/)
├── vite/                       # Build plugins (inlines the theme bootstrap)
├── pwa-assets.config.ts
└── vite.config.ts
```

Imports use the `@/*` alias for `src/*`. Dependency direction is one-way:
`app` → `features` → `shared`; `shared` never imports from `features` or `app`.

## Data & storage

Everything is stored locally in the browser — there is no backend. Three
`localStorage` keys are used:

| Key            | Contents                                                                | Version |
| -------------- | ----------------------------------------------------------------------- | ------- |
| `noteKeeperDB` | Notebooks, notes, the tag registry, and the active notebook (`persist`) | 7       |
| `settings`     | Editor, appearance, trash, toast, sidebar, and shortcut preferences     | 20      |
| `theme`        | The last chosen theme (`"light"` or `"dark"`)                           | —       |

Because data lives in your browser, clearing site data removes your notes —
export a backup from **Settings → Data** to keep a copy.

The app can ask the browser to mark this origin's storage as persistent
(`navigator.storage.persist()`), either from the one-time reminder or from
Settings → Data. Browsers may grant or deny the request without prompting; an
installed PWA is more likely to be approved. Persistent storage reduces the
chance that the browser evicts notes under storage pressure.

The legacy vanilla app stored `{ notebooks: [...] }` directly under
`noteKeeperDB`; it is converted to Zustand's `{ state, version }` shape
automatically on first load so existing notes are preserved. Backward
compatibility for older schemas is handled by versioned migrations in
`src/shared/stores/useNoteStore.ts` and `src/shared/stores/useSettingsStore.ts`.

Persisted theme, language, motion, and appearance preferences are applied to the
document root before first paint by `src/app/themeBootstrap.ts`. A Vite plugin
(`vite/themeBootstrapPlugin.ts`) bundles that module to an inline, render-blocking
script in place of the placeholder comment in `index.html`, so there is no flash
of the wrong theme and no extra request. `useDocumentAppearance` and
`useLanguage` re-sync the same attributes once React has hydrated.

## Routing

Navigation uses React Router browser paths, so every view is linkable and
bookmarkable. The route tree lives in `src/app/router/routes.tsx`, guards and
canonical redirects in `src/app/router/guards.tsx`, and the URL builders in
`src/shared/lib/workspacePaths.ts`.

```text
/all  /recent  /pinned  /favorites  /stats  /trash  /archive
/notebooks/:notebookId
<base>/note/new
<base>/note/:noteId
<base>/note/:noteId/settings/:section
<base>/note/:noteId/search
<base>/note/:noteId/shortcuts
<base>/settings/:section
<base>/search
<base>/shortcuts
```

`<base>` is any top-level view or notebook, so a note or overlay can stay open
while switching views. Tag filters use repeatable query parameters
(`?tag=work&tag=personal`) and are shared by every view. Root links
(`/note/:id`, `/settings/:section`, `/search`, `/shortcuts`) canonicalize onto
`/all`, unknown paths redirect to `/all`, and legacy `#/...` URLs are rewritten
to their path form at startup.

## Deployment

Notekeeper builds to a static single-page app in `dist/` (`pnpm build`), so it
can be hosted on any static host. `vercel.json` rewrites every path to
`index.html` so deep links survive a reload; other hosts need an equivalent
SPA fallback rule.

## Contributing

Issues and pull requests are welcome. Please read
[CONTRIBUTING.md](./CONTRIBUTING.md) for the local workflow and the checks a
change should pass.

## License

Licensed under the [MIT License](./LICENSE).
