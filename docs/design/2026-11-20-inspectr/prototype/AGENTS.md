# Prototype Instructions

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

## Inspectr prototype decisions

- The selected visual source is Signal footer V7, with matching light and dark modes.
- Keep operations left and selected details right; no permanent application navigation sidebar.
- Keep direct top links split between Request History/Insights/Statistics/Rules and Usage/Settings.
- Keep icon-only Filter, Sync and Delete beside Search. Preserve per-row deletion and panel resizing.
- Table is the proposed default, with one-line rows and headers. List provides two-line rows. Place the icon-only Table/List choice in the bottom pagination footer. Do not show Page 1 of 1.
- Use independently expandable Query/Headers/Body sections. Opening or closing one must not toggle any other section; any combination may stay open. This supersedes the earlier single-open preference. Keep compact detail actions, conditional badges, metadata and trace access.
- Preserve all earlier mock images. Keep production source and dependencies untouched during this prototype phase.

- Density feedback: keep a compact desktop workbench. Target 13px chrome/code, 14px tabs/sections, 16px operation identity, a 48px top bar, 32px controls, 36px table rows, 40px detail tabs and 16px pane gutters. Keep two panes above 900px where usable; retain all actions and keyboard access.

- Footer refinement: remove the Operations panel width button and preset menu. Keep drag/keyboard resizing and double-click reset. Place the icon-only query-display toggle beside Table/List in the bottom footer. Show per-row delete only while the row is hovered or has keyboard-visible focus; retain accessible deletion on devices without hover.

- Preserve the original centered YYYY-MM-DD day marker with thin dividers between date groups in both Table and List. Show the current day context at the start of each page, keep counts/pagination based on operations, and keep request metadata dates consistent with their group.

- Show the operation count only in the pagination footer. Do not restore the duplicate top count or reserve an empty band for it. Keep Clear filters available when filters/search are active.

- Light-mode polish approved on 21 November 2026: IBM Plex Sans UI with JetBrains Mono code, semibold table headings on a neutral band, quieter 28px desktop pagination, colored protocol/authentication badges, and one bordered group for independently expandable payload sections. Preserve compact density. Establish the light design first; defer dark-mode alignment until user acceptance. The approved light-mode review supersedes the historical V7 image for these details.

- Follow-up light-mode feedback: keep the approved fonts. Operation rows, heading bands and separators should reach the panel edges instead of floating between white side gutters. Keep padding inside toolbar/cells/footer. Restore recognizable HTTP method colors (GET blue, POST teal, PATCH orange, DELETE red) and blue request paths; the earlier neutralization of methods is superseded.
