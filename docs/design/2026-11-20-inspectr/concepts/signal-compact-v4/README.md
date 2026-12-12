# Compact controls with the original detail header

Additional revision,20 November2026. The cobalt dark/light palette remains selected. This revision implements the user's requested visible compactness changes in the mock images; it is not a production implementation.

## Visible changes

- Search and three icon-only Filter, Sync and Delete all buttons share one list-toolbar row.
- The Status/Method/Path column-header band is removed. Query-parameter visibility remains beside the date grouping.
- Request-details actions return to the original header's first row: compact trace/export, copy and replay split buttons, refresh and collapse.
- The original request-details hierarchy is retained: heading/badges, identity, URL, one metadata line and tags. The size popover is closed rather than replaced by an expanded Request info section.

Pagination, per-row delete, the central resize grip, conditional badges, Info/MCP tabs, payload copy and body collapse remain visible. The fixture is a synthetic MCP operation with guard metadata and trace membership so its conditional controls can be reviewed.

## References

- [Revised dark mock](signal-compact-dark.png)
- [Matching light mock](signal-compact-light.png)
- [Full generation prompts](prompts.md)
- [Original panel review](../../original-panel-review.md)
- [Functional parity specification](../../functional-parity.md)

Earlier mocks and screenshots remain in their original files. This folder is an additional version. Visual review does not prove functionality, accessibility or exact pixel colors. Generated date formatting and JSON typography are illustrative; the future prototype must use valid fixtures and consistent locale formatting.

Visual checks completed for both returned images: the three list actions are icon-only and beside Search; the Status/Method/Path heading band is absent; the detail action cluster is compact and on the original summary's first row; no expanded Request info block is present. Per-row deletion, bottom pagination, resize grip, badges and metadata remain visible. Both raster files are 1487 x 1058.
