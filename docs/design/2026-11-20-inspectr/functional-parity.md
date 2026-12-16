# Signal Workbench: functional parity corrections

MCP/Metadata follow-up, 21 November: [restored request-details inspection](mcp-metadata-refinement.md) retains original section structure, token estimates, output representations, Guard fields and directives in the light prototype. The report lists representative coverage and remaining production parity limits.

Tracing review, 21 November: the user prefers the original grouped trace explorer. The simplified prototype is not the approved trace direction or evidence of full trace parity. Restore the original grouped timeline, metadata, filters/refresh, resize and protocol-aware inspectors using the approved light styling and shadcn foundation. See [original versus prototype](trace-review.md).

Restoration implemented: [representative grouped tracing workflows](tracing-refinement.md) are available in the isolated prototype for HTTP, MCP and MCP over SSE. The report identifies production-parity limits explicitly; visual acceptance remains pending user review.

Current decision overlay: [footer refinement v7](concepts/signal-footer-v7/README.md) supersedes earlier layout prescriptions in this historical checklist. Offer icon-only Table/List in the bottom pagination footer, omit Page 1 of 1 (proposed default Table with one-line rows and headers; alternate two-line List), retain the primary-navigation split, and use independently expandable Query/Headers/Body sections as the user's latest correction (opening or closing one leaves the others unchanged). The control-preservation requirements below still apply.

Latest visual direction: [Signal workflow refinement](signal-workflow-refinement.md). Preserve the control/behavior matrix below, but restore two-line operation rows and avoid copying the original card, generic heading or raised-tab treatments. The original screenshots remain behavior references. The v4 visual is not accepted as the finished redesign.

Date: 20 November 2026. The user prefers the cobalt dark/light pair and direct top-level navigation. This specification corrects omissions in the palette-only mocks. No production code changes are authorized by this artifact.

Latest correction: the user rejected the cluttered v3 request-details composition. [The original panel review](original-panel-review.md) is the structural source of truth. Retain its compact header/action group, inline metadata, size popover and collapsed state; apply Signal styling without the added expanded Request info section.

The [v4 compact dark/light mocks](concepts/signal-compact-v4/README.md) now visibly apply the requested compact control layout. They supersede the earlier enlarged functional mock as the visual reference, while preserving it as exploration history.

## Navigation decision

Remove the Request History module dropdown. Keep Request History, Insights, Statistics, Usage, Rules and Settings as direct top-level links. Preserve active state, existing hash routes, capability gating and unread indicators. Keep View trace prominently available for trace-linked operations; do not conflate the trace workspace with a metadata tab. Mock configuration remains reachable through Settings > Mock.

This decision supersedes earlier recommendations to consolidate modules behind a menu. Earlier mock files remain preserved for inspiration. Copy-format and replay-target dropdowns serve different purposes and retain their existing functionality.

## Explicit control mapping

| Existing function | Revised location and behavior | Source |
| --- | --- | --- |
| Filter and sort | List toolbar, named Filter & sort trigger, active filter count, existing slide-in controls | RequestList and RequestListSidePanel |
| Sync operations | Visible Sync action in list toolbar; pending/disabled feedback; retain existing sync semantics | RequestList |
| Delete all / delete filtered | Visible Delete all action in list toolbar; confirmation distinguishes all operations from the current filtered set | RequestList and DialogConfirmClear |
| Query-parameter visibility | Icon-only query-display toggle beside Table/List in the bottom footer; retain its tooltip, accessible name and persisted state | RequestList |
| Date grouping, status, method, path, time, duration | Preserve readable list columns/two-line rows; adapt to actual pane width | RequestListItem |
| Delete one operation | A trailing row action revealed on hover or keyboard-visible focus; visible without hover on touch devices; keyboard-accessible with an operation-specific name | RequestListItem |
| Pagination | Persistent bottom edge of the list pane; previous/page/next controls; correct bounds and disabled states; not replaced by infinite scrolling | ListPagination |
| Drag resize | Visible grip on the list/detail divider; drag, double-click reset and an accessible keyboard/pointer alternative | PanelResizer |
| Export selected operation | Explicit Export JSON action in the details toolbar, respecting export capability | RequestDetailActions |
| Copy variants | Copy cURL split action; menu retains Copy Proxy cURL when available and Copy Operation | RequestDetailActions |
| Replay targets | Replay split action; original host and Inspectr target remain explicit, with unavailable state when no proxy exists | RequestDetailActions |
| Refresh selected operation | Explicit Refresh control in the details toolbar, distinct from list Sync | RequestDetailActions |
| View trace | Visible named action when the selected operation has a trace, preserving the selected operation in its deep link | RequestDetailActions |
| Collapse / expand request summary | Named chevron control at the right edge of the details header; collapse summary metadata, not the payload viewer or whole pane | RequestDetail |
| Request metadata | Expanded header retains full URL and copy, received timestamp, duration, response size and proxy information where available | RequestDetail |
| Size breakdown | Named size-info trigger preserves request and response totals, headers and body bytes in the original compact popover, not a permanent content section | RequestDetail |
| Auth badge | Guard Token, Guard Key, API Key, Basic Auth, Bearer or Auth as appropriate; click reveals the corresponding guard metadata or request header | AuthIndicator |
| MCP badge | MCP/category badge when applicable; click opens MCP details; do not add to ordinary HTTP operations | McpIndicator |
| Tags | Existing tags and permitted removal actions; preserve the existing confirmation behavior and errors | RequestDetail and TagPill |
| Request / Response / Info / MCP views | Request and Response remain; Info appears for Inspectr guard/directive metadata; MCP appears for MCP operations | RequestDetailsPanel |
| JWT inspection | Retain Decode affordances for detected JWT headers and the decoded-token dialog | RequestContent |
| SSE and previews | Preserve event frames, JSON/source modes, expansion and content-type-specific previews | ResponseContent and SseFramesViewer |
| Recording and unread badges | Preserve recording count when active and Request History unread indicator independently from connection state | RecordingToggle and Workspace |

