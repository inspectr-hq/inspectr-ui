# Staged migration and prototype validation

Status, 2026-11-27: Phase 1 established the Signal Workbench direction and isolated prototype; the main trace view is provisionally accepted and request-variant review continues. Phase 2 is implemented and verified locally, with CI configured. Phase 3 is complete locally: owned shadcn/Radix components and direct Recharts compositions replace Tremor. Phase 4 is complete locally: Tailwind 4.3.5, shadcn tooling metadata and compatibility utilities pass all 14 regression checks, including 114 unchanged visual comparisons. Phases 5/6 remain pending. The hosted CI run awaits a push.

Component-library decision: replace `@tremor/react` with shadcn/ui as Inspectr's standard component library. shadcn components will be maintained as owned source under `src/components/ui/`, styled with Inspectr's semantic tokens. Protocol-specific viewers and the trace timeline compose this foundation. The primitive base and compatible dependency versions remain implementation decisions; the move to shadcn/ui is confirmed.

## Phase gates

| Phase | Work | Status | Result and exit gate |
| --- | --- | --- | --- |
| 1 | UI audit, visual directions, architecture and prototype | Direction established; final variant review remains | Selected direction and representative workflows reviewed |
| 2 | Storybook, component and browser baselines | Complete locally; CI configured, hosted run pending push | Reproducible visual and functional regression gate |
| 3 | Replace Tremor with shadcn/ui and chart adapters | Complete locally; regression gate passed | No Tremor dependency/imports/styles; behavior and APIs preserved on Tailwind 3 |
| 4 | Upgrade Tailwind to v4 | In progress | Equivalent visuals/behavior, browser support and packaged consumers verified |
| 5 | Implement the approved design system | Prototype proven; production pending | Tokens, typography, spacing, variants and accessibility accepted in Storybook |
| 6 | Redesign screens incrementally | Prototype only; production pending | Cohesive workflows, reviewed screenshots and passing regressions |

Keep each gate separately reviewable. Do not combine the CSS engine upgrade, dependency replacement, new token values and page composition changes into a single unreviewable diff.

## Phase 1: selection and isolated prototype

Current deliverables are the screenshot audit, preserved concept images, architecture and this strategy. The user prefers Signal Workbench with the cobalt dark/light pair, operations on the left and details on the right for quick navigation. Keep the direct top-level navigation links; the module-dropdown proposal is superseded. Correct the omissions listed in [functional parity](functional-parity.md) before accepting the visual references as a complete workflow design. All earlier sketches remain available for inspiration.

After selection, use the exact chosen image as the visual target. Build the prototype outside production source, in a clearly isolated design/prototype directory or separate temporary project. No production dependency changes, exports or routing replacements. Do not publish it unless requested.

Use realistic synthetic fixtures modeled on existing stories. The initial prototype should prove:

1. Select HTTP, webhook, failed and MCP operations; show the correct details.
2. Search/filter the traffic and reset filters; preserve selection appropriately.
3. Switch request/response and headers/body/parameters; scroll long payloads without moving the whole page horizontally.
4. Copy cURL and body content; expose visible completion feedback.
5. Simulate replay to supported targets, including pending, success, failure and unavailable-target states. No live network replay.
6. Change recording state independently from connection state; simulated arrival must not steal selection or keyboard focus.
7. Use the direct top-level links and an existing mock-configuration/rule surface to prove that navigation is discoverable; do not reintroduce the rejected desktop module dropdown.
8. Resize or collapse panes as the selected composition requires; use a usable list/detail flow on narrow widths.
9. Toggle light/dark themes and reduced-motion behavior; operate essential actions by keyboard.

Also exercise every restored control in the functional parity matrix: list Sync versus selected-operation Refresh, Delete all versus filtered deletion, per-row deletion, bottom pagination, query-parameter visibility, resizing/reset and non-drag alternatives, summary collapse/expand, export/copy/replay variants, conditional badges, full timestamp/size/proxy information and byte breakdowns. Prototype execution remains local and simulated. No live deletion or replay is authorized by these checks.

Use desktop as the primary product surface. The narrow view is a usability constraint, not a mandate to recreate every advanced editor as a phone application.

### Required protocol and trace coverage

The three current concept images demonstrate ordinary HTTP details only. They do not visually validate MCP, SSE or trace inspection. The user explicitly identified these as essential on 20 November 2026. Extend the selected direction to these representative states before treating phase 1 as approved for production implementation.

