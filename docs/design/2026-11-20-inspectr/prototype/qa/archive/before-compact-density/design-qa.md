Historical initial prototype review, superseded by the compact-density refinement. Image links point to the adjacent archived captures.

# V7 prototype design QA

Date: 20 November 2026.

## Source, viewport and state

- Source visual truth: `../concepts/signal-footer-v7/signal-footer-light.png` (1486 x 1058 pixels) and `signal-footer-dark.png` (1487 x 1058 pixels).
- Implementation: [light](implemented-light.png) and [dark](implemented-dark.png), at the same respective CSS viewport dimensions and deviceScaleFactor 1. No density resizing or browser chrome is included.
- State: four-operation reference fixture, first MCP tool call selected, expanded summary, Request active, Query/Headers closed and Body open. The functional default adds a second page of protocol fixtures; the reference query selects the four-row matching state.
- Full-view comparison: [light](comparison-light.png), [dark](comparison-dark.png). Each combines the actual source and rendered prototype side by side.
- Focused comparison: [light inspector](comparison-inspector-light.png), [dark inspector](comparison-inspector-dark.png), [light footer](comparison-footer-light.png), [dark footer](comparison-footer-dark.png). The focused inspector uses the same 910 x 520 crop from each source, at 1:1 pixel density. Comparison labels add a 32px band outside the content.
- Extra rendered states: [List](list-light.png), [collapsed summary](collapsed-light.png), [size popover](size-popover-light.png), [trace](trace-light.png), [SSE](sse-light.png), [MCP over SSE](mcp-stream-light.png), [narrow details](narrow-details-light.png), [narrow operations](narrow-operations-light.png).

## Findings and iteration history

| Severity | Finding | Fix and post-fix evidence |
| --- | --- | --- |
| P2, resolved | The first view-toggle implementation did not show the cobalt selected state because Tooltip composition changed the data-slot attribute. | Style the actual radio semantics and aria-checked state. Both final footer comparisons show the selected Table icon. |
| P2, resolved | Generated badge fixed heights compressed status and protocol labels relative to the target. | Owned status and protocol styles now use explicit minimum heights and consistent padding. See both focused inspector comparisons. |
| P2, resolved | At 430px, the actions could exceed the inspector width, and Settings required horizontal navigation scrolling. | Hide only action text at small widths while preserving accessible labels; allow direct navigation groups to wrap. Final narrow captures and bounding-box assertions show the collapse control and Settings within the viewport. |
| P1, resolved | A click-based width selector nested inside the interactive resize separator failed the automated nested-interactive rule. | Keep the grip noninteractive inside the separator and put the separate width-preset button above the list. Pointer drag, keyboard arrows and click presets all pass; final accessibility scans report no violations in the checked states. |
| P2, resolved | An initial SSE screenshot could capture tab styling during its transition rather than at rest. | Capture with transitions/animations disabled. The final response-state capture is used for visual review. |

No open P0/P1/P2 visual findings remain for the selected reference state and checked responsive/protocol states.

## Required fidelity surfaces

- **Fonts and typography:** Arial/Helvetica system sans approximates the raster UI text; SFMono/Consolas/Liberation Mono is used for payloads. Detail identity, primary tabs, inline metadata and quieter labels retain the target hierarchy. Paths truncate in Table and wrap in List. Action labels remain compact; small-screen icons retain names and tooltips. The generated raster does not supply font metadata, so this is a close type match rather than a claim of identical glyph rendering.
- **Spacing and layout rhythm:** 60px top bar; initial operations width 38.15%; 20px list gutters and 24px inspector start gutter; fixed bottom pagination; 44px one-line rows; flat summary and text tabs. The reference and implementation align the major pane divider and summary/tab/content regions. The inspector has no surrounding card. Small-screen panes switch with a Back action instead of squeezing both columns.
- **Colors and tokens:** Shared semantic light/dark variables drive primary, selection, border, text, success/error and syntax roles. Cobalt carries selection and primary actions; status colors communicate outcomes. Automated scans include text-contrast checks in both themes. The raster's incidental gradients/noise are intentionally replaced with flat surfaces.
- **Image quality and assets:** No illustration or product-photo asset is implied by this tool screen. The repository favicon is reused. The Inspectr wordmark remains editable UI text, as in the selected mock. Lucide library line icons match the reference control style; no icon is approximated with text glyphs or handcrafted SVGs. Original mock files remain untouched.
- **Copy and content:** Preserve method/path/status, URLs, tags, dates, columns and navigation. Correct the raster's malformed JSON closing braces and compressed date formatting. The prototype uses valid JSON-RPC fixtures, coherent SSE timestamps, singular/plural event counts and visible original malformed event payloads.

## Intentional additions and scope limits

The query-parameter visibility icon restores a required original capability omitted from V7. The width-preset icon provides a pointer alternative to dragging. The theme action makes both selected designs inspectable. These are small controls in existing chrome, not new destinations.

MCP, SSE and trace states extend the chosen visual system from behavior specifications and existing stories; there is no separately approved raster for every such state. They are reviewable prototype proposals. JWT decoding, every content-type preview, production authentication, IndexedDB/routing adapters and the complete server/client lifecycle are not validated here. Metadata remains conditional; its label follows the earlier recommendation shown in V6/V7.

Secondary top-level links open verified existing Storybook screens, not newly redesigned module pages. The independent prototype uses React 19; production React 18 compatibility and embedded multi-instance theming remain migration gates. Import supports this prototype's own export format. Capture/replay/sync and deletion use local fixtures only.

## Verification evidence

- [Interaction results](interaction-results.json): 14 browser scenarios pass, including clipboard contents, single-open sections, preference restoration, HTTP/MCP/SSE and mixed transport, trace return, pointer/keyboard resizing, click presets, scoped deletion, import/export and narrow controls. Browser console/page errors: none in this suite.
- [Accessibility results](accessibility-results.json): no automated WCAG A/AA rule violations in desktop light, desktop dark and narrow light states. This does not establish full accessibility compliance or screen-reader coverage.
- Prototype build and formatting checks pass. Four preserved starter packaging/worker tests pass. The build has a nonblocking advisory for an approximately 505 KB minified chunk (157 KB gzip), recorded for later bundle optimization.
- Source review confirms that changes stay under design/prototype documentation. No production source, production dependency manifest, root build configuration or public package exports changed.

## Implementation checklist

- [x] Preserve V7 structure and current decisions in both themes.
- [x] Provide functional request-history, protocol and trace interactions with local fixtures.
- [x] Correct observed layout, selected-state and accessibility failures.
- [x] Compare full screens and focused inspector/footer regions at matching density.
- [x] Keep earlier images and the live local preview available for review.

## Follow-up polish

P3: Minor raster-to-browser glyph-width, icon-shape and code-gutter differences remain. Refine these with user review rather than treating generated-image noise or malformed text as production requirements. Production bundle sizing and complete module migration remain later work.

final result: passed

