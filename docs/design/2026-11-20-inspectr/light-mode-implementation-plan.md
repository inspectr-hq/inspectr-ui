# Light-mode refinement implementation plan

Approved: 21 November 2026. Design: [light-mode review](light-mode-review.md). Scope: isolated prototype only; keep the existing branch and all historical mocks. Do not stage or commit.

## Tasks

1. Preserve the fresh review screenshots and run existing workflow checks before edits.
2. Add self-hosted IBM Plex Sans (400/500/600/700) and JetBrains Mono. Route existing typography through theme variables so dark mode retains its current fonts pending alignment.
3. Update owned shadcn Badge variants with semantic protocol, category, stream and authentication tokens. Compose library icons with the existing badge actions and retain their accessible names.
4. Add light-scoped table-heading surfaces, neutral method/section emphasis, 28px quiet pagination and one bordered payload disclosure group. Preserve 36px rows, footer placement and independently expanded sections. Keep touch controls at least their existing size.
5. Verify default/expanded light screens, both operation presentations, HTTP/MCP/SSE/trace and narrow layouts. Check actual font loading, clipping, text contrast, workflow behavior and the prototype build. Use the existing Playwright suites and fresh before/after screenshots rather than implementation-mirroring tests.
6. Record the implemented measurements and any limits. Light-mode visual acceptance remains with the user. Dark-mode alignment is a later stage.

## Files

Prototype `package.json` and lockfile; `src/styles.css`; owned `src/components/ui/badge.jsx`; `src/components/OperationInspector.jsx`; QA artifacts and design documentation. Production dependencies and source remain unchanged.

## Validation commands

Run from the prototype: `node tests/interactions.mjs`, `node tests/accessibility.mjs`, `npm run format:check`, `npm run build`. Capture the same 1486 by 1058 default and expanded light states as the review, plus 1280, 1024 and narrow widths. Inspect screenshots before handoff. Preserve all original mocks and review baselines.

Suggested checkpoint after review: `feat(prototype): refine light-mode hierarchy and typography`.