| Scenario | Prototype and design acceptance |
| --- | --- |
| HTTP/webhook operation | Request/response, headers, parameters, content preview, copy and supported replay actions |
| MCP tool call | Arguments and structured/content/raw results, alongside underlying request/response |
| MCP discovery/session | Existing tools/list, prompt/resource and initialization displays retain their distinct information needs |
| SSE response | Event sequence and per-frame expansion, source view, single JSON frame and malformed/raw cases |
| Combined capabilities | MCP over an SSE response and trace-linked operations are not forced into exclusive categories |
| Correlated trace | Visible timeline, timing, filters, selected step details and return to the originating request |
| MCP trace | Existing initialize, tools/list and tools/call sequence; selecting each step changes the appropriate details |
| High-volume trace | Existing 75-operation fixture remains navigable, with readable selection and stable detail loading |
| Rapid mixed-operation switching | No stale payload, invalid MCP/Info tab, lost list position or focus stealing when moving among HTTP, MCP and SSE operations |

Compare matching MCP, SSE and trace visual references with the corresponding rendered prototype states, not only the original HTTP mock. Use their existing Storybook fixtures as source material. Record any missing combined-capability fixture as a coverage gap rather than implying that it was tested.

### Compare the prototype with the selected visual design

Preserve the original chosen mock without alteration. Capture the rendered prototype using the same viewport, selection, tabs, scroll position and menu state. The generated source may have a slightly different intrinsic image resolution; compare its aspect ratio deliberately and document any resampling or viewport adjustment.

Put the reference and rendered capture in the same comparison view. A screenshot of only the new prototype is not a fidelity check. Review:

| Area | Acceptance question |
| --- | --- |
| Composition | Does Request History receive the intended width without a permanent module sidebar? |
| Identity and action hierarchy | Does the endpoint lead, with correct status, timing and replay target? |
| Payload area | Are pane proportions, code start position, line height and readable density faithful? |
| Typography | Are the selected font families actually loaded, with matching weight and scale? |
| Surfaces and color | Do canvas, panel, selection, status and focus treatments match the direction? |
| Spacing and controls | Are repeated gaps, heights, alignment and radii consistent? |
| Behavior | Are the core visible controls functional and their feedback accurate? |
| Accessibility | Can the workflow be completed by keyboard, with visible focus and meaningful labels? |
| Responsive behavior | Are long paths, payloads and toolbars usable at 390px and intermediate container widths? |

Fix visible discrepancies, recapture and compare again. Report deviations explicitly, especially corrections to generated text, contrast or impossible layouts. Concept imagery cannot prove accessibility or production readiness. The later prototype comparison should not claim exact pixel parity from an image generated at a different resolution.

## Phase 2: regression protection already has a foundation

Verified, 2026-11-27: `npm run regression` passes 44 Node tests, 33 Vitest/Testing Library component contracts, the package build, both Storybook builds, 114 visual comparisons, the existing production workflows and nine migration interaction scenarios. The offline adapter uses real installed Monaco assets. Fixed viewport captures and explicit JSON token readiness avoid chart/editor capture races. CI runs the gate and uploads evidence. See [commands, coverage and baseline review rules](../../../tests/visual/README.md). The first hosted CI run awaits a user push; no production components or styles were changed.

At the initial design audit, the checkout already included Storybook 10.6.7, HTTP/webhook/MCP/trace/rule/analytics fixtures, screen states and Playwright scripts. Those historical records were context; the verification above is the new phase 2 evidence.

Start by freezing a baseline at the actual implementation starting commit, using the existing scripts and clock. Reuse existing coverage before adding new tooling. The visual README still warns that some stories use live API calls; reconcile that warning against the current fixture-backed stories so the manifest is explicit rather than relying on either document alone.

Minimum matrix: 1440 x 900 and the 1440 x 1024 concept viewport, 390 x 844, light/dark, reduced motion, fixed time, pinned browser/OS/fonts. Add intermediate-width and 200% zoom checks where the split layout changes. Use container-width cases for embedded mode.

Include populated, empty, loading, error, long-body/long-URL, 100-operation workspace, 75-operation trace, MCP trace, mock configuration, connectors, imports/exports, authentication guard and disconnected/reconnecting states where stories support them. Add focused missing cases; do not rewrite all existing stories.

