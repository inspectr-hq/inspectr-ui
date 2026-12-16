# Inspectr Signal interactive prototype

V7 request-history workbench with the subsequent compact-density refinement, isolated from the published Inspectr UI package. Uses React 19 from the Product Design starter, Tailwind v4 and owned Radix-based shadcn/ui components. These choices apply to the prototype only; production React 18 compatibility remains a migration check.

## Review

Request actions, 26 November: Trace now has a visible branch icon and label with the existing blue accent. Copy and Replay dropdowns use icons and content-sized, single-line items. Connected opens endpoint, channel and access-code configuration with Save, Register and Reconnect actions, simulated within the current session. All 19 history checks, formatting and build pass. Screenshots: [Copy menu](qa/request-actions/copy.jpg), [Replay menu](qa/request-actions/replay.jpg), [Connection](qa/request-actions/connection.jpg).

Request History now defaults to 33% operations / 67% request details, matching the original. Double-clicking the divider restores the same split; pointer/keyboard resizing and existing pane minimums remain. The trace split is unchanged. All seventeen history workflows, including explicit default/reset ratio checks, formatting and build pass. See [desktop review](qa/panel-split/history-33-67.jpg).

The operations header now shows the original-style active-filter count on its compact filter icon. It counts populated filter fields, so two selected statuses count as one and an additional method counts as two. Sorting is excluded, the badge disappears at zero, and screen-reader feedback and the tooltip expose the count. Seven filter and seventeen history workflows, six predicate tests, the included accessibility scans, formatting and build pass. See [active count](qa/active-filter-count/active.jpg).

Current filter treatment: the restored Sorting and Filters bars now span the panel width with a slightly stronger neutral background. Labels and actions retain internal padding; subgroup headers and fields keep 16px outer gutters. Existing typography, scoped resets, persistence and filter behavior remain. Seven filter workflows, their included accessibility scans, formatting and build pass. See [current drawer](qa/filter-full-width/history.jpg) and [edge measurements](qa/filter-full-width/measurements.json).

The latest filter hierarchy refinement was reverted at the user’s request. Both drawers again use the preceding bordered section headers and outlined Reset actions, with their existing behavior. The rejected exploration remains in `qa/filter-hierarchy/` for reference. MCP Output copy and the brighter timeline bars are preserved.

MCP Output copy now sits at the right of the representation tabs in both history and tracing, using shared `McpOutputToolbar`. Its clipboard payload, accessible name and confirmation follow the active Structured content, Content items, Raw content or catalog representation. The Output header retains only its independent collapse action. Eight MCP/metadata and nine trace workflows pass, including exact clipboard checks for all three execution representations, responsive/accessibility checks, formatting and build. See [structured](qa/mcp-output-copy/structured.jpg), [content items](qa/mcp-output-copy/content-items.jpg) and [raw](qa/mcp-output-copy/raw-content.jpg).

23 November, timeline colors: restored the original bright emerald success bars, lighter blue group bars and slate tracks. Status colors also preserve amber 4xx, rose 5xx, blue redirects and slate pending, with matching dots. Dedicated trace tokens keep these chart colors separate from badge text and active controls. Bar geometry and dark styling are unchanged. Nine trace workflows, their included accessibility scans, formatting and build pass. Native review captures: [MCP](qa/trace-bar-colors/after-mcp.jpg), [HTTP](qa/trace-bar-colors/after-http.jpg) and [timeout](qa/trace-bar-colors/after-error.jpg).

23 November, filter grouping: both drawers now use bordered neutral header bands and shared outlined Reset buttons. Trace MCP, HTTP, Tags and Timing & Host reset independently, preserving other sections and the reload preference. Global reset remains available. Nine trace workflows, seven history-filter workflows, six predicate tests, the tested accessibility scans, formatting and build pass. See [trace filters](qa/filter-sections/trace-top.jpg), [lower trace sections](qa/filter-sections/trace-lower.jpg) and [history filter hierarchy](qa/filter-sections/history-top.jpg).

