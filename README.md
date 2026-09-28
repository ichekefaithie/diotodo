# Dio

A responsive daily task and note app based on the [Dio Figma flows](https://www.figma.com/design/H5Mqjm7IsqkMxHGkBBxCMG). Built with React, TypeScript, Vite, DM Sans, and TipTap.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. For a production build, run `npm run build` and serve `dist/` as a static site.

## Checks

```bash
npm run test
npm run lint
npm run build
```

## Current behavior

- Today, date strip, task groups, All/Done/Overdue filters, completion streak, and task add/edit/delete.
- A quick task sheet with due date and morning/afternoon/evening choices.
- Full page notes with title, creation date, search, editing, deletion, and rich text tools for headings, bold, italic, underline, lists, checklists, and links.
- Dark and light themes, with the sun/moon control beside the streak and the same preference in Settings.
- Mobile bottom navigation and a desktop sidebar with the Dio mark.

Data is stored in this browser's `localStorage` under `dio.app.v1`. The first visit includes sample tasks and notes to show the designed states. There is no account or cross-device sync yet. Clearing site data removes local entries.

## Repository handoff

The code is ready for the private GitHub repository URL when provided. There are no required environment variables for this version.