The existing visual comparison flags differences beyond its configured threshold. Review actual diffs, dimension changes and missing images. Never auto-accept screenshots just because the redesign is intentional. Keep functional baselines separate from approved visual changes.

Core interactions: selection, filtering and pagination; copy and replay target; recording/connection state; trace links; rule create/edit/reorder/save/cancel; error recovery; dialog focus and Escape; keyboard access; embedded feature gating and per-instance themes. Mock callbacks must prove state transitions, not only that a screenshot renders.

## Phase 3: replace Tremor with shadcn/ui before the CSS engine

Inventory imported symbols and their call-site behavior across the 45 source files with Tremor imports. Map each to an owned shadcn/ui component or an Inspectr composition of shadcn components. Migrate by component family, keeping current appearance initially. Do not copy an unadapted Tailwind v4-only shadcn preset into the current Tailwind 3 pipeline.

Establish shadcn configuration and import paths within the existing library, without scaffolding a replacement application. Create temporary Tailwind 3-compatible styles for the owned shadcn components, with the intended semantic API. Migrate buttons, fields, badges and overlays, then layout/table components, then charts. Use shadcn Chart compositions with a directly declared Recharts dependency for the existing chart types; check compatible versions and supported React peers before installation. Do not rely on a transitive copy formerly supplied by Tremor.

| Tremor family | Target foundation |
| --- | --- |
| Buttons and badges | shadcn Button and Badge with Inspectr variants |
| Text inputs, selects and switches | shadcn field and input components with consistent validation |
| Menus, tabs and dialogs | shadcn interaction components using the selected primitive base |
| Cards and tables | shadcn Card and Table where appropriate; flat sections for continuous workspaces |
| Area, line, bar and donut charts | shadcn Chart compositions with Recharts and preserved data adapters |
| KPI and ranked endpoint displays | Inspectr compositions using shadcn components and shared tokens |

Keep wrappers around chart data transforms, legends, tooltips, empty/loading behavior and comparison logic. Keep Monaco and its worker configuration. Convert Headless UI interactions through the chosen primitive stack by feature rather than changing every focus and portal behavior at once.

Exit: remove `@tremor/react` from the manifest and lockfile, all Tremor imports, Tremor-specific content scanning, and obsolete Tremor theme utilities. shadcn/ui must be the common foundation across HTTP, MCP, SSE, trace, rules, settings and analytics views. Old stories retain equivalent behavior, public imports and CSS entry points still work, the library builds in ESM and UMD, and peer React stays external. Check bundle/package output and at least one consuming application. Remove temporary compatibility code as it becomes unnecessary.

Suggested checkpoints: `refactor(ui): establish shadcn component foundation`, then `refactor(ui): replace Tremor with shadcn`.

## Phase 4: Tailwind v4

The repository migrated from Tailwind 3.4.19 to Tailwind 4.3.5 with CSS-first theme/source configuration and the official Vite integration. `@tailwindcss/forms` remains supported; obsolete PostCSS wiring and the JavaScript Tailwind configuration were removed.

Once Tremor is removed, migrate the existing global CSS and Vite pipeline deliberately. Select one supported Tailwind v4 build integration, remove obsolete PostCSS wiring only after confirming it is unused, map theme utilities with CSS variables, replace dynamic class construction with explicit variant maps or explicit v4 source inclusions, and review renamed/removed utilities, border/ring defaults and Preflight changes.

Tailwind v4 has a newer browser floor; check the official upgrade guide against Inspectr's actual consumers and embedded hosts before committing to that contract. Do not assume all consumers can upgrade just because local Chrome can render it.

Test generated library CSS, host-page Preflight interactions, source detection and bundled dependency styles. Keep `@inspectr/ui/style.css` and existing package exports working. Global CSS resets must not unexpectedly restyle a consumer's page. Use a clean external consumer fixture in addition to Storybook.

Exit: phase 2's accepted visuals and behaviors remain equivalent on v4, packaged ESM/UMD consumers work, CSS exports resolve, and the browser-support decision is documented. Completed locally with 114/114 visual comparisons and all three browser workflow suites passing.

Suggested checkpoint: `build: migrate styling to Tailwind v4`.

## Phase 5: implement the selected system

Build the selected typography, semantic token values, light/dark palettes, spacing and component variants inside the existing CSS entry. Preserve compatibility with the seven supported embedded tokens and add derived defaults for the expanded system.

