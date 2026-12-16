# Navigation and detail tabs

20 November 2026. The primary navigation split is preferred by the user. The detail labels below are a recommendation for review, not an implemented rename.

## Confirmed foundation

Migrate from Tremor to owned shadcn/ui components and semantic tokens. Use shadcn Tabs for sibling views of one selected operation. Use ordinary route links for top-level destinations, styled consistently with the same design system. Do not implement cross-module navigation as an operation tablist or add a NavigationMenu dropdown merely because the library provides one.

## Primary navigation

Keep Request History, Insights, Statistics and Rules on the left, and Usage and Settings on the right. All remain direct links with active-route state. The left group represents daily investigation and automation; the right group represents administration. Connection, recording and import/export are controls, not additional navigation destinations, and need separate spacing.

The visual split is sound. Insights and Statistics may still need sharper descriptions if users cannot predict the difference; do not rename or merge their existing workflows without checking their content.

## Proposed detail labels

Request and Response are clear developer labels. MCP is a structured protocol view of the same exchange, while Request/Response retain the underlying transport information. Info is too vague; propose Metadata for the existing Inspectr guard/directive information, without inventing new data.

Recommended stable order: Request, Response, MCP when applicable, Metadata when available. Ordinary HTTP operations do not acquire an empty MCP tab. Hide unsupported capabilities rather than showing dead tabs. When moving to an operation that lacks the current view, use a valid fallback and preserve list position and selection.

Keep one restrained primary tab row. The user's latest correction requires independently expandable sections: use a multiple-open shadcn Accordion for Query parameters, Headers and Body, and applicable Response sections. Opening or closing one section must leave every other section unchanged. All headings stay visible and any combination of sections can remain expanded. This supersedes the earlier single-open interpretation. SSE event/source/JSON representations remain within the applicable response experience. Trace remains a dedicated timeline workspace with its own selected-step detail, reached through the trace action.

## Operations view choice

Offer Table and List as two presentations of the same operations. The proposed default Table uses one-line rows with column headers; List retains two-line rows for longer paths or narrow panes. An icon-only shadcn ToggleGroup at the right of the bottom pagination footer controls the choice. Give both icons accessible Table/List names and tooltips. Keep pagination buttons and current page number at the left, with operation count between pagination and view selection; omit the redundant Page 1 of 1 text. Remember the preference locally and retain the selected operation, filter/sort state and page when switching. Keep Search and icon-only Filter/Sync/Delete all together, plus per-item deletion, pagination and resizing in both views. The table header is now intentional; the earlier blanket removal of column headers applies to the two-line List presentation only.

Use a real shadcn Tabs composition with keyboard focus and selected-state semantics. Preserve deep-link/restoration behavior, conditional badges and the existing copy/replay actions. Do not mistake a thin underline or a different component library for evidence of good task flow.

## References and interpretation

- [Vercel Geist Tabs](https://vercel.com/geist/tabs): sibling views within a page support the local-view tab model.
- [Linear UI refresh](https://linear.app/changelog/2026-03-12-ui-refresh): consistency and subdued navigation support the hierarchy goal, not copying Linear's layout.
- [Cloudflare One navigation update](https://developers.cloudflare.com/changelog/post/new-cloudflare-one-navigation-and-product-experience/): task-oriented grouping supports reviewing destination labels.
- [shadcn Tabs](https://ui.shadcn.com/docs/components/tabs): implementation foundation for operation views.

These sources support the principles. The proposed labels and exact left/right split are Inspectr-specific design judgments that still need interaction validation.

## Compact density refinement

After reviewing the live prototype, the user requested a smaller overall scale. Use 13px chrome/code, 14px tabs and section labels, 16px operation identity, a 48px header, 32px controls, 36px table rows, 40px detail tabs and 16px pane gutters. Keep two panes above 900px where usable. At narrow operations widths, prioritize Path over the Time column; time remains available in the two-line List and selected operation metadata. This supersedes the original prototype sizing without changing navigation or control placement. See [measured density](prototype/qa/density/after-metrics.json).

Latest footer refinement: remove the Operations panel width button and preset menu. Put the icon-only query-display control next to the icon-only Table/List choice in the bottom pagination footer. Keep drag/keyboard resizing and double-click reset. Per-row deletion appears on hover or keyboard-visible focus; devices without hover retain a visible delete control.

Day grouping: preserve the original centered YYYY-MM-DD marker and thin separators before the first visible operation and whenever the date changes. Apply it to Table and List after the current filter/sort/page selection, without counting separators as operations. Repeat the date at page starts to retain context.
