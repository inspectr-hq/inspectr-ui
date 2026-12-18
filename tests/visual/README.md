# Migration regression checks

Phase 2 protects the original production React 18 components before Tremor replacement. The design prototype has separate tests; they do not replace these checks.

## Run the gate

Use Node 24 (CI), or Node 22.22.2 or newer on the 22.x line. Install lockfile dependencies with `npm ci` and the browser with `npx playwright install chromium`, then run:

```sh
npm run regression
```

This runs Node tests, Vitest component contracts, the package build, both Storybook builds, screenshots, image comparison, production browser interactions and owned-component keyboard/chart workflows. It does not stage, commit, use Git worktrees or change production styles.

Evidence is written to ignored `artifacts/regression/`: `results.json`, baseline/candidate captures and manifests, visual diffs and interaction reports. CI uploads this directory even on failure. `npm test` remains the Node suite; `npm run test:components` runs Vitest; `npm run test:all` runs both.

## Frozen visual reference

`baseline.json` records the source commit, fixed clock, story IDs, themes and viewports. The gate extracts that revision into a temporary directory, installs its locked dependencies and builds its Storybook. Reference and candidate render with the same current lockfile-pinned Chromium, OS, fonts, timezone, locale and real Monaco assets. Mac images are not compared with Linux images in CI.

Pin `sourceCommit` to a commit reachable from the remote default branch or a published tag. Squashing a pull request can make its original commits unavailable to CI even with full history enabled. The v2 reference uses the merged squash commit, whose production source and dependency manifests match the reviewed checkpoint.

The matrix contains 27 stories at 1440 x 900 and 390 x 844 in light/dark, plus a 1024 x 768 history case, a 1440 x 1024 MCP detail case and a lower-page Statistics case in both themes: 114 captures per build. Fixed-viewport screenshots avoid full-page capture resizing the responsive charts during their legend measurement. Each case uses a fresh browser context and storage, reduced motion and a fixed UTC clock. Unexpected external requests and page runtime errors fail the capture.

The React editor loader defaults to a CDN. The test adapter serves those requests from installed `monaco-editor/min` files without replacing the editor. JSON editor cases explicitly wait for syntax tokens, so loading or unhighlighted placeholders are not accepted. Browser checks need no live Inspectr backend or CDN.

One explicit fixture override, `stories/RulesApp.stories.jsx`, is shared with the reference. It corrects events/actions catalogue response envelopes so the original Rules editor works. No production component file is copied over the frozen source. Detail stories now manage their controlled tab state so Request, Response, MCP and Info can be exercised.

For a prebuilt reference, `npm run regression -- --reference-dir /absolute/path/to/storybook-static` skips reference extraction/install/build. This developer shortcut is recorded in the results; CI always builds the frozen revision itself. Do not use an unverified reference.

## Functional contracts

| Layer | Behaviors protected |
| --- | --- |
| Node | Sync/recovery, storage, namespacing, feature configuration, MCP detection, formatting; baseline manifest and comparator failure cases |
| Vitest | Pagination boundaries/metadata; row selection and isolated deletion; copy/replay choices and feature gates; menu Escape/focus; independent request sections; scoped filter resets; independent MCP Input/Output; SSE sorting, expansion and malformed data; exact copy and clipboard rejection; destructive scope, pending and error behavior |
| Existing Playwright | Rule creation surface; connectors create/edit/status; import/export success/failure; SSE; trace filtering and high-volume data; history-to-trace links; embedded themes; workspace modules; connection footer and authentication states |
| Owned UI Playwright | Controlled Select keyboard/escape/focus; tab state retention; chart tooltip formatting; bar-to-range callbacks; legend selection/reset; empty charts and accessible progress |
| Migration Playwright | Request/response switching and exact payload copy; MCP discovery alongside HTTP details; exact structured/content/raw MCP copy; rule edit/reorder/save/cancel; SSE navigation; pagination keyboard/boundaries; Guard/directive metadata; real panel resizing, persistence and reset; 200%-equivalent request-detail reflow |

Vitest uses real components and primitives. Its only UI boundary replacement is Monaco, which requires browser layout/workers and is exercised in Playwright. A ResizeObserver shim supports jsdom setup; jsdom tests do not establish real drag/resize behavior. Active MCP representation visibility is tested in the browser with actual Tailwind CSS.

## Reviewing visual changes

Differences above 0.1% of pixels, changed dimensions and missing candidates fail. Tooling tests deliberately change and remove an image to prove failures are detected. Inspect reference/candidate images and diffs. Never advance `sourceCommit` automatically because a redesign is intentional. Advance only to a committed, reviewed checkpoint after the migration stage is accepted; review `fixtureOverrides` separately.

Original screenshots document existing behavior and defects, not approval of every old screen. Protecting the original dark theme does not advance its deferred redesign. Backend end-to-end behavior, actual browser 200% zoom and every embedded host combination need separate acceptance. Add focused contracts when a component family exposes a concrete uncovered migration risk.

## Focused commands

Serve built Storybook with `node scripts/serve-storybook.mjs storybook-static 6106`; set `STORYBOOK_URL=http://127.0.0.1:6106` for browser scripts. `PLAYWRIGHT_CHANNEL=chrome` opts into installed Chrome for a browser-specific issue; CI uses bundled Chromium.

`npm run visual:capture -- OUTPUT` still supports arbitrary story filters, viewports, themes and full-page exports. `npm run visual:compare -- BASELINE CANDIDATE DIFFS` compares directories. The manifest-driven gate is the reproducible migration check. Stories outside the manifest can still have placeholder callbacks or live dependencies; a successful capture alone does not prove functionality.

## Phase 5 design-system review

`STORYBOOK_URL=http://127.0.0.1:6106 npm run test:design-system` checks the built foundation stories, font loading, contrast, keyboard/disclosure behavior, embedding, reduced motion, and responsive layouts. It writes screenshots and `design-system.json` to `artifacts/phase5/` (or `REGRESSION_OUTPUT`). Build and serve Storybook first.

The phase 5 shared typography and components intentionally differ from the frozen production baseline. That reference is retained for historical comparison; do not auto-approve its diffs. Run the functional/browser suites and packed consumer checks independently while the light-mode design is reviewed. Visual reference changes require explicit acceptance. The design-system report does not imply the old pixel gate or hosted CI passed.

## Phase 6 chart review

`STORYBOOK_URL=http://127.0.0.1:6106 npm run test:charts` checks official chart primitives and Inspectr adapters in the built Storybook. It verifies exact time-range callbacks, legend order/selection, persistent donut selection, keyboard inspection/selection, formatting, valid empty/sparse geometry, scoped embedded theme colors, responsive layout and five axe scan states. Reports and screenshots are written to `artifacts/phase6/` (or `REGRESSION_OUTPUT`).

After `npm run build`, run `REGRESSION_OUTPUT=artifacts/phase6 node tests/packaged-consumer.mjs` to verify real public Cartesian/donut charts in packed ESM/UMD consumers on React 18. Matching chart captures preserve the pre-upgrade source separately from the frozen global baseline. See [chart migration evidence](../../docs/design/2026-11-20-inspectr/chart-migration.md). The focused checks do not claim the original global pixel gate or hosted CI passed.
