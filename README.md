# Dio

A lightweight, browser-local daily planner and rich-text notebook. Dio brings tasks and notes together in a responsive interface without requiring an account or backend.

**[Try the live demo](https://diotodo.vercel.app)** · [Report a bug or suggest an improvement](https://github.com/ichekefaithie/diotodo/issues) · [Contributing](CONTRIBUTING.md)

## Features

- Daily task planning with a date strip, morning/afternoon/evening groups, and All, Done and Overdue filters.
- Quick-add task sheet, task editing and deletion, completion feedback and visit streaks.
- Searchable notes with autosave, rich text formatting, headings, lists, checklists and links.
- Light and dark themes, configurable week start and task display preferences.
- Mobile bottom navigation and desktop sidebar.

## Getting started

Use a current Node.js LTS release (Node 24 recommended) and npm.

```bash
git clone https://github.com/ichekefaithie/diotodo.git
cd diotodo
npm ci
npm run dev
```

Open the URL printed by Vite. No environment variables or external services are required.

```bash
npm run test
npm run lint
npm run build
npm run preview
```

Deploy the generated `dist/` directory to a static host.

## Implementation

| Area | Location |
| --- | --- |
| Application and interaction flows | `src/App.tsx` |
| Rich-text editing | `src/components/NoteEditor.tsx` |
| Browser persistence | `src/lib/storage.ts` |
| Date utilities | `src/lib/date.ts` |
| Interaction tests | `src/App.test.tsx` |

Built with React, TypeScript, Vite, TipTap, DM Sans, Vitest and Testing Library. The UI is based on the [Dio Figma flows](https://www.figma.com/design/H5Mqjm7IsqkMxHGkBBxCMG).

## Data and limitations

Tasks and notes are saved in browser localStorage under `dio.app.v1`. New users start with an empty planner. There is no account, cloud backup or cross-device sync. Clearing site data removes local entries. Avoid storing sensitive material in a shared browser.

## Contributing and licensing

Bug fixes, accessibility improvements, test coverage and clearer documentation are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

Original software is released under the [MIT License](LICENSE). Third-party libraries, fonts and assets retain their respective licenses; this grant does not extend to third-party materials or trademarks.