The table defines preservation requirements, not claims that a raster mock or prototype already implements every action.

## Expanded and collapsed details

### Compactness refinement

The user requested a single list control row: Search followed by icon-only Filter, Sync and Delete all buttons. Use consistent 32px controls, visible focus, accessible names and tooltips. Remove the Status/Method/Path column-header band; retain the query-parameter toggle beside the date grouping so its function is not lost.

Return detail actions to the original compact header group: a small conditional trace action, icon-only Export JSON, compact Copy cURL and Replay split buttons, and icon-only Refresh and Collapse/Expand. Keep each action individually reachable, with names/tooltips where labels are omitted. Preserve applicable badges, inline request information and the bottom list pagination. The earlier larger labeled toolbar and expanded Request info section remain preserved explorations, not structural targets.

Expanded state keeps the operation identity, all applicable badges and actions, URL, received time, duration, size/proxy information and tags visible. The size breakdown is available without replacing the request/response payload views.

Collapsed state retains method/path/status, auth/MCP indicators, applicable actions and a named Expand request details control. Supplemental metadata and tags collapse so the payload gets more height. Do not collapse the entire right pane or remove the operation identity.

Keep the original title/badges-left and compact-actions-right relationship at desktop widths. At constrained widths, adapt without losing actions or causing horizontal page overflow. Icon-only controls require names and tooltips; routine actions must not vanish because a container is narrower.

## Revised mock state

Use one synthetic representative MCP tool-call operation with Inspectr guard metadata and trace membership to demonstrate conditional badges, Info/MCP tabs and View trace without implying they appear on every operation. Use the same state in dark and light images. This deliberately extends beyond the earlier HTTP-only color comparison.

The left list still contains the HTTP, webhook, failed and MCP operations. Show the selected MCP row, a delete control on every row, Sync/Delete all in its toolbar, the query-parameter toggle, a bottom pagination footer and a visible separator grip. Keep the UI data coherent: a four-item fixture has Page 1 of 1 with disabled previous/next; a later prototype must also demonstrate multi-page data.

The revised header must return to the original inline timestamp/duration/size/proxy metadata and size popover, with compact action controls beside the header. Do not use the v3 expanded Request info section or large labeled action row. Capture expanded, collapsed and size-popover states to make parity reviewable. A screenshot does not prove dragging, menus, deletion or loading behavior.

## Review and prototype gates

1. Review the revised dark/light pair for the control locations above. Preserve all earlier screenshots and mocks.
2. Prototype the selected pair with functional list sync simulation, scoped deletion confirmations, per-row deletion, pagination, resizing, header collapse, actions, badges and metadata disclosures.
3. Exercise transitions among HTTP, MCP and SSE, then trace navigation and return, rather than validating only one static frame.
4. Compare the rendered prototype with the revised visual target at the same theme, operation, viewport and expansion state. Record any mock discrepancies rather than silently dropping controls.

Accessibility: resizing needs keyboard support and a non-drag pointer alternative; row deletion must not be the only tab stop or overlap the row-selection action. Pagination and active tab/row states must be announced. Destructive confirmations must identify whether they affect all operations or filtered results. Prototype deletes and replay remain local simulations, never real API actions.

Suggested review checkpoint: `docs: preserve Inspectr controls in Signal redesign`
