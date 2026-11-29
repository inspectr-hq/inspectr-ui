# Staged migration and prototype validation

Status, 2026-11-27: Phase 1 established the Signal Workbench direction and isolated prototype; the main trace view is provisionally accepted and request-variant review continues. Phase 2 is implemented and verified locally, with CI configured. Phase 3 is complete locally: owned shadcn/Radix components and direct Recharts compositions replace Tremor. Phase 4 is complete locally: Tailwind 4.3.5, shadcn tooling metadata and compatibility utilities pass all 14 regression checks, including 114 unchanged visual comparisons. Phase 5 is implemented locally, with light-mode foundation review pending. Phase 6 is implemented and verified locally: official shadcn Chart primitives and Recharts 3.11.2 preserve the chart contracts and packed React 18 consumers. Chart visual review remains open. Phase 7 is in progress, beginning with Request History and selected-operation details. Phase 8 remains pending and builds an internally toggleable shadcn Code Block alternative while keeping Monaco as the default. The hosted CI run awaits a push.

Component-library decision: replace `@tremor/react` with shadcn/ui as Inspectr's standard component library. shadcn components will be maintained as owned source under `src/components/ui/`, styled with Inspectr's semantic tokens. Protocol-specific viewers and the trace timeline compose this foundation. The primitive base and compatible dependency versions remain implementation decisions; the move to shadcn/ui is confirmed.

## Phase gates

| Phase | Work                                                    | Status                                                   | Result and exit gate                                                                                                                      |
| ----- | ------------------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | UI audit, visual directions, architecture and prototype | Direction established; final variant review remains      | Selected direction and representative workflows reviewed                                                                                  |
| 2     | Storybook, component and browser baselines              | Complete locally; CI configured, hosted run pending push | Reproducible visual and functional regression gate                                                                                        |
| 3     | Replace Tremor with shadcn/ui and chart adapters        | Complete locally; regression gate passed                 | No Tremor dependency/imports/styles; behavior and APIs preserved on Tailwind 3                                                            |
| 4     | Upgrade Tailwind to v4                                  | Complete locally; regression gate passed                 | Equivalent visuals/behavior, browser support and packaged consumers verified                                                              |
| 5     | Implement the approved design system                    | Implemented locally; light-mode review pending           | Fonts, tokens, compact variants, scoped themes and inspection patterns available in Storybook; functional and accessibility checks passed |
| 6     | Adopt official shadcn Chart and upgrade Recharts        | Implemented locally; chart visual review pending         | Shared chart foundation, preserved data/interaction contracts and verified package compatibility                                          |
| 7     | Redesign screens incrementally                          | In progress, Request History and details underway        | Cohesive workflows, reviewed screenshots and passing regressions                                                                          |
| 8     | Build shadcn Code Block viewer experiment               | Planned; Monaco remains default                          | Reusable alternative and internal toggle, with explicit folding/search parity review                                                      |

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

| Scenario                        | Prototype and design acceptance                                                                                             |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| HTTP/webhook operation          | Request/response, headers, parameters, content preview, copy and supported replay actions                                   |
| MCP tool call                   | Arguments and structured/content/raw results, alongside underlying request/response                                         |
| MCP discovery/session           | Existing tools/list, prompt/resource and initialization displays retain their distinct information needs                    |
| SSE response                    | Event sequence and per-frame expansion, source view, single JSON frame and malformed/raw cases                              |
| Combined capabilities           | MCP over an SSE response and trace-linked operations are not forced into exclusive categories                               |
| Correlated trace                | Visible timeline, timing, filters, selected step details and return to the originating request                              |
| MCP trace                       | Existing initialize, tools/list and tools/call sequence; selecting each step changes the appropriate details                |
| High-volume trace               | Existing 75-operation fixture remains navigable, with readable selection and stable detail loading                          |
| Rapid mixed-operation switching | No stale payload, invalid MCP/Info tab, lost list position or focus stealing when moving among HTTP, MCP and SSE operations |