23 November, light active colors: retained blue per user preference, with brighter primary actions and a near-white blue selection surface. MCP category colors remain unchanged and more concentrated than the selected-row tint. Trace paths now use the dedicated request-path token independently of active tabs. See [current trace](qa/semantic-colors/after-trace.jpg), [history](qa/semantic-colors/after-history.jpg) and [rendered contrast measurements](qa/semantic-colors/rendered-colors.json). Eight trace and seventeen history scenarios pass against port 5173, including the trace accessibility scans; formatting and build pass. Earlier mockups and the intermediate graphite exploration are preserved. Dark-mode alignment remains deferred.

Operation filters now preserve the [original drawer workflow](../operation-filter-parity.md): immediate multi-select filtering, time ranges, conditional MCP identities, section resets, separate sorting and independent Keep on reload preferences. Run `npm run test:filters`.

SSE response review: open [GET /events/checkouts](http://127.0.0.1:4173/?operation=op-sse-checkout#history), on page 2 of default history. Response opens automatically with four captured events, selectable payloads and an Events/Source switch. Page 3 includes [MCP over SSE](http://127.0.0.1:4173/?operation=op-mcp-stream#history); its SSE badge opens the captured response stream. Both samples were already in the capture and remain regular operations. See [native response capture](qa/sse-response/events.jpg). Five rich-history and seventeen history scenarios, formatting and build pass.

The normal Request History now includes tool call, tools list, resources list and prompts list as its first four operations. Select any row to open its MCP details. The separate Prototype examples chooser has been removed. The default capture has eleven operations across three pages; `fixture=core` preserves the eight-operation regression baseline and `fixture=reference` preserves the original four-operation visual comparison.

22 November: [rich MCP discovery and category colors](../mcp-rich-discovery.md). The default history includes tool definitions, resource/prompt samples and distinct blue/green/indigo identities. The earlier `fixture=mcp-discovery` URLs remain compatible. Input/Output remain independently collapsible. `npm run test:mcp-tools` verifies constraints, schemas, copying, colors and narrow layouts.

MCP and Metadata update: [restored request-details content](../mcp-metadata-refinement.md). MCP includes overview badges, conditional token estimates, independent Input/Output, parsed content items and raw output. Metadata restores captured Guard fields and directives. Run `npm run test:details` for focused interactions, settled screenshots and accessibility checks.

Tracing update: the [restored original workflow](../tracing-refinement.md) replaces the simplified three-step/JSON viewer. It includes collapsible groups, aligned timing/status, trace context and tokens, filters/refresh, resizable panels, typed MCP Input/Output, HTTP disclosures and SSE transport. Timing columns now use the original desktop proportion with responsive adjustments. Request and Response are separate, independently collapsible groups containing their respective Headers and Body. Open `?theme=light&view=trace&operation=op-mcp-inventory` for MCP or use `operation=op-payment-webhook` for HTTP. See the [original versus restored comparison](qa/trace-restored/comparison.png). Light trace acceptance remains pending; Request History's approved styling is preserved.

Latest refinement, 21 November: [light-mode hierarchy and typography](../light-mode-refinement.md). The light prototype now uses self-hosted IBM Plex Sans and JetBrains Mono, distinct table headings, 28px desktop pagination, semantic colored badges and one bordered group of independently expandable payload sections. See the [current before/after comparison](qa/light-polish/comparison.png). Establish light-mode acceptance before aligning dark mode; the earlier V7 comparisons below are historical references.

Follow-up feedback retains the fonts, connects operation feed borders to the panel edges and restores distinct HTTP method colors plus blue paths. See the [current Table](qa/feed-refinement/table-1486.png) and [List](qa/feed-refinement/list-1486.png). A responsive date-span fix removes unused table columns when timing fields hide. The current suite has 17 workflow scenarios.

The user requested a denser interface after the initial prototype review. Current targets are 13px chrome/code, 14px tabs/sections, 16px identity text, a 48px top bar, 32px controls, 36px table rows, 40px detail tabs and 16px gutters. See the [before/after density comparison](qa/density/comparison.png) and [measured values](qa/density/after-metrics.json). Earlier screenshots are preserved in `qa/archive/before-compact-density/`.

The local preview is served on port 4173. The default capture has eleven operations across three pages, including HTTP/webhook, MCP call/discovery, resources, prompts, SSE and MCP over SSE. Add `?fixture=reference&theme=light` or `?fixture=reference&theme=dark` for the exact four-operation V7 comparison state. Light/dark and Table/List preferences persist locally.

- Original-style centered YYYY-MM-DD day separators in Table and List, including date boundaries within a page and context repeated at page starts. The sample capture spans three days; counts and pagination include operations only.
- Search, filtering/sorting, query-parameter visibility, sync simulation and scoped deletion. Row delete appears on hover or keyboard-visible focus; it remains visible on devices without hover.
- Icon-only query-display and Table/List controls together in the pagination footer, with current-page buttons, the only operation count, and no Page 1 of 1 label.
- Pointer/keyboard resizing and double-click reset. Width preset controls have been removed.
- Summary collapse, size popover, conditional MCP/guard badges, tags, copy/export and simulated replay targets.
- Independently expandable Query/Headers/Body sections, structured MCP results, SSE frames/source and malformed-frame preservation.
- A dedicated trace timeline with step selection and a return to the same history operation.
- Keep both panes above 900px. Table columns adapt to the operations pane: Time yields to readable paths in a narrow pane, while the List view retains time and duration. Narrow layouts show either operations or details with a Back action. Small-screen action buttons retain accessible names while hiding text labels.

Secondary primary-navigation links open the existing Storybook screens in a new tab on port 6006. Their source IDs were checked in the repository. They are not redesigned module implementations. Import accepts this prototype's exported capture format. Capture, sync, refresh, delete and replay affect local fixtures only; no live API requests are sent.

## Component architecture

| File | Responsibility |
| --- | --- |
| `src/useWorkbench.js` | Fixture selection, filters, paging, local preference state and local mutations |
| `src/fixtures.js` | Storybook-derived deterministic HTTP, MCP, SSE and trace data |
| `src/components/WorkspaceHeader.jsx` | Navigation, theme and capture utilities |
| `src/components/OperationsPane.jsx` | Table/List, toolbar, selection and pagination |
| `src/components/OperationInspector.jsx` | Identity, compact actions, summary, conditional views |
| `src/components/PayloadSections.jsx` | Independently expandable sections, SSE representations, structured MCP |
| `src/components/TraceWorkspace.jsx` | Trace timeline and selected-step payloads |
| `src/components/TraceInspector.jsx` | Properties-led HTTP/MCP inspection, typed/raw output and independent disclosures |
| `src/components/TraceFilters.jsx` | Contextual trace filter sheet and persistence preference |
| `src/traceFixtures.js`, `src/trace.css` | Origin-aware synthetic traces and trace-specific visual composition |
| `src/components/ui/` | Owned shadcn primitives |
| `src/styles.css` | Semantic light/dark tokens and Inspectr compositions |

The prototype validates behavior and composition. Port adapters to existing Inspectr providers, routing, IndexedDB, auth and Monaco belong to the later production migration, with existing Storybook and Playwright coverage as regression protection.

## Verification

Run from this directory after `npm install`:

```sh
npm run dev -- --host 127.0.0.1 --port 4173 --strictPort
npm run test:interactions
npm run test:filters
npm run test:tracing
npm run test:details
npm run test:accessibility
npm run capture
npm run capture:tracing
npm run format:check
npm run build
npm run test:sites
```

Browser checks use an installed Google Chrome via Playwright. The local preview must already be running. Accessibility scans are automated checks for the tested states, not a full accessibility certification.

See [design QA](design-qa.md), [interaction results](qa/interaction-results.json), [accessibility results](qa/accessibility-results.json), [light comparison](qa/comparison-light.png) and [dark comparison](qa/comparison-dark.png). The build currently emits a chunk-size advisory around 505 KB before gzip; production bundle optimization is outside this isolated prototype stage.

Suggested checkpoint: `feat(prototype): add verified Signal workbench`

