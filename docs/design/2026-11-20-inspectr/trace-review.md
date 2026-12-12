# Tracing: original versus prototype

Implementation follow-up: the user approved restoration and the [updated tracing prototype](tracing-refinement.md) now follows this structural reference. The screenshots and gaps below document the earlier simplified prototype and remain preserved.

Date: 21 November 2026. The user accepted the refined Request History appearance and prefers original tracing. This review establishes the trace structural target. It does not change the tracing UI or production code.

## Verdict

The prototype oversimplified tracing. It demonstrates selection and return navigation, but its flat three-step list and generic Request/Response JSON viewer omit much of the original explorer. This is a workflow gap, not a typography problem. Preserve the original structure and apply the accepted light design system and shadcn foundation.

## Captured steps

Fresh captures at 1486 by 1058, using local Storybook and the current prototype:

1. Original HTTP trace: useful grouped timing overview and Properties-led inspector with independently expandable HTTP sections. Secondary labels need the newer hierarchy and contrast treatment.
   ![Original HTTP tracing](prototype/qa/trace-review/original-http.png)
2. Original MCP trace: useful per-step MCP labels, token counts and purpose-built Input/Output inspection alongside Raw. The selected path is overly truncated in the original row; refinement should retain readable identity.
   ![Original MCP tracing](prototype/qa/trace-review/original-mcp.png)
3. Original filter panel: contextual MCP, HTTP, tags, timing and host controls, plus reset and persistence. These are materially richer than the prototype's name search.
   ![Original trace filters](prototype/qa/trace-review/original-filters.png)
4. Current prototype: basic selection works, but the important original structures below are missing.
   ![Current simplified prototype](prototype/qa/trace-review/prototype-before.png)

[Side-by-side comparison](prototype/qa/trace-review/comparison.png). Viewports match, but fixtures differ: original MCP observed duration is 591ms and prototype duration is 385ms. This is a structural comparison, not a pixel/data-fidelity claim. The original standalone story excludes application primary navigation.

## What should carry forward

| Original capability | Current prototype gap | Target |
| --- | --- | --- |
| Collapsible groups with label, path, count and group duration | Flat three-step list | Preserve group and child-operation hierarchy. |
| Status dots, method/path, timestamp, MCP label, duration and status, with adjacent timing bars | Name/duration above generic blue tracks | Preserve row anatomy, aligned bars and status-aware colors; keep identities readable. |
| Trace ID/source, first/last step, observed duration, operation count and conditional tokens | Synthetic ID and fixed summary | Restore trace context and values derived from actual operations. |
| Filters and Refresh | Name search only; Show full trace merely clears search | Restore contextual filters, resets/persistence and refresh. Avoid a misleading zoom action. |
| Resizable timeline/details, default 56% timeline with 30-75% bounds | Fixed 50/50 grid | Restore pointer/keyboard resize with usable content minimums. |
| HTTP Properties, headers, request/response bodies, tags and metadata | Two raw-payload tabs | Preserve independently expandable HTTP sections. |
| MCP Properties, typed view versus Raw, arguments and structured/content/raw output | MCP treated as ordinary request/response JSON | Preserve distinct initialize, tools/list and tools/call inspection, plus SSE transport when present. |
| Existing trace IDs, loading, filtering, paging and originating-operation context | Hardcoded traceSteps fixture independent of selected history operation | Model trace membership and selection in prototype adapters; preserve production provider/client contracts later. |

## Architecture and migration

- `TraceWorkspace`: Back to request context and resizable split. Keep the application navigation.
- `TraceTimelinePane`: compact heading/actions, metadata and grouped timeline.
- `TraceGroup`: owned shadcn Collapsible composition with accessible expansion and selectable children.
- `TraceOperationInspector`: HTTP, MCP and SSE-specific content with Properties and original disclosure structure. Do not force all protocols into the same two raw tabs.
- `TraceFilterSheet`: shadcn Sheet and labeled Fields for the existing contextual categories.
- Keep the existing trace adapters and data contracts. Replace Tremor later without introducing it into the isolated prototype.

Carry forward IBM Plex Sans, JetBrains Mono, compact spacing, semantic badges and the new disclosure styling. Preserve useful grouping without reproducing faint uppercase labels, excessive card padding, crowded paths or unnecessary nested chrome.

## Verification and limits

Captured and inspected original HTTP/MCP views, opened original Filters, read source components, and compared the current prototype. This review does not establish full original functionality, accessibility compliance, high-volume performance or production integration. The existing prototype trace test verifies selection and return navigation, not original feature parity.

Restoration acceptance should cover HTTP, MCP initialize/tools list/tool call, SSE-backed MCP, group expansion, matching/empty filters, independent disclosures, typed/raw output, resizing and return to the originating operation. Original Default, McpOperations and LargeTrace stories are regression references. Align dark mode after light acceptance.

Source references: `src/components/tracing/TracingApp.jsx`, `TraceTimelineMode.jsx`, `TraceOperationDetail.jsx`, `TraceOperationMcpDetail.jsx`, `TraceTimelineFilterPanel.jsx`, the components in `src/components/tracing/timeline/`, and `stories/TracingApp.stories.jsx`.
