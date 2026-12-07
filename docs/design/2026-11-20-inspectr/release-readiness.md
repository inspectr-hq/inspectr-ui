# Release hardening and foundation consolidation

Started 6 December 2026 after the user approved the reviewed sequence. Work remains local; hosted CI requires a push. No commits or releases are created by this task.

## Review findings and sequence

1. Preserve the effective owning theme in portalled filters, nested value pickers and configuration dialogs, including local embedded overrides and direct custom properties. Use accessible disclosure names in metadata interaction checks.
2. Retain the original Tremor visual manifest and establish a separate pinned Signal Workbench reference with reviewed differences.
3. Run unit/component, package, screenshot and browser workflow checks.
4. Consolidate header normalization, Monaco base setup and authored theme palettes separately, preserving each viewer's state, sizing and controls.

Disclosure consolidation is deferred. Its reset and mounted-content contracts differ across consumers.

## Visual baseline policy

`tests/visual/baseline.json` selects redesigned source revision `2666a56d2c5fc6cd3c8eef1a18ec4e4ee4d9a2ad`. `tests/visual/historical-baseline.json` retains the original Tremor revision and scenario matrix unchanged. The new matrix retains the original states and adds the default Workspace and dedicated dark History, Trace and SSE states.

The `light` and `dark` filename suffixes describe the emulated OS preference. Stories that explicitly select a theme keep that mode; dedicated dark stories provide explicit dark-workflow coverage. Reference and candidate are rendered on the same platform with fixed clock, data, browser, viewport and offline assets. Generated images are evidence under `artifacts/release-hardening/`, not silently accepted replacements for the pinned source.

Use `npm run regression` for the current gate. To inspect the historical migration separately, set `VISUAL_BASELINE_MANIFEST=tests/visual/historical-baseline.json`. An intentional redesign will differ from that historical UI. Keep those comparisons for review rather than weakening the current screenshot threshold.

The gate can use `--reference-dir` for an already built reference. For this local run, the reference was extracted with `git archive` from the exact pinned revision. Its lockfile was verified byte-for-byte before reusing local installed dependencies. CI performs an isolated install from that revision. No worktree was created.

## Verification evidence

Complete locally. The final gate passed, with reports and captures in `artifacts/release-hardening/final/`. Both reference and candidate captured 130 states without capture/runtime errors; all 130 screenshot comparisons passed the unchanged threshold. All 69 Node tests, 185 component tests, library and Storybook builds, packaged ESM/UMD consumers, production workflows, nine migration scenarios and owned UI keyboard/chart checks passed. The packaged-consumer assertion now measures the visible KPI card rather than its transparent parent. The historical matrix and source remain available for comparison.

## Shared inspection foundations

Header normalization now lives in `src/utils/normalizeHeaders.js`, shared by request, response and trace inspection. Repeated headers and captured arrays, zero and null values are preserved. Null or malformed array entries no longer crash the request/response path.

`MonacoViewer` owns font defaults, theme registration and owning-theme selection. The inspection profile supplies shared read-only defaults. MCP keeps its wrapping, folding and padding overrides; SSE and HTTP retain their existing height calculations and state. The resource profile preserves its existing editable/minimap defaults. `PayloadViewer` still owns the internal Monaco/Code Block experiment.

The authored light and dark palette maps live in `src/styles/theme-palettes.json`. `npm run tokens:generate` produces the selector blocks in `theme-palettes.css`. `npm run tokens:check` and the build hooks reject stale generated CSS. This keeps all 77 light roles and 75 dark overrides identical to the pinned reference while defining each palette once. The repeated selector output is generated to preserve browser support, explicit-theme precedence and OS fallback without introducing a CSS engine change.

## Review and handoff

The latest comparison Storybook is refreshed at port 6206. `artifacts/release-hardening/final/review.html` provides a searchable side-by-side image gallery; `results.json` records the complete gate. Current code was also reviewed in the embedded browser for custom drawer/picker colors, light MCP payload syntax and dark trace composition. No new design direction or disclosure behavior was introduced.

The baseline's technical acceptance protects the implemented redesign from accidental changes. It does not replace the user's final product/design acceptance. Hosted Linux CI still requires a user push. The original prototype, old Storybook, concept screenshots and historical manifest remain available.

Suggested review checkpoints: `fix(ui): preserve embedded overlay themes`, `test(ui): establish redesign regression baseline`, and `refactor(ui): share inspection foundations`. No commits were created or staged by this task.

## CI repair, 7 December 2026

GitHub Actions run 47682076926 stopped in the component suite with six failures after further UI refinements. The tests still expected counted accessible header names, a copy-action menu and native rule selects. They now exercise the intended plain Headers label while checking its visible count, separate copy buttons, and Radix options. The import-failure browser check also accounts for its fixture status being outside the modal: it verifies the callback result, keeps the failed dialog open and confirms the status after cancellation. No production files were changed.

The user confirmed that the latest UI is the intended state. The visual reference now pins committed revision `5e23f7b06e2ec821cc3a8b103f2170ebf33a9dce`. An independently archived and built copy of that revision matches all 130 current captures at the unchanged threshold. Against the previous redesign reference, 66 states differ after the intended control and chart refinements. The original historical manifest remains unchanged, and the previous redesign revision remains in Git history.

Fresh local verification passed 69 unit tests, 187 component tests, library and Storybook builds, ESM/UMD packaged consumers, nine migration scenarios, existing workflows, owned UI keyboard/chart checks and the payload-viewer browser suite. The regression layers were run independently, using matching installed dependencies for the archived reference build; hosted CI performs its own isolated install. Evidence is under `artifacts/ci-repair/`. A new hosted run is still needed after the changes are committed and pushed.

Suggested checkpoint: `test: align regression gate with current UI`.
