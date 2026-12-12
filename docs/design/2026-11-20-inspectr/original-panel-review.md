# Return to the original request-details hierarchy

Status update: the user subsequently rejected the v4 result as too close to the original visually. Preserve this review as evidence of existing functionality and behavior. The [Signal workflow refinement](signal-workflow-refinement.md) now proposes a flat summary and quieter tabs while retaining the compact actions, conditional information, collapse and size-popover behavior documented here. This historical review is not a requirement to copy the original card or tab styling.

Date: 20 November 2026. Reviewed directly in the existing Workspace Storybook after the user rejected the increasingly cluttered request-details mock. Compact mock generations were stopped. No production code changed.

## Decision

Retain the original request-details composition and behavior. Apply the selected Signal cobalt light/dark styling to that structure rather than reorganizing the summary into new sections. The added full-width action row and expanded Request info section in the v3 mocks are superseded; those images remain preserved for inspiration.

Keep the user's separate list refinements: Search plus icon-only Filter/Sync/Delete all in one row, no Status/Method/Path header band, per-row delete, bottom pagination and a visible resize grip. Keep the direct top-level navigation links. These list/navigation decisions do not justify expanding or restructuring the request-details summary.

## Fresh evidence

Source: `http://127.0.0.1:6006/iframe.html?id=apps-workspace-workspace--default&viewMode=story`, selected `op-mcp-inventory`. Captured at 1440 x 1024. Dates and zero-byte sizes shown are the existing fixture values, not substituted production data.

| Step | Observed state | Health and implication | Evidence |
| --- | --- | --- | --- |
| 1 | Expanded summary | Clear compact grouping; retain the original header/action relationship | [Full screen](audit/original-panel-review/01-original-expanded.jpg), [header detail](audit/original-panel-review/02-original-expanded-header.jpg) |
| 2 | Click Collapse request details | Preserves identity, MCP badge and action group while giving content more height | [Full screen](audit/original-panel-review/03-original-collapsed.jpg), [header detail](audit/original-panel-review/04-original-collapsed-header.jpg) |
| 3 | Expand summary, open size information | Request/response byte breakdown is an overlay; it does not permanently push payloads down | [Full screen](audit/original-panel-review/05-original-size-popover.jpg), [popover detail](audit/original-panel-review/06-original-size-popover-detail.jpg) |

Every screenshot was saved and reopened in this review. This verifies the observed summary-collapse and size-popover interactions, not all protocol/action behaviors or accessibility compliance.

## Original expanded structure to preserve

![Original expanded request summary](audit/original-panel-review/02-original-expanded-header.jpg)

1. First row: Request Details title and applicable auth/MCP badges on the left; compact action group and collapse chevron on the right.
2. Method, path, status code and status text on the request identity row.
3. Full URL with its copy affordance.
4. One quiet metadata line: received timestamp, duration, response size, size-info popover trigger and proxy context when available.
5. Compact tag row when tags exist.
6. Request/Response and conditional Info/MCP tabs immediately below the summary, followed by the original content-specific sections.

Do not add a permanently expanded Request info card, an always-visible byte table, a separate trace-ID band or an additional full-width action toolbar. If useful new information is proposed later, it must not displace this working hierarchy without review.

## Original collapsed structure to preserve

![Original collapsed request summary](audit/original-panel-review/04-original-collapsed-header.jpg)

One compact row retains method/path/status, applicable badges, actions and the expand affordance. Supplemental URL, metadata and tags collapse. The request/response content and its own section controls remain separate from summary collapse. Preserve the stored collapse preference and sensible layout when a trace action or auth badge is present.

## Size information stays in a popover

![Original request and response size popover](audit/original-panel-review/06-original-size-popover-detail.jpg)

Keep separate request and response totals, headers and body sizes. The redesigned trigger needs a clear accessible name and visible keyboard focus; the underlying information architecture remains the same. The Info tab continues to represent Inspectr guard/directive metadata; it does not replace the size popover or become a new generic Request info page.

## Compact action contract

Keep the original grouped treatment: conditional trace action, icon-only Export JSON, compact copy split button, compact replay split button, icon-only selected-operation refresh and icon-only summary collapse/expand. Retain all conditional copy/replay choices and capability gates. At desktop widths these belong alongside the original header, not in a separate oversized action region. Use accessible names/tooltips for icon-only controls.

The new colors, type roles, spacing consistency and shadcn implementation should improve legibility and consistency while retaining this arrangement. Conditional auth/MCP badges, tag editing, protocol-aware details and trace navigation remain mandatory.

## Next visual/prototype target

Use the selected Signal cobalt palette references for visual language and these original screenshots for request-details structure and states. Compare the expanded and collapsed summary regions directly before accepting a new mock or prototype. Do not use the v3 expanded-information layout as the structural target. All earlier mocks remain available; no replacement or deletion is necessary to establish this correction.

Suggested checkpoint: `docs: preserve original request details layout`
