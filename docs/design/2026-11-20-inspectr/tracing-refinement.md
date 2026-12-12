# Restored tracing prototype

Date: 21 November 2026. Based on the approved [original tracing comparison](trace-review.md). Scope: isolated prototype, light mode. Trace visual acceptance remains pending user review. Production migration and dark-mode alignment have not started.

## Review targets

- Local MCP preview: `http://127.0.0.1:4173/?theme=light&view=trace&operation=op-mcp-inventory`
- HTTP preview: change `operation` to `op-payment-webhook`.
- MCP/SSE preview: change `operation` to `op-mcp-stream`.
- [Original versus restored composition](prototype/qa/trace-restored/comparison.png)
- [MCP tool call](prototype/qa/trace-restored/mcp-light.png), [HTTP](prototype/qa/trace-restored/http-light.png), [expanded HTTP sections](prototype/qa/trace-restored/http-expanded-light.png)
- [Session](prototype/qa/trace-restored/session-light.png), [tools list](prototype/qa/trace-restored/tools-list-light.png), [Raw](prototype/qa/trace-restored/mcp-raw-light.png), [SSE transport](prototype/qa/trace-restored/mcp-sse-light.png)
- [Filters](prototype/qa/trace-restored/filters-light.png), [empty filters](prototype/qa/trace-restored/empty-light.png), [small desktop](prototype/qa/trace-restored/mcp-1024.png), [narrow timeline](prototype/qa/trace-restored/mcp-430.png), [narrow inspector](prototype/qa/trace-restored/narrow-inspector-light.png)

## Restored structure

The timeline and inspector return to the original left/right hierarchy. The timeline has a compact heading with Filters and Refresh, trace context, first/last step and observed duration, conditional token estimates, collapsible source groups and selectable operation rows. Each row retains method/path, timestamp, MCP label, duration, status and a timing bar aligned to the trace's common time range. Labels and status numbers accompany color. Filtering does not rescale the underlying trace time range.

The split defaults to 56% timeline width and supports dragging, keyboard resizing and double-click reset. Content minimums constrain resizing. At 900px and below the panels stack; selecting an operation moves to its inspector, with a Back to trace operations action. The outer application navigation remains available.

The HTTP inspector begins with Properties, followed by separate, independently expandable Request and Response groups and metadata. Each message contains its own Headers and Body disclosures. The MCP inspector retains Properties, typed versus Raw views, session negotiation, tool discovery, tool arguments and structured/content/raw output. SSE-backed calls retain captured transport events inside Response in Raw. Changing one disclosure does not collapse another.

Filters cover the representative capture's MCP tool/method/category and token bounds, HTTP method/status/path, tags, duration bounds and host. Keep-on-reload is explicit, with separate saved filter values for HTTP and MCP captures. Reset, no-match recovery and local refresh work. This prototype uses single-choice selects; production multi-selection semantics remain part of later component migration.

## Data and navigation

`createTrace(origin)` builds deterministic local samples for the originating operation. The MCP fixture uses the original reference's 18ms initialize, 22ms tools/list and 241ms tool call at offsets 0/120/350ms, giving 591ms observed duration. Timestamps match the history fixture instead of reusing January's Storybook timestamps. The MCP/SSE fixture uses its originating 198ms call; HTTP uses a webhook and checkout sequence. Token estimates are supplied only where captured in the sample.

The View trace action now also appears on the HTTP webhook fixture so its inspector can be reviewed. Returning preserves the history operation and page. Trace URLs carry the originating operation and survive reload; selecting a different span within the trace does not change that origin. This is a local prototype URL convention, not a production routing migration.

## Component architecture

| File | Responsibility |
| --- | --- |
| `src/traceFixtures.js` | Local trace adapters, representative protocol fixtures, filter predicates and time formatting |
| `src/components/TraceWorkspace.jsx` | Trace state, context, grouped timeline, selection, navigation and resizable composition |
| `src/components/TraceFilters.jsx` | Owned shadcn Sheet, labeled fields, contextual filters and persistence preference |
| `src/components/TraceInspector.jsx` | HTTP/MCP inspector, shared multi-open disclosures, typed output and captured SSE frames |
| `src/trace.css` | Trace-specific compositions using the approved typography and semantic tokens |

Uses owned shadcn Collapsible, Sheet, Accordion, Tabs, Fields and existing Resizable primitives. Generated additions were inspected and formatted; the customized Button was preserved when the CLI offered to overwrite it. No Tremor dependency was introduced. Obsolete simplified trace fixtures and styles were removed; all historical screenshots and generated mocks remain preserved.

## Verification

Final verification passed: 8 trace scenarios and 17 existing history scenarios, with no reported browser errors. Automated scans of desktop MCP, the settled filter sheet and narrow session inspection report zero violations, as do the existing desktop light/dark and narrow history scans. Formatting, build and the four starter packaging checks pass. See [trace results](prototype/qa/trace-results.json), [history results](prototype/qa/interaction-results.json) and [layout measurements](prototype/qa/trace-restored/layout-metrics.json). Checked trace layouts at 1486, 1280, 1024 and 430px have no page or panel horizontal overflow. Native in-app browser inspection also confirmed the restored MCP view; the local preview was restarted and left open for review.

![Verified in-app preview](prototype/qa/trace-restored/in-app-preview.jpg)

The original and restored screenshots were compared at matching 1486 by 1058 viewports. The original standalone story omits the application's header, and fixture IDs/timestamps differ. This is a structural comparison, not a pixel-identical reproduction. The approved fonts and compact density intentionally replace the original typography and padding. Request History was compared separately and shows no visible layout changes.

## Follow-up: timing width and message groups

The overall split remains 56% timeline and 44% inspector. Within each timeline row, the timing column now uses the original desktop proportion of 65%, replacing 43%. It adapts to 55% at timeline widths of 600px or less and 45% at 420px or less to protect operation labels.

Request and Response are visually separate collapsible groups. Both open initially in MCP Raw; both start collapsed in the regular HTTP inspector. Headers, Body and captured SSE transport remain independently expandable within the appropriate message.

All 8 trace scenarios were rerun successfully after this refinement, including an assertion that collapsing Request leaves Response open. The stated trace accessibility scans report zero violations. Fresh captures at 1486, 1280, 1024 and 430px show no horizontal overflow. Formatting and build pass. The 17 history scenarios reported above were run in the preceding restoration stage. Earlier trace captures are preserved in `prototype/qa/archive/before-trace-message-groups/`.

![Separate Request and Response groups in the in-app preview](prototype/qa/trace-restored/in-app-message-groups.jpg)

Suggested follow-up checkpoint: `fix(prototype): widen trace timing and separate message groups`.

## Limits

This establishes representative tracing workflows and the light design direction. It does not claim complete production parity: live trace APIs, the 75-operation Storybook case, production pagination, prompt/resource-specific MCP views, rich binary previews and every multi-filter combination remain migration coverage. Refresh uses local samples. Automated accessibility scans are limited to the stated states and are not a full compliance certification. Dark mode has not received a visual alignment pass. The existing prototype chunk-size advisory remains, now approximately 532 KB before gzip.

Suggested checkpoint: `feat(prototype): restore grouped trace inspection`.