Compare matching MCP, SSE and trace visual references with the corresponding rendered prototype states, not only the original HTTP mock. Use their existing Storybook fixtures as source material. Record any missing combined-capability fixture as a coverage gap rather than implying that it was tested.

### Compare the prototype with the selected visual design

Preserve the original chosen mock without alteration. Capture the rendered prototype using the same viewport, selection, tabs, scroll position and menu state. The generated source may have a slightly different intrinsic image resolution; compare its aspect ratio deliberately and document any resampling or viewport adjustment.

Put the reference and rendered capture in the same comparison view. A screenshot of only the new prototype is not a fidelity check. Review:

| Area                          | Acceptance question                                                                      |
| ----------------------------- | ---------------------------------------------------------------------------------------- |
| Composition                   | Does Request History receive the intended width without a permanent module sidebar?      |
| Identity and action hierarchy | Does the endpoint lead, with correct status, timing and replay target?                   |
| Payload area                  | Are pane proportions, code start position, line height and readable density faithful?    |
| Typography                    | Are the selected font families actually loaded, with matching weight and scale?          |
| Surfaces and color            | Do canvas, panel, selection, status and focus treatments match the direction?            |
| Spacing and controls          | Are repeated gaps, heights, alignment and radii consistent?                              |
| Behavior                      | Are the core visible controls functional and their feedback accurate?                    |
| Accessibility                 | Can the workflow be completed by keyboard, with visible focus and meaningful labels?     |
| Responsive behavior           | Are long paths, payloads and toolbars usable at 390px and intermediate container widths? |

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

| Tremor family                     | Target foundation                                                                |
| --------------------------------- | -------------------------------------------------------------------------------- |
| Buttons and badges                | shadcn Button and Badge with Inspectr variants                                   |
| Text inputs, selects and switches | shadcn field and input components with consistent validation                     |
| Menus, tabs and dialogs           | shadcn interaction components using the selected primitive base                  |
| Cards and tables                  | shadcn Card and Table where appropriate; flat sections for continuous workspaces |
| Area, line, bar and donut charts  | shadcn Chart compositions with Recharts and preserved data adapters              |
| KPI and ranked endpoint displays  | Inspectr compositions using shadcn components and shared tokens                  |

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

