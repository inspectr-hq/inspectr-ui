# Implemented light-mode refinement

Date: 21 November 2026. Scope: isolated prototype. Based on the user's approval of the [light-mode review](light-mode-review.md). Visual acceptance remains pending user review; dark-mode alignment is deferred.

## Changes

- Self-hosted IBM Plex Sans interface fonts at weights 400, 500, 600 and 700, and JetBrains Mono for payloads, header values and existing technical fields. Browser font loading was verified, not inferred from the stylesheet. Interface text remains 13px, metadata 12px and operation identity 16px.
- A 32px neutral table-heading band with 12px semibold labels, preserving 36px operation rows and centered day markers.
- Quiet 28px desktop pagination and footer presentation controls. Current-page emphasis remains clear; hover, keyboard focus, accessible names and icon tooltips remain. Coarse-pointer/no-hover controls retain 32px targets.
- Semantic owned shadcn Badge variants for protocol, protocol category, authentication and streams. MCP uses sky, authentication uses blue with a shield icon, SSE uses teal with a stream icon, and ordinary tags remain neutral. Badge text is 12px. The existing badge actions still open MCP or Metadata.
- One bordered Query/Headers/Body group with neutral semibold header strips, subordinate counts and consistent content insets. Each section continues to open and close independently. Copy remains attached to the Body header.
- Neutral section titles reduce competition with selected navigation, active tabs and Replay. The first pass also neutralized methods; the user's follow-up supersedes that treatment, as recorded below.

The existing dark palette and density were not redesigned. Its font and badge token mappings retain the earlier treatment pending light-mode acceptance. Shared component markup is preserved across modes; this is not a claim of pixel-identical dark screenshots.

## Visual evidence

- [Before/after at matching viewport and state](prototype/qa/light-polish/comparison.png)
- [Default](prototype/qa/light-polish/01-default.png) and [all request sections expanded](prototype/qa/light-polish/02-expanded.png)
- [Table at 1024px](prototype/qa/light-polish/table-1024.png), [List and expanded details at 1024px](prototype/qa/light-polish/expanded-1024.png), [narrow details](prototype/qa/light-polish/expanded-430.png)
- [HTTP](prototype/qa/light-polish/http.png), [SSE](prototype/qa/light-polish/sse.png), [MCP over SSE](prototype/qa/light-polish/mcp-stream.png), [trace timeline](prototype/qa/light-polish/trace.png)
- [Rendered font/control measurements](prototype/qa/light-polish/metrics.json) and [layout measurements](prototype/qa/light-polish/layout-metrics.json)

All original generated mocks and the pre-refinement review captures remain preserved. The prior V7 and density comparisons are historical references. Current refinement evidence is under `prototype/qa/light-polish/`.

## Verification

- Existing 16 workflow scenarios passed before the styling edits and again after them. This covers independent expansion, hover/keyboard row deletion, resize, selection, footer preferences, trace navigation and protocol-aware content.
- Existing automated accessibility scans: zero reported violations for expanded desktop light, desktop dark and narrow light. These scans are not a full accessibility certification.
- Inspected default and expanded light screenshots, before/after comparison, small desktop, narrow detail, SSE and trace states. Measured layout checks at 1486, 1280, 1024 and 430px show no page, operations-pane or footer overflow; actions remain contained. Payload source retains its own intentional horizontal scrolling.
- Measured text contrast: MCP 6.38:1, MCP category 6.88:1, authentication 6.81:1, SSE 6.55:1, table labels 7.81:1, section titles 15.53:1.
- Formatting, prototype build and four starter packaging checks pass. The existing JavaScript chunk-size advisory remains, approximately 507 KB before gzip.
- Production source, dependencies, Storybook and build configuration remain untouched. Capture/replay/sync actions still use local fixtures. Secondary modules remain links to existing Storybook screens.

Suggested checkpoint: `feat(prototype): refine light-mode hierarchy and typography`.

## Follow-up: connected operation borders and recognizable request colors

The user approved the fonts but found the white feed side gutters disconnected the borders and objected to removing request colors. The light Table/List feed now reaches both panel edges, including column-heading surfaces, selection, row borders, day separators and the footer divider. Toolbar, cell contents and footer controls retain internal padding (16px desktop, 12px narrow).

HTTP methods restore the original source's hue distinctions: GET blue, POST teal, PATCH orange and DELETE red. Shades are slightly darker than the original to preserve contrast over selection and hover surfaces. Request paths and the detail URL are blue. The approved IBM Plex Sans and JetBrains Mono fonts remain unchanged. Method labels and status numbers preserve meaning alongside color, following ui-ux-pro-max's verified Color Only guidance.

During visual inspection, narrow tables showed unused columns because date cells always spanned six columns after CSS hid Time/Duration. At 430px this left 180px unused and prematurely truncated paths. The date-cell span now tracks actual visible headings as the panel resizes or the user switches views. A regression assertion failed before the fix (180px unused) and passes afterward (less than 1px rounding).

- [Current Table](prototype/qa/feed-refinement/table-1486.png) and [List](prototype/qa/feed-refinement/list-1486.png)
- [Small desktop Table](prototype/qa/feed-refinement/table-1024.png) and [narrow Table](prototype/qa/feed-refinement/table-430.png)
- [Measured geometry and rendered colors](prototype/qa/feed-refinement/metrics.json): both feed edges match their panel; no page, pane or footer overflow at 1486, 1024 and 430px in either presentation.
- Current verification: all 17 workflow scenarios, three automated accessibility states, formatting and prototype build pass. Selected-row contrast: GET 5.83:1, POST 5.20:1, PATCH 5.19:1, DELETE 5.68:1 and paths 6.42:1. Historical screenshots remain preserved. Dark styling and production source remain unchanged by this follow-up; the responsive date-span correction is shared.

Suggested checkpoint: `fix(prototype): connect feed borders and restore request colors`.
