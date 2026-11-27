# Prototype Instructions

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

## Inspectr prototype decisions

- Keep Trace recognizable with the original timeline SVG from production RequestDetailActions, a visible label and blue accent. Copy and Replay menus use icons, content-based width and single-line labels. Connected opens endpoint, channel and access-code configuration; prototype connection actions stay local to the session.

- Keep the per-row hover delete action compact: 24px button width, 4px trailing gutter and a 28px table action column. List view uses a 4px gap before the delete action. Retain row-hover and keyboard-focus visibility and the existing row height.

- Default the desktop Request History split to 33% operations and 67% request details, matching the original. Double-clicking its divider resets to the same 33/67 split. Preserve drag/keyboard resizing, minimum usable pane sizes and the separate trace layout.

- Keep an active-filter count badge on the operations header's compact filter icon. Count populated fields as in the original, so multiple statuses count as one and an additional method counts as a second field. Exclude sorting, hide the badge at zero, retain active-button styling and make the count accessible to screen readers.

- MCP Output copy belongs at the right of its representation tab row, not in the Output collapse header. Use one compact copy action whose value and accessible name follow the active Structured content, Content items or Raw content tab; retain equivalent behavior for catalog output. Apply this consistently in history and tracing. Copying must not collapse Output or switch tabs.

- Trace timeline bars should retain the brighter, positive original palette. Use emerald success, amber 4xx, rose 5xx, blue redirects/group duration and slate pending, with matching status dots and pale slate tracks. These are chart colors, separate from badge text, active-state and MCP category tokens. Preserve bar positions, widths and current light selection; defer dark alignment.

- Restore the filter panel design from before the rejected hierarchy refinement. Keep the bordered section headers, blue outlined Reset buttons and existing section resets. The later plain primary headings, indented subgroup rail and renamed visible reset actions were rejected on 23 November; do not reapply them without a new direction.

- Follow-up direction after the revert: make the Sorting and Filters primary bars span the drawer width, with a slightly stronger neutral background. Keep their text/actions inset and the filter subgroup headers and fields within the normal 16px gutter. Preserve the restored typography, reset buttons and behavior.

- Light-mode active states must stay blue, per the 23 November clarification. Use a brighter action blue and a much lighter selection tint so muted MCP tool badges remain distinct. Preserve blue tools, green resources, indigo prompts and existing HTTP method/path colors. Selection must retain structural cues (underline/left marker), not depend on hue alone. Dark-mode alignment remains a later review.

- Operations filtering must preserve the original Filter & Sort workflow: left drawer, immediate application, independent sort field/direction and filter persistence preferences, searchable multi-select HTTP statuses/methods/tags and conditional MCP tool/resource/prompt/method/category options, preset/custom time ranges, path, duration and host, with separate section resets. Preserve the compact icon trigger beside Search. Sorting alone must not count as an active filter.

- Keep SSE response examples in default history: `/events/checkouts` (four events, including malformed data) and `/mcp/stream` (MCP over SSE). SSE operations open Response by default. Captures with SSE frames show an SSE badge that opens their Response stream, including MCP captures.

- Preserve the original MCP category icons with their colors: Hammer for tools, File for resources, MessageSquare for prompts, Server for session/system operations. Use them consistently in MCP identity/method/category badges, definition titles and trace row/detail badges. These category icons are distinct from the supplied MCP protocol logo.

- MCP samples belong in the default Request History operations list. Show tool call, tools list, resources list and prompts list there and open MCP inspection on selection. Remove the separate Prototype examples control; it was an unnecessary navigation layer. This supersedes the earlier sample-switcher decision.

- Paired live MCP references supplied on 22 November: `c05eca3a-d8d3-4ecb-803c-7e707428ef94` is a `tools/call` execution of `search_tags`, with Input arguments and Structured content / Content items / Raw content output. `11178c60-546a-427b-8a2c-d259acd52a1b` is a `tools/list` response containing 32 tool definitions. Keep execution inspection and discovery definitions as distinct method-aware views under the shared MCP identity and panel system. Their reference screenshots are in `qa/mcp-reference-pair/`.

- Request-type badge icons: use the supplied `src/assets/mcp.svg` for MCP, Lucide Braces for ordinary API requests, and Lucide Webhook for webhook captures. Keep visible text labels and existing category colors. Webhook identity uses explicit capture kind or source metadata, not URL guessing.

- The user explicitly likes the separate Input and Output panels. Preserve that composition and independent collapse behavior while enriching tool definitions and category colors.