Implemented for review, 2026-11-27: see the [design-system contract and verification](design-system.md), [light-mode Storybook specimens](http://localhost:6106/?path=/story/foundation-design-system--light) and [embedded theme comparison](http://localhost:6106/?path=/story/foundation-design-system--embedded-themes). Actual font loading, 32px/28px controls, semantic contrast, independent disclosures and portal theme inheritance are verified. The frozen screenshot baseline is preserved; light-mode visual acceptance remains the review gate.

Build the selected typography, semantic token values, light/dark palettes, spacing and component variants inside the existing CSS entry. Preserve compatibility with the seven supported embedded tokens and add derived defaults for the expanded system.

Create Storybook foundation and state specimens: action hierarchy, text roles, surfaces, contrast pairs, status and method labels, fields, overlays, focus, disabled/pending/error states, long labels, portal theming and code syntax. Validate fonts actually load and do not depend on a consumer's installed font.

Retain Monaco and align its typography, syntax colors and surrounding controls with Inspectr's design tokens. The shadcn Code Block alternative and internal comparison toggle are deferred to phase 8; they are not an exit requirement for this phase.

Do not recolor each feature independently. Feature-specific colors must derive from semantic roles. Prototype microinteractions can guide the implementation, but their motion must respect reduced motion and must not steal focus during live updates.

Exit: primitive and pattern stories accepted in both themes, contrast and keyboard behavior measured, per-instance embedding tested, and the selected direction represented consistently without a page redesign hidden inside this phase.

Suggested checkpoint: `feat(ui): establish Inspectr design tokens and components`.

## Phase 6: migrate to official shadcn Chart and upgrade Recharts

Implemented for review, 2026-11-27: see [chart migration architecture and verification](chart-migration.md) and [light-mode chart specimens](http://localhost:6106/?path=/story/foundation-charts--light). Recharts is pinned to 3.11.2 with matching react-is 18.3.1. The official Radix Chart source now underlies Cartesian and donut adapters. Selection, time-range callbacks, formatting, empty/sparse states, keyboard inspection and independent embedded themes are verified, including packed ESM/UMD consumers. The older frozen screenshot reference remains unchanged.

Adopt the official [shadcn Chart](https://ui.shadcn.com/docs/components/radix/chart) source, adapted to Inspectr's approved design tokens and existing Radix foundation. This replaces the previous local composition in `src/components/ui/chart.jsx`. Keep domain data transforms and comparison logic in Inspectr adapters while adopting the official container, configuration, tooltip and legend foundation.

Upgrade the deliberately pinned Recharts `2.15.4` in this phase. Select and pin a supported target compatible with the official Chart component at implementation time, using the official migration guidance. Confirm React 18 peer compatibility and packed ESM/UMD/CSS consumer behavior before accepting the dependency change.

Migrate area, line, bar and donut charts and review series labels/colors, units, formatting, axes, sizing, tooltips, legend selection/reset, bar callbacks, loading and empty states. Add chart foundation stories for the selected design system, light/dark and embedded themes, narrow layouts, keyboard use and accessibility. Compare matching fixtures and viewports; explicitly review intentional visual differences rather than advancing baselines automatically.

Exit: official shadcn Chart primitives are the shared foundation for all chart types; Recharts is upgraded and explicitly declared; Inspectr's chart data, callbacks and interactions remain intact; component, browser, visual and packaged-consumer checks pass. Chart changes are independently reviewable before screen composition changes in phase 7.

Suggested checkpoint: `refactor(ui): adopt shadcn Chart and upgrade Recharts`.

## Phase 7: migrate screens in workflow order

Settings configuration workflows, 2026-11-29: Migrated Authentication Guard, Expose and connector management to the shared compact Settings sections and semantic controls. The shared Rules modal was extracted into an owned configuration-dialog primitive, retaining Rules' API facade/content styles; authentication, connector, mock configuration, query-driven mock launch and deletion now use it. Guard saves propagate errors to keep failed drafts open, failed optimistic toggles roll back, zero TTL survives, and renewal/pending gates preserve the existing authentication payload. Expose keeps local edits separate from persisted status, labels channel-only changes as Save changes, retains failed drafts, confirms successful saves and returns focus to Channel on reset. Connector rows retain distinct lifecycle badges, URLs, last sync/errors, enabled state, independently expandable metadata, headers, service information, events/models and action parameter definitions. Create/edit/toggle payloads and explicit deletion confirmation remain intact. Mock launch retains query-driven initialization and proxy-mode restart guidance, with shell-safe matching display/copy commands. Added eleven component tests and eleven story variants, including failed saves, zero TTL, unavailable Expose and proxy launch. Shared jsdom setup now supplies matchMedia for themed dialogs. All 114 component tests, 44 unit tests, library/Storybook builds, packed ESM/UMD/CSS consumers, browser interactions, formatting and diff checks pass; focused tests cover the final Expose focus change. Embedded light-mode review verified the forms, connector schema richness, draft/reset/save behavior, modal focus and proxy instructions. Current static Storybook remains on port 6106. Settings migration is ready for review; Phase 7 still includes Insights, Statistics and Usage plus final cross-screen acceptance.

Settings foundation, 2026-11-29: Replaced the wide legacy navigation and repeated three-column label layouts with a compact 184px secondary navigator, explicit current-page state, shared section headers and definition rows. General retains endpoint configuration/health checks, service URLs, contextual copy, storage formatting and status checks. Endpoint save has pending, success and announced error feedback. Missing storage metrics are distinguished from real zero values and zero capacity retains its Unlimited meaning. Service-status retry is keyboard accessible. Mock has explicit loading/error/retry states and retains its OpenAPI launch wiring. MCP retains URLs, optimistic public-access updates, pending gating and rollback after failures, with visible explanations and shared switches. Feature Previews keeps existing flags/images while making controls individually named, reserving thumbnail space and moving hooks into stable keyed rows so the future flag can add/remove features safely. Existing hash routes and connector feature gates are preserved. Added seven component tests, deterministic isolated Settings state, five screen variants and a future-preview variant. Browser workflows verify endpoint save, MCP URL retention, preview persistence across reload and Mock failure feedback. Local fixtures cover only the two existing remote documentation thumbnails in the offline test harness. All 103 component tests, 44 unit tests, library/Storybook builds, packed ESM/UMD/CSS consumers, browser interactions, formatting and diff checks pass. Embedded light-mode review covers General, Mock, MCP and preview layouts. Current Storybook is on port 6106. Authentication Guard, Expose, connector configuration and their dialogs remain for the next Settings slice; Phase 7 is still in progress.

Rules auxiliary dialogs, 2026-11-29: Template selection, YAML import/export and history application now share the editor's themed modal shell, focus trapping, Escape/focus return, compact header/footer and semantic controls. Templates use a compact group navigator, search and divided results. Import retains selected-file precedence, overwrite and callbacks into the editor, adds explicit source guidance/clear-file control, and keeps failed drafts. Export retains selected-rule scope and server download names. History keeps the single-method contract, multi-status/tag filters, date/path/host normalization and preview/apply calls. Shared searchable pickers align at 32px; results use compact definition rows and protocol-aware operation samples. Supports both canonical count fields and server `*_operations` aliases, including zero. Preview/apply buttons cannot start overlapping requests; completed results and errors receive focus, while Close/Escape remain available. Added thirteen deterministic dialog stories, eleven component tests and browser checks for template-to-editor transitions, import, download and history preview/application. All 96 component tests, 44 unit tests, library/Storybook builds, packed ESM/UMD/CSS consumers, browser interactions, formatting and diff checks pass. Embedded light-mode review confirmed the template, import and history compositions and focus behavior. Storybook on port 6106 serves the current build. Phase 7 continues with the remaining product screens.

Rules overview and editor, 2026-11-29: The prototype links Rules to its original Storybook screen and contains no alternate Rules composition. Applied the approved compact typography, semantic colors, section framing and shared shadcn controls to that workflow. Overview uses divided disclosure rows, visible Live/Inactive status, compact rule steps/actions and pagination; the companion operation-tags panel shares its header and control treatment. The editor has one Event selector, joined semantic sections for Conditions/Actions, individually labeled controls and preserved JSON-path browsing/preview, ordering, unavailable connector configurations and schema/provider parameter editors. Save/cancel, CRUD, duplication as inactive, activation, templates, import/export and history-application callbacks retain their existing contracts. The builder dialog now traps focus, closes with Escape and restores its trigger. Validation errors receive focus; saving disables form edits. Added provider-options and unavailable-connector stories plus eight component tests. Verified all 85 component tests, 44 unit tests, library/Storybook builds, packed ESM/UMD/CSS consumer checks and browser interactions. Browser checks cover validation, reordered condition save, cancellation and duplication. Embedded light-mode review covered overview, expanded flow, editor and nested provider values at desktop widths. Static Storybook on port 6106 serves the current build. Template/import/export/history dialogs and the remaining Phase 7 screens still need design alignment.

Trace overview and filters, 2026-11-28: Aligned the overview header, source/step badges, compact Filters action with active count and icon-only refresh with the prototype. Trace identity, token estimates and first/last/observed timing now have consistent rows; single-page pagination text is suppressed and multi-page context uses trace-detail pagination. Observed duration includes the final operation's elapsed time. The 380px left filter drawer uses shaded section bars, scoped resets, compact fields, a persistence switch and live matching-operation/filter counts. Production searchable multi-value pickers, resource/prompt filters and existing filter keys are retained as intentional enhancements over the prototype's single-value controls. Modal focus, nested picker Escape and focus return are covered. Saved filters hydrate once so Reset all stays clear across reload; numeric zero bounds remain active. Embedded-browser review verified the overview, drawer, tool-method selection, live counts and scoped reset. All 77 component tests, 44 unit tests, library/Storybook builds, packed ESM/UMD/CSS consumers, browser interactions, changed-file formatting and diff checks pass. The 56% timeline split, bar rendering, grouping and navigation remain intact. Static Storybook on port 6106 serves this build. Phase 7 remains in progress for the remaining product screens.

Trace inspector fidelity, 2026-11-28: Rebuilt HTTP and MCP operation details from the prototype composition using compact semantic method/status labels, shared inspection sections, properties, tags and provenance metadata. HTTP details now have independent Request and Response groups, each with independently expandable Headers and Body. MCP retains typed/raw navigation, discovery catalogs with rich schemas, cached tool-schema validation, prompt messages, resource reads, initialization/capabilities, error states and token/session properties. Trace and Request History now share MCP result/catalog renderers, including active-view copy, structured/content/raw representations and Monaco rendering. Trace MCP Input and Output share the prototype's joined frame while expanding separately; later user-approved colored name pills and rounded category badges are retained. Raw MCP includes HTTP headers, bodies and SSE transport events. Object-valued event data is normalized only at the viewer boundary, preserving existing captured strings and preventing hidden event sections from crashing imported traces. Selection resets disclosures and typed/raw navigation; schema cache is scoped to the trace. Compared the matching streamed MCP fixture and inspected the webhook fixture in the browser, including independent expansion and event inspection. Added same-data prototype trace stories and HTTP/XML/SSE/empty/loading detail stories. All 66 component tests, 44 unit tests, both builds, packed ESM/UMD/CSS consumer checks and browser interactions pass. The existing 56% timeline split, timeline rendering, API contracts and filter controls are preserved; trace overview/filter fidelity and the remaining phase 7 screens are still open.

Guard icon preference, 2026-11-28: Use the prototype's Lucide Shield Check artwork for the shared authentication badge. Reuse that same badge component in both the request summary and Guard table, including Guard Token/Guard Key labels, icon, dimensions and colors. The request-summary shortcut retains keyboard navigation.

Metadata desktop fidelity, 2026-11-28: Ported the prototype's Guard, Directives and initially collapsed Capture context composition. Metadata and MCP now share section, copy and data-table primitives. Guard and Directives expand independently, preserve captured maps/arrays and format nested values, false and zero faithfully. Capture context shows operation ID, protocol and trace ID when available. The authentication badge is a keyboard-accessible button using the semantic badge component; its shortcut opens Metadata, reopens Guard and temporarily highlights the captured field. Shared normalization keeps the badge, tab visibility and shortcut consistent for both field encodings. Added four isolated Metadata stories covering rich fields, arrays/long values, context and empty state. Compared matching tool-call fixtures at 1440 × 1000 with approximately 932px sections: Guard and Directives differ by only 0.5px in height, and collapsed Capture context matches at 36px. Later tag and badge preferences remain intentional differences from the frozen prototype. All 60 component tests, 44 unit tests, library/Storybook builds, packed ESM/UMD/CSS consumer checks and browser interactions pass. Browser coverage includes keyboard authentication navigation, reopening/highlighting Guard and captured context. The trace detail review and remaining screen slices remain open.

MCP badge consistency, 2026-11-28: Tool name, method, category and catalog category badges share one compact treatment: 22px minimum height, rounded pill corners, 12px semibold labels, category icons and a subtle tinted outline. Preserve distinct tool/resource/prompt colors and the joined overview layout. This follows the user's original UI badge reference and subsequent consistency feedback.

MCP desktop fidelity, 2026-11-28: Ported the approved prototype's actual MCP and tool-definition compositions into production, adapting captured request/response bodies, metadata and SSE parsing. Replaced nested overview/token cards with joined definition rows, added JSON-RPC version/request ID, and used independent mounted disclosures for overview, token estimates, Input and Output. Output owns catalog/structured/content/raw tabs with one right-aligned active-representation copy action. Tool catalogs retain annotations, input/output schemas, required fields, descriptions, constraints, raw schema views, copy and metadata. Resource/prompt catalogs retain distinct colors/icons, arguments, MIME/size and metadata. Existing media/resource content renderers remain in use. Monaco displays JSON with syntax, folding and native search; the alternate viewer remains phase 8. Protocol errors, missing responses and falsy structured values are distinguished. The same tool-call fixture was compared at 1440 × 1000, with matching overview/token/output section heights; summary tag pills intentionally follow the later user preference. Tool/resource/prompt discovery and independent Input/Output expansion were reviewed in the browser. The rebuilt static Storybook on 6106 now serves this composition. All 50 component tests and 44 unit tests pass; library and Storybook builds, packed ESM/UMD/CSS consumer checks and the existing browser interaction suite pass. Updated stale interaction selectors for the redesigned operation list and header connection menu without weakening their behavior assertions. The broader phase, including trace and other screens, remains open.

Protocol badge fidelity, 2026-11-28: Matched the prototype with 24px minimum height, 5px corners, 12px labels, 8px horizontal padding and 12px icons. Webhook uses the teal stream treatment; API uses a neutral surface and braces icon; MCP retains the supplied SVG and joined uppercase category badge with distinct tool/resource/prompt colors.

Trace action preference, 2026-11-28: Use the user's supplied pale blue button treatment, with a soft blue border and blue icon/text. Keep the measured compact action dimensions. This supersedes the prototype's white Trace background.

Tag preference, 2026-11-28: Use rounded request tag pills with uppercase keys, monospace values and red remove icons, following the user's supplied image. This supersedes the prototype's rectangular plain-text tags for the request summary.

Filter drawer fidelity, 2026-11-28: Rebuilt from the approved desktop prototype, including full-width Sorting/Filters bands, shaded subgroup bars, compact persistence switches, reset icons, searchable value pickers and a matching-operations/active-filter footer. Existing date presets, custom ranges, filter data contracts and reset scopes are retained. MCP is a peer filter section. Modal focus and nested Escape behavior are covered. Compared equal desktop views and measured identical heading positions. Browser selection changed the live count from 11 to 8 operations; HTTP reset restored 11. Seven focused component checks pass.

Action fidelity, 2026-11-28: Browser measurements confirmed production actions were wider because of 14px labels and 10px left padding. Matched the prototype at 13px labels, 8px left/10px right padding, 32px height, 28px split triggers and lighter action borders. Trace, Copy cURL and Replay now have identical measured widths in both renders. Compared cropped toolbar screenshots directly.

Desktop acceptance, 2026-11-28: Use the approved desktop prototype at 1440 × 1000 as the primary reference. Desktop fidelity takes priority in this phase. The webhook review now aligns the header, list toolbar, Time/Duration columns, pane height, bottom pagination, summary tags and joined payload sections. Keep fixture, selection, tab and viewport equal when comparing. Remaining MCP content, trace and other screen differences remain open.

Webhook fidelity update, 2026-11-28: Request and Response payload tabs now join their Query/Headers/Body sections into a single border, matching the prototype. Sections expand independently. Short payload editors use content-based height (144px minimum, 640px maximum) instead of filling the remaining screen. Detail actions use consistent 32px controls with aligned split-button corners, outline icons and 14px labels. Reviewed the payment webhook in the browser, including both tabs and independent section expansion; seven focused component checks pass.

In progress, updated 2026-11-28: The initial implementation only restyled the old production list, which did not match the approved prototype structure. The follow-up restored prototype-level search, compact adjacent filter/sync/delete actions, a conditional table heading, one-line table mode, two-line list mode, and icon-only query, Table and List controls in pagination. Search applies to the local operation query. The active-filter count excludes free-text search, while Clear filters and filtered deletion account for it. Rows retain date separators and semantic method/status/protocol identity. The header connection control now replaces the persistent bottom status strip in Workspace while retaining endpoint, channel, access code and reconnect actions. List gutters and pagination use compact prototype proportions. Request/Response/MCP/Metadata navigation and independently controlled Body/Query/Headers disclosures use compact tokens. MCP Input and Output have distinct blue and green semantic surfaces; each can collapse independently. Structured/content/raw MCP output has a copy action for the active view. SSE Source/Events/JSON controls use compact underline tabs and an icon-only copy action. Trace stacks its timeline and selected-operation details at full width below 901px and retains the adjustable desktop split. The [Workspace Storybook review](http://localhost:6106/?path=/story/apps-workspace-workspace--default) uses the same eleven operations as the prototype, four rows per page, a selected MCP tool call, and the same connected light-mode state. Equal-fixture list and MCP detail comparison at 671px matches after a full page reload. Storybook defaults to the protocol-appropriate detail tab and its adapter carries trace and body/header size metadata. The selected-operation canvas has no outer card. Its summary now follows the prototype composition: method, path and status share a responsive heading with compact actions; URL and protocol badges follow; timestamp, duration, size and tags sit in compact metadata rows; and shadcn tabs follow directly below. Protocol/auth badges remain visible when summary details collapse. Production MCP input/output content stays richer than the prototype fixture while following the new canvas hierarchy. Workspace navigation uses one desktop row with left/right groups and a stacked narrow layout. The library and static Storybook builds pass. The older 6106 server still serves stale detail markup. A fresh Storybook server on port 6111 was compared against the prototype at 671px in both expanded and collapsed states, confirming the updated hierarchy and badge behavior. Other trace detail states continue.

1. Request History and selected operation details, including webhook, MCP and SSE bodies.
2. Replay/copy/export, recording and connection feedback, filters and narrow list/detail flow.
3. Trace timeline and operation detail using shared inspection patterns.
4. Rules overview and editor, preserving trigger/operator/action schemas and history application.
5. Mock, connector, authentication, expose and MCP settings.
6. Insights, Statistics and Usage, preserving meaningful comparisons and data semantics.

Retain Monaco in request/response, MCP, SSE and trace surfaces where currently used, with the styling established in phase 5. Preserve existing inspection capabilities during the screen redesign. The alternative viewer experiment belongs to phase 8.

Use the chart foundation accepted in phase 6 when redesigning Insights, Statistics and Usage. Apply shared chart tokens and compositions while preserving meaningful comparisons and data semantics.

Use a per-screen adapter or temporary feature gate if needed for side-by-side validation. Preserve hash routes, provider/client contracts, namespace-scoped storage, SSE catch-up guarantees and API capability gates. Do not add a new state library or rewrite transport behavior to achieve visual changes.

For each screen, compare before/after at equal data and viewport, exercise core interactions, review empty/error/loading states and themes, and test an embedded consumer. Retire temporary flags after acceptance. A user-facing design improvement can intentionally change a screenshot, but must not silently change data or network semantics.

Suggested checkpoint per screen: `feat(ui): redesign request inspection`, `feat(ui): redesign trace inspection`, and so on.

## Phase 8: build a shadcn Code Block alternative for internal comparison

Keep Monaco as the default payload viewer. Build a reusable alternative using the official [shadcn Code Block](https://ui.shadcn.com/docs/components/base/code-block), composed with Inspectr's design tokens and existing Radix foundation. Provide an internal development toggle to switch between Monaco and the alternative on the same payload in request/response inspection. Scope the toggle to internal development and Storybook, default it to off, and keep it out of normal production settings. Do not change the primitive base merely because the supplied documentation URL uses Base UI.

The alternative starts with JSON, XML and raw-text rendering, syntax highlighting, line numbers, wrapping and accurate copy behavior. Code Block does not document structural node folding or inline find; explicitly track and implement these capabilities as part of the experiment before considering replacement. Support independently folding JSON objects/arrays and XML elements, fold/unfold all, and inline search with highlighted matches, a match count, previous/next navigation and shortcuts scoped to the focused viewer. Searching must reveal matches inside folded regions. Preserve expansion/search state across sibling section toggles, reset appropriately when the selected operation or payload changes, and keep copying faithful to the selected raw or formatted representation.

Add comparison stories and interaction coverage for deep nesting, large payloads, invalid JSON/XML, Unicode, long lines, SSE frames and embedded themes. Demonstrate XML folding explicitly rather than inferring it from syntax highlighting. Start with request/response integration and evaluate reuse in MCP, SSE and trace views after the shared component is proven. Document any remaining parity gaps visibly in the internal comparison; enabling the experiment does not approve it as the production default.

### Realistic Storybook payload variations

Expand the existing fixture collection into named, individually reviewable stories modeled on actual Inspectr workflows. Reuse representative payloads already available in Storybook; supplement gaps with realistic synthetic examples. Use sanitized captures only when deliberately supplied for this purpose, and retain no credentials or private customer data in fixtures.

| Payload family      | Representative variations                                                                                                                                                  |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| JSON API            | Checkout request/created response, paginated collections, deeply nested objects and arrays, validation errors, nullable/empty values and top-level scalars                 |
| XML                 | SOAP request/response and fault, namespaces and attributes, repeated elements, mixed content, CDATA, escaped entities and malformed/truncated documents                    |
| Webhooks            | Payment/order events, nested event envelopes, retry/error responses and large metadata objects                                                                             |
| MCP                 | `tools/call` input, structured output, text/content items, `tools/list` schemas, resource and prompt results, JSON-RPC errors and MCP over SSE                             |
| Streaming           | Multiple SSE events, a single JSON event, multiline data, heartbeat/comment frames and incomplete stream content                                                           |
| Text and edge cases | Plain-text errors/logs, unsupported content types, empty bodies, Unicode/emoji, escaped strings, long unbroken lines and invalid/truncated JSON                            |
| Volume and search   | Large arrays/documents at documented sizes, deeply folded branches containing matches, repeated matches, no-match queries and switching operations during an active search |

Each fixture must be selectable with the same content in Monaco and Code Block, with a viewer toggle and useful controls for wrapping and expansion. Include representative stories inside the real request/response panel as well as isolated viewer stories, so headers, actions, section expansion and resizing can be reviewed in context. Cover light/dark modes, narrow containers and independent embedded themes. Record fixture size and expected behavior for performance cases. Verify copy fidelity, folding/search behavior and state reset against this matrix before considering a default-viewer change.

Exit: the reusable Code Block alternative can be switched on and off internally, Monaco remains the default, existing workflows pass with the toggle off, and the realistic Storybook payload matrix, alternative-viewer behavior and parity gaps are documented and reviewed. A future default change requires a separate decision after comparison.

Suggested checkpoint: `feat(ui): add internal Code Block viewer experiment`.

## Validation and completion policy

At production implementation stages run the meaningful existing unit suite (`npm test`), library build, Storybook build, visual comparisons, interaction checks and packaged consumer checks. Run formatting on changed source only where possible. A placeholder test command is no longer the repository's actual state: package.json now runs Node unit tests.

For this documentation/image-only stage, validate artifact links, captured screenshots, git diff whitespace and changed-file scope. Do not claim fresh production tests passed when they were not run.

No commits are created or staged by this plan. Suggested Conventional Commit messages are review checkpoints for the user.

Source: [Tailwind CSS upgrade guide](https://tailwindcss.com/docs/upgrade-guide), supplemented by the actual local configuration and migration history.