Create Storybook foundation and state specimens: action hierarchy, text roles, surfaces, contrast pairs, status and method labels, fields, overlays, focus, disabled/pending/error states, long labels, portal theming and code syntax. Validate fonts actually load and do not depend on a consumer's installed font.

Payload viewer requirements, added 2026-11-27: establish a shared viewer composition for JSON, XML and raw text, with shadcn controls and Inspectr code tokens. Evaluate the official [Code Block](https://ui.shadcn.com/docs/components/base/code-block) for its display surface, toolbar, copy and wrapping affordances. It does not document structural node folding or inline find, so adoption must retain a capable viewer engine. Production currently uses Monaco in request/response, trace and SSE viewers; the prototype's `CodeSurface` is a visual representation, not a feature-complete replacement. Prefer retaining Monaco behind the shared viewer unless an evaluated alternative meets the same requirements. Match the existing Radix foundation when adopting components; a link to Base UI documentation does not imply changing the project's primitive base.

The viewer must support independently folding JSON objects/arrays and XML elements, fold/unfold all, and inline search with highlighted matches, a match count, previous/next navigation and keyboard shortcuts scoped to the focused viewer. Searching must reveal matches within folded regions. Preserve expansion/search state across sibling section toggles, reset appropriately when the selected operation or payload changes, and keep copy actions faithful to the selected raw or formatted representation. Include deep nesting, large payloads, invalid JSON/XML, SSE frames and embedded themes in Storybook and interaction review. XML folding capability must be demonstrated explicitly rather than inferred from syntax highlighting.

Do not recolor each feature independently. Feature-specific colors must derive from semantic roles. Prototype microinteractions can guide the implementation, but their motion must respect reduced motion and must not steal focus during live updates.

Exit: primitive and pattern stories accepted in both themes, contrast and keyboard behavior measured, per-instance embedding tested, and the selected direction represented consistently without a page redesign hidden inside this phase.

Suggested checkpoint: `feat(ui): establish Inspectr design tokens and components`.

## Phase 6: migrate screens in workflow order

1. Request History and selected operation details, including webhook, MCP and SSE bodies.
2. Replay/copy/export, recording and connection feedback, filters and narrow list/detail flow.
3. Trace timeline and operation detail using shared inspection patterns.
4. Rules overview and editor, preserving trigger/operator/action schemas and history application.
5. Mock, connector, authentication, expose and MCP settings.
6. Insights, Statistics and Usage, preserving meaningful comparisons and data semantics.

Apply the shared payload viewer from phase 5 across request/response, MCP input/output, SSE frame detail and trace inspection. These surfaces must retain node folding and inline find; do not replace them with a static highlighted block that drops inspection capabilities. Review the interaction prototype before broad rollout.

Schedule the Recharts upgrade from the deliberately pinned `2.15.4` as a separate dependency checkpoint alongside the analytics work in step 6. Select a supported target using the official migration guidance at implementation time, confirm React 18 and package-consumer compatibility, then review chart adapters, tooltips, legends, callbacks, sizing and accessibility. Validate charts and interactions in light/dark modes and narrow layouts before accepting visual changes. Keep this upgrade independently reviewable from typography and screen-composition changes.

Use a per-screen adapter or temporary feature gate if needed for side-by-side validation. Preserve hash routes, provider/client contracts, namespace-scoped storage, SSE catch-up guarantees and API capability gates. Do not add a new state library or rewrite transport behavior to achieve visual changes.

For each screen, compare before/after at equal data and viewport, exercise core interactions, review empty/error/loading states and themes, and test an embedded consumer. Retire temporary flags after acceptance. A user-facing design improvement can intentionally change a screenshot, but must not silently change data or network semantics.

Suggested checkpoint per screen: `feat(ui): redesign request inspection`, `feat(ui): redesign trace inspection`, and so on.

## Validation and completion policy

At production implementation stages run the meaningful existing unit suite (`npm test`), library build, Storybook build, visual comparisons, interaction checks and packaged consumer checks. Run formatting on changed source only where possible. A placeholder test command is no longer the repository's actual state: package.json now runs Node unit tests.

For this documentation/image-only stage, validate artifact links, captured screenshots, git diff whitespace and changed-file scope. Do not claim fresh production tests passed when they were not run.

No commits are created or staged by this plan. Suggested Conventional Commit messages are review checkpoints for the user.

Source: [Tailwind CSS upgrade guide](https://tailwindcss.com/docs/upgrade-guide), supplemented by the actual local configuration and migration history.
