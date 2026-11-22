# Compact Signal prototype design QA

Current trace update, 21 November: [grouped tracing restoration](../tracing-refinement.md) is implemented and verified against the original structural reference. Eight trace scenarios and seventeen history regressions pass; the current report links screenshots, responsive measurements and automated scan results. Request History light appearance is approved; tracing awaits user visual review. The simplified trace captures referenced below are historical evidence.

Date: 20 November 2026. Revision: compact density requested after the initial V7 prototype review.

Review update, 21 November: the [light-mode review](../light-mode-review.md) reopened visual acceptance. Its typography, hierarchy, pagination, badge and section-grouping recommendations are now implemented and checked in the [light-mode refinement report](../light-mode-refinement.md), with fresh before/after evidence. The historical checks below record the earlier functional and density verification. Final visual acceptance remains pending user review; dark-mode alignment follows that acceptance.

## Design contract

Latest refinement: remove the duplicate top operation count and its empty header band. Keep the count only in the pagination footer, with Clear filters available conditionally.

Day markers are restored from the original RequestList/DividerText: centered YYYY-MM-DD labels between thin dividers, in both views. Multi-day fixtures, date-aware ordering and matching request metadata make day boundaries reviewable; pagination counts only operations. Current captures include these restored separators.

Latest interaction correction: request and response sections expand independently. Any combination may stay open; toggling one leaves the others untouched. This supersedes the earlier single-open implementation. The browser regression covers opening and closing each section with its siblings expanded.

The user found the first prototype too large. The V7 layout, navigation, color roles and controls remain the structural reference, while the subsequent compact-density preference supersedes the raster-derived type and spacing sizes. The [initial report](qa/archive/before-compact-density/design-qa.md) and all its images are preserved.

## Evidence and normalization

- Source visuals: `../concepts/signal-footer-v7/signal-footer-light.png` (1486 x 1058) and `signal-footer-dark.png` (1487 x 1058).
- Rendered implementation: [light](qa/implemented-light.png), [dark](qa/implemented-dark.png), at the same CSS dimensions and deviceScaleFactor 1.
- Full source/implementation comparisons: [light](qa/comparison-light.png), [dark](qa/comparison-dark.png). The size differences are the requested density refinement, not a claim of identical raster geometry.
- Focused comparisons: [light inspector](qa/comparison-inspector-light.png), [dark inspector](qa/comparison-inspector-dark.png), [light footer](qa/comparison-footer-light.png), [dark footer](qa/comparison-footer-dark.png). Inspector crops use x=576, y=48, 910 x 520 pixels for each image; labels add 32px outside the app image.
- [Before/after comparison](qa/density/comparison.png): both screens at 1280 x 800, scale 1; paired browser-rendered image with labels outside the screenshots. No zoom, pixel-density resizing or browser chrome is included.
- [Before measurements](qa/density/before-metrics.json), [after measurements](qa/density/after-metrics.json). Additional captures check 1024 x 768 with both panes visible.
- [Narrow details](qa/narrow-details-light.png), [narrow operations](qa/narrow-operations-light.png), [List](qa/list-light.png), [trace](qa/trace-light.png), [SSE](qa/sse-light.png), [MCP over SSE](qa/mcp-stream-light.png), [collapsed summary](qa/collapsed-light.png) and [size popover](qa/size-popover-light.png).

## Findings and fixes

| Severity | Finding | Resolution and evidence |
| --- | --- | --- |
| P2, resolved | The original 16-18px text, 60px app header, large detail header and section rows made the tool feel oversized. | Central compact tokens now drive 13px chrome/code, 14px tabs/sections, 16px identity, 48px header, 32px controls, 36px table rows, 40px tabs and 16px pane gutters. See paired before/after evidence. |
| P2, resolved | At 1280px, the original detail toolbar wrapped and enlarged the summary. | Smaller identity/control sizing keeps the toolbar inline at 1280px. Summary height is 145px, down from 235px; the payload starts at y=355 instead of y=533. |
| P2, resolved | The original 1100px breakpoint removed the two-pane workflow from small desktop views. | Keep both panes above 900px, with usable panel minimums; 1024px is visually checked. Narrower screens retain list/detail navigation. |
| P2, resolved | Keeping all table columns in a narrow operations pane reduced paths to unusable fragments. | A container query prioritizes Path over Time below 440px of pane content width. Full timing remains in List and selected metadata. The 1024px capture shows readable operation identities. |

Earlier selected-toggle, badge, narrow-action and nested-interactive findings remain documented in the historical report. Pointer drag, keyboard resize and double-click reset remain. The user removed the width preset button/menu and moved query visibility next to Table/List in the footer. Row deletion is now revealed on hover or keyboard-visible focus, and remains available without hover on touch devices. No actionable P0/P1/P2 findings remain in the checked states.

## Required fidelity surfaces

- **Fonts and typography:** Arial/Helvetica UI and SFMono/Consolas payload text are retained. The scale now follows the user's compact preference: 13px chrome/code, 12px metadata, 14px tabs/sections and 16px operation identity. Weight distinguishes selection without making every label large. Long paths wrap in List and truncate only when necessary in Table.
- **Spacing and layout rhythm:** The major V7 two-pane proportions and flat inspector remain. Header, search, rows, summary, tags, tabs and disclosures use smaller coordinated dimensions rather than independent scaling. At 1280 x 800 the body begins 178px higher. Pagination and the icon-only view choice remain pinned at the bottom.
- **Colors and tokens:** Light/dark semantic colors are unchanged. Automated text-contrast checks pass for the tested smaller text. Primary navigation, selected rows, view choice and active tabs retain consistent cobalt emphasis; statuses retain semantic colors.
- **Images and assets:** Real repository favicon and library line icons are unchanged. No raster asset was replaced with a glyph, drawing or placeholder. Original mockups and previous rendered captures remain preserved.
- **Copy and content:** Navigation, column labels, request metadata, conditional badges, tags and independently expandable Query/Headers/Body behavior are preserved. The more compact rendering retains the valid protocol fixtures and raw malformed SSE payload display.

## Verification and scope

- [All sections open](qa/independent-sections-light.png) verifies the combined request content state.
- [Sixteen interaction scenarios](qa/interaction-results.json) pass with no browser/page errors.
- [Automated accessibility checks](qa/accessibility-results.json) report no violations in desktop light, desktop dark and narrow light. This is not a full accessibility certification.
- Prototype build and formatting checks pass. The existing roughly 505 KB minified chunk advisory remains outside this styling change.
- Both themes and desktop, small desktop and narrow views were visually inspected. There is no page overflow in the measured density captures.
- Capture/replay/delete/sync remain local simulations. Secondary navigation opens the existing Storybook screens. Production source, dependencies and root build configuration are unchanged.

## Follow-up polish

P3: The denser type and spacing intentionally differ from the original raster sizes. Font glyphs and icon shapes remain close library/system approximations. The user should judge the compact feel in the running preview; this report establishes the implemented measurements and preserved interactions.

Functional/density verification: passed. Light-mode refinement: implemented and verified, see the current report above. Final visual acceptance: pending user review.
