# Signal workflow refinement: dark and light

Superseded as the latest reference by [consolidated v6](../signal-consolidated-v6/README.md), which incorporates the later Table/List and single-open accordion decisions. This pair remains preserved for inspiration.

Proposed visual references,20 November2026. Both images were inspected for the user's requested changes. All earlier mock files remain preserved.

Current status: this remains the latest rendered pair, but is not a final approved mock. The subsequent correction to allow Query/Headers/Body to expand simultaneously is not yet pictured. Renaming Info to Metadata is recommended but also not pictured. Separate SSE and dedicated trace visual references and the interactive prototype are still outstanding.

- [Dark mock](signal-workflow-dark.png)
- [Light mock](signal-workflow-light.png)
- [Design rationale and interaction tradeoffs](../../signal-workflow-refinement.md)
- [Generation prompts](prompts.md)

## Visible corrections

Both images restore two-line operation rows: method/path on the first line, status/time/duration on the second. Search shares one compact row with icon-only Filter, Sync and Delete all. The verbose list date/header is replaced by a quiet Today group and query-parameter toggle.

Global navigation groups Request History, Insights, Statistics and Rules, while Usage/Settings and operational utilities sit to the right. Every module remains a direct link; no module dropdown or persistent sidebar is introduced.

The inspector summary is flat, with endpoint/status as the focal identity, compact actions, conditional badges, URL, inline metadata and tags. The generic Request Details title and outlined top card are removed. Request/Response/MCP/Info use text tabs; a smaller Body/Headers/Query switcher replaces the stacked large disclosure bars. Payload content starts higher than in v4.

Pagination, per-item delete, resize grip, trace entry, metadata/size information, badges, header collapse and body copy/collapse remain represented. Actual functionality is not proven by these raster images.

## Limits and next validation

This is a candidate rather than a claim of best UX. The content-switcher change must be checked against workflows that need headers and body together. MCP, SSE and dedicated trace states still require prototype validation. Generated JSON text and date formatting must be replaced by valid deterministic fixture data; image-generation artifacts are not behavior specifications. Both images are 1487 x1058. Production code is unchanged.
