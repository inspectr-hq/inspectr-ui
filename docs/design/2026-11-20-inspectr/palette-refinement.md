# Signal Workbench palette refinement

Date: 20 November 2026. Status: Signal Workbench structure and cobalt dark/light pair preferred. The user requested restored list/detail controls and direct top-level links; see [functional parity corrections](functional-parity.md). Production code remains unchanged.

## Confirmed intent

- Product: Inspectr helps developers inspect, capture, mock and replay HTTP exchanges, webhooks and protocol-specific operations.
- Character: precise, readable, steady.
- World: code editors and diagnostic instruments, with neutral working surfaces and meaningful signals.
- Moments: the selected operation and its readable protocol content receive visual emphasis; surrounding controls stay quiet.
- Signature: the selected operation's leading keyline and stable method/path/status identity connect the list to its adaptive detail view.

The left operations list, right request details, type treatment and highlighted selections remain fixed for this comparison. The new images vary color only. The same HTTP fixture is used to isolate that variable. MCP, SSE and dedicated trace views remain required design/prototype acceptance states; this palette exercise does not replace their coverage.

The user also requested a light-mode comparison. One dark cobalt treatment and its light counterpart provide a direct theme comparison; a warmer neutral light treatment explores a different accent. The eventual selected system still needs both themes.

## Focused polish assessment

This is a light polish pass within Signal Workbench, not a new layout or feature redesign. The current mock's selection and tab highlighting are useful. Its cyan accent and blue/green cast in broad dark surfaces are the aspects under review. Candidate changes keep those affordances, neutralize the working surfaces and apply one restrained action/selection accent. Remove generated glossy/gradient artifacts rather than adding decoration.

## Candidate palettes

The latest three images appeared in this order. These palette numbers supersede the earlier three-direction numbers for the next selection; the earlier images remain available.

| Selection | Visual target |
| --- | --- |
| 1 | [Graphite Cobalt, dark](concepts/signal-palettes-v2/graphite-cobalt-dark.png) |
| 2 | [Porcelain Cobalt, light](concepts/signal-palettes-v2/porcelain-cobalt-light.png) |
| 3 | [Chalk Ember, light](concepts/signal-palettes-v2/chalk-ember-light.png) |

All three returned images are 1487 x 1058 and preserve the inspected source composition closely. Full prompts are saved in [the versioned palette folder](concepts/signal-palettes-v2/prompts.md). The generated dark mock retains subtle surface shading despite the flat-color request; final flat tokens and all contrast states require implementation verification.

| Direction | Mode | Canvas / content | Text / supporting | Action | Selected row |
| --- | --- | --- | --- | --- | --- |
| Graphite Cobalt | Dark | #141518 / #1B1D21 | #ECEEF2 / #A5A7AE | #8AABFF with #111214 label | #242C3B with cobalt leading line |
| Porcelain Cobalt | Light | #F7F8FA / #FFFFFF | #20232A / #60646C | #2459D3 with white label | #E9EFFC with cobalt leading line |
| Chalk Ember | Light | #F8F7F5 / #FFFEFB | #26231F / #625E58 | #9B4618 with white label | #F6EBE3 with copper leading line |

Keep numeric/text success and error indicators distinct from selection and action colors. Syntax colors belong to content and must remain readable. A selected row must remain recognizable without relying on hue alone. All source data, labels and control states should remain identical between palette images; image-generation discrepancies are not approved product behavior.

## Preliminary contrast calculations

These are calculations for proposed token pairs, not measurements of generated pixels or a full accessibility audit.

| Pair | Calculated contrast |
| --- | --- |
| Dark action: #111214 on #8AABFF | 8.34:1 |
| Dark supporting: #A5A7AE on #17181B | 7.39:1 |
| Light action: white on #2459D3 | 6.10:1 |
| Light supporting: #60646C on white | 5.94:1 |
| Warm action: white on #9B4618 | 6.40:1 |
| Warm supporting: #625E58 on #FFFEFB | 6.38:1 |

Rendered focus indicators, status labels, syntax, borders, hover states and disabled controls still require separate checks in the interactive prototype.

## Skill use and limits

- Product Design `ideate`: palette variants grounded in the actual selected mock, with image selection before implementation.
- UI/UX Pro Max: queried a dense developer-tool design system, then narrowed the query after a documentation-landing mismatch. The retry still returned a marketing layout and glass styling, which do not fit Inspectr. No verified whole-product system match was adopted or persisted. Candidate palettes are project-specific proposals using the existing design brief and general fallback guidance. A targeted `color accessible pairs` UX query returned relevant guidance on not using color alone; unrelated map-specific guidance was rejected.
- Unslop: light polish assessment, neutral surface ramps, restrained accent, readable text roles and a consistent selection signature. Generic sidebar dimensions and marketing imagery are not applied to the user's confirmed workspace.

Unslop guidance credit: Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0. This document summarizes its application rather than copying a new skill implementation.

## Preservation

All earlier screenshots and mocks are retained. [Earlier structural explorations](concepts/exploration-archive/README.md) are copied into the repository design folder for inspiration. New palette images are additional versioned artifacts and do not overwrite `concepts/signal-workbench.png`, the other final mocks or the audit screenshots.

Verification: all three original final mocks and four archived early sketches match their generated source files byte for byte. The 12 audit JPEGs remain present. Three additional palette images have been saved and inspected; no production files changed.