- MCP category colors are a durable navigation cue: tools use blue, resources green, prompts indigo, matching the original method-color families. Apply semantic tokens consistently to identity/method/category badges, retaining text labels.

- MCP discovery depth: the live tools/list capture supplied on 22 November contains 32 rich tool definitions. Preserve human titles and machine names, complete descriptions, behavior annotations, parameter/required counts, parameter types and constraints (including default false/null/zero), output-schema counts, metadata-key counts and copyable raw definitions. Input parameters should be visible initially. Keep a rich tools/list sample directly reviewable; a single tools/call sample is not evidence of discovery parity.

- Request-details follow-up: MCP and Metadata tabs should retain the original inspection depth. Use original McpContent and MetaContent stories as references for MCP identity/method/category, token counts, arguments and output representations, and captured Guard/directive fields. Apply the approved compact light styling and independently expandable sections; generic capture metadata is not a substitute for Inspectr fields.

- The selected visual source is Signal footer V7, with matching light and dark modes.
- Keep operations left and selected details right; no permanent application navigation sidebar.
- Keep direct top links split between Request History/Insights/Statistics/Rules and Usage/Settings.
- Keep icon-only Filter, Sync and Delete beside Search. Preserve per-row deletion and panel resizing.
- Table is the proposed default, with one-line rows and headers. List provides two-line rows. Place the icon-only Table/List choice in the bottom pagination footer. Do not show Page 1 of 1.
- Use independently expandable Query/Headers/Body sections. Opening or closing one must not toggle any other section; any combination may stay open. This supersedes the earlier single-open preference. Keep compact detail actions, conditional badges, metadata and trace access.
- Preserve all earlier mock images. Keep production source and dependencies untouched during this prototype phase.

- Density feedback: keep a compact desktop workbench. Target 13px chrome/code, 14px tabs/sections, 16px operation identity, a 48px top bar, 32px controls, 36px table rows, 40px detail tabs and 16px pane gutters. Keep two panes above 900px where usable; retain all actions and keyboard access.

- Footer refinement: remove the Operations panel width button and preset menu. Keep drag/keyboard resizing and double-click reset. Place the icon-only query-display toggle beside Table/List in the bottom footer. Show per-row delete only while the row is hovered or has keyboard-visible focus; retain accessible deletion on devices without hover.

- Preserve the original centered YYYY-MM-DD day marker with thin dividers between date groups in both Table and List. Show the current day context at the start of each page, keep counts/pagination based on operations, and keep request metadata dates consistent with their group.

- Show the operation count only in the pagination footer. Do not restore the duplicate top count or reserve an empty band for it. Keep Clear filters available when filters/search are active.

- Light-mode polish approved on 21 November 2026: IBM Plex Sans UI with JetBrains Mono code, semibold table headings on a neutral band, quieter 28px desktop pagination, colored protocol/authentication badges, and one bordered group for independently expandable payload sections. Preserve compact density. Establish the light design first; defer dark-mode alignment until user acceptance. The approved light-mode review supersedes the historical V7 image for these details.

- Follow-up light-mode feedback: keep the approved fonts. Operation rows, heading bands and separators should reach the panel edges instead of floating between white side gutters. Keep padding inside toolbar/cells/footer. Restore recognizable HTTP method colors (GET blue, POST teal, PATCH orange, DELETE red) and blue request paths; the earlier neutralization of methods is superseded.

- The user accepted the refined light Request History appearance and prefers original tracing. Use TracingApp and TraceTimelineMode as the trace structural reference: collapsible groups, operation timing bars, trace context, filters/refresh, resizable panes and distinct HTTP/MCP inspectors. The flat three-step prototype and raw-only details are incomplete, not the approved trace direction. Carry over the approved fonts, compact density, semantic colors and shadcn primitives while retaining the original inspection workflow. See `../trace-review.md`.

- The grouped tracing restoration is implemented for representative HTTP, MCP and MCP/SSE fixtures. Preserve this structure and the Properties-led, independently expandable protocol inspectors. Use `../tracing-refinement.md` and `qa/trace-restored/` for current evidence; `qa/trace-review/` records the historical simplified version. The prototype remains local and is not complete production trace parity. Trace URLs identify the originating request; returning retains that request and its page. Do not change the approved Request History visuals while refining tracing.

- Tracing follow-up: keep the overall 56% timeline split, but restore the original emphasis on timing bars (65% of wide desktop rows, adapting down at narrower panel widths to protect paths). Raw HTTP inspection uses two visually separate, independently expandable Request and Response groups, each retaining its own headers/body. Do not combine all four sections into one undifferentiated group. Preserve SSE transport within Response.
