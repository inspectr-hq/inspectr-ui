# Signal workflow refinement

20 November 2026. Proposed visual revision, not an approved implementation or a claim of best possible UX.

## What went wrong in the previous iteration

The v4 mock restored missing controls but drifted into a recolored original: an outlined summary card, raised tabs, stacked disclosure bars and a wide list with single-line rows. Preserving functionality did not require copying those visual treatments. The single-line rows were unintended generation drift, not a validated density decision. Asking to inspect the original was not approval to restore its whole visual design.

## Operations list

Keep the search field and icon-only Filter, Sync and Delete all on one compact row. Do not introduce an additional Operations heading, a Status/Method/Path column-header band or a verbose locale/date header. Use a quiet date group and retain the query-parameter visibility control.

Restore two-line rows. Line one carries method and path, with a small trailing delete action. Line two carries status, timestamp and duration. This lets the path use the row width and separates identification from supporting timing data. Aim for a consistent 56-64px row height rather than packing every field into one horizontal line.

Preserve selection emphasis, keyboard interaction, per-item deletion, bottom pagination and the visible resize grip. List Sync remains distinct from selected-operation Refresh. Compact controls still need accessible names, focus and tooltips.

## Primary navigation

Keep direct top-level links with no module dropdown or permanent application sidebar. Give the daily Request History workspace the strongest active treatment. Group Insights, Statistics and Rules beside it; position Usage and Settings as quieter direct utility links toward the right. Keep connection/capture state and import/export visibly distinct from module navigation.

The hierarchy should come from typography, grouping and spacing, not large gaps between every destination, oversized active borders or six equally emphasized links. All destinations remain directly reachable.

## Request inspector

Retain the original behaviors: compact actions, conditional badges, summary collapse, inline timestamp/duration/size/proxy information, size popover, tags and protocol-specific views. Use a flat inspector surface instead of an outlined top card. The method/path/status becomes the focal identity rather than a generic Request Details title.

Keep compact actions aligned with that identity. Supplemental URL, metadata and tags form a concise supporting band. The summary can collapse without removing identity or actions. Detailed byte information remains in a closed popover, not an expanded permanent card.

Use quiet text tabs with a thin active indicator for Request, Response and conditional MCP/Info modes. Tabs are appropriate for these mutually selected contexts; the legacy raised treatment is not required. Within a content view, a compact Body/Headers/Query switcher is proposed instead of stacked full-width section bars. That interaction change must be tested against existing workflows, including cases where users inspect headers and body together. Do not silently lose information or state to achieve fewer visible containers.

The payload should start higher and occupy the largest uninterrupted area. Preserve section copy/collapse, JSON/source/preview handling, SSE frame navigation and MCP-specific content. Trace remains its own correlated-operation workspace with selected-step details.

## How to assess the revision

This is a project-specific design hypothesis informed by Interface Design and Unslop principles, not evidence that one layout is universally best. The UI/UX Pro Max navigation/disclosure searches did not return a verified match for these specific changes; unrelated breadcrumb/heading results were not adopted.

Check the revised image for actual two-line rows, compact list controls, clear navigation hierarchy, flat summary, restrained tabs and higher payload start. Then validate selection speed, long endpoints, action discoverability, header/body switching, mixed protocol operations and trace return in the isolated prototype. Compare both themes at the same state. Preserve all previous mock images.

Unslop application credit: Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0.
