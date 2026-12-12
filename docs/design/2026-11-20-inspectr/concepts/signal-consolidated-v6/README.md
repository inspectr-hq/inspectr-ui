# Consolidated Signal decisions, v6

20 November 2026. Static design references, not a production implementation. Earlier mockups are preserved.

Superseded by [footer refinement v7](../signal-footer-v7/README.md), which moves the view toggle to the bottom, makes it icon-only, and removes Page 1 of 1.

## Current decisions represented

- Signal cobalt dark/light styling, flat inspector and compact detail actions.
- Operations on the left, adaptive details on the right; visible separator grip.
- Direct primary links: Request History, Insights, Statistics and Rules left; Usage and Settings right.
- Search with icon-only Filter, Sync and Delete all beside it.
- Table/List view choice, with a proposed default one-line Table and visible column headers. List retains the two-line presentation as its alternate design contract.
- Per-row deletion and bottom pagination remain visible.
- Request/Response/MCP/Metadata text tabs; Metadata is the previously recommended replacement for Info, shown for review.
- Single-open accordion for Query parameters, Headers and Body. All headings remain visible; only Body is open in this reference. Opening another section closes the previous one; the open section can also close.
- Conditional badges, inline timestamp/duration/size information, size-popover trigger, tags, trace entry, copy/export/replay and summary collapse remain part of the design.

## Scope and remaining work

This reconciles the recent layout decisions; it does not establish that all Inspectr workflows have been designed or validated. The alternate List state, collapsed summary, size popover, SSE inspection, structured MCP content and dedicated trace workspace still need matching prototype/design states and interaction checks.

The generated table does not visibly show the list query-parameter display toggle, although that capability remains required by the functional parity specification. Restore a named table-header/view control in implementation; do not remove it based on the raster. Generated JSON/date formatting are illustrative and must be replaced with valid deterministic fixtures in the prototype.

Use owned shadcn/ui Tabs, a single-open Accordion and Table/List selection controls, consistent semantic tokens, and accessible names for icon-only actions. Remember view preference locally and retain selection, filters, sort and pagination across layout changes. Both themes must support the same capabilities.

The image demonstrates one state, not the behavior of its controls. Production code remains unchanged.

- [Dark reference](signal-consolidated-dark.png)
- [Light reference](signal-consolidated-light.png)
- [Generation prompts](prompts.md)
- [Navigation and tabs specification](../../navigation-and-tabs.md)
