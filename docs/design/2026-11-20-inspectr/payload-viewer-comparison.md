# Internal payload viewer comparison

Phase 8 implementation, 1 December 2026. Monaco remains the production default. This experiment supplies a concrete comparison before any replacement decision.

## Acceptance

On 1 December 2026, the user reviewed Monaco versus Code Block and accepted the comparison. Phase 8 is complete for its agreed scope: the reusable alternative, internal toggle and representative payload catalog. Monaco remains the production default, with Code Block available for internal development and Storybook. Selecting a different production default remains a separate decision. This acceptance does not close the broader Phase 7 desktop/light review.

## Review

- [Payload catalog](http://localhost:6106/?path=/story/components-payloads-viewercomparison--checkout-request), 39 individually named cases, each selectable from the Payload example field.
- [Request panel](http://localhost:6106/?path=/story/components-payloads-viewercomparison--request-panel) and [XML response panel](http://localhost:6106/?path=/story/components-payloads-viewercomparison--xml-response-panel).
- [Workspace comparison](http://localhost:6106/?path=/story/apps-workspace-workspace--payload-viewer-comparison), opening a real webhook Response.
- [Independent embedded themes](http://localhost:6106/?path=/story/components-payloads-viewercomparison--independent-themes) and [narrow container](http://localhost:6106/?path=/story/components-payloads-viewercomparison--narrow-container).

Choose Code Block beside Monaco. Both engines receive identical text. Isolated stories offer Formatted and Raw representations before passing that text to either engine. The toolbar copy action copies the complete selected representation, including folded lines, blank lines and Unicode. Manual text selection copies visible lines.

Use the Storybook toolbar's Payload viewer control to enable Internal comparison in other request/response stories. It defaults to Monaco. A source development build also recognizes `?inspectr_payload_viewer=compare`. Production ignores that URL parameter. The internal provider is not exported from the library entry point, and the experiment adds no production Settings item.

## Architecture

`ui/code-block.jsx` adapts the official [shadcn Radix Code Block source](https://ui.shadcn.com/r/styles/radix-nova/code-block.json), retaining its composition, numbered lines, wrapping and keyboard-scrollable content. React 18 ref forwarding and the existing Inspectr copy feedback are deliberate adaptations. Attribution is in `THIRD_PARTY_NOTICES.md`.

`payload/PayloadViewer.jsx` shares the current readonly Monaco configuration, adds the internal engine controls and preserves mounted engines after first use. Normal request/response rendering retains Monaco without the comparison toolbar. Existing section actions and independent Query/Headers/Body expansion remain.

`payload/StructuredCodeBlock.jsx` adds independent folds, fold/unfold all, literal find, match counts, previous/next navigation, match case and match highlighting. Ctrl/Cmd+F, F3, Shift+F3, Enter, Shift+Enter and Escape are scoped to this focused code viewer. Searching reveals the active match's collapsed ancestors and retains unrelated folds. Code Block state survives engine changes and sibling section toggles; operation/content changes reset folding and search. Wrapping stays a viewer preference.

`utils/payloadModel.js` validates JSON with JSON.parse and XML with the browser's XML parser, then derives source-line fold ranges. A scanner handles quoted delimiters, comments, CDATA and processing instructions. A small JSON/XML lexer produces React text tokens; payloads are never injected as HTML. No parser, highlighter or component dependency was added. The optional upstream Shiki hook is not included. XML formatting now uses the existing formatter's strict mode so malformed captures are preserved rather than repaired.

## Fixture matrix

The catalog reuses existing prototype MCP, webhook and checkout payloads plus existing SSE frames. Gaps use synthetic development data. No live credentials or customer captures were added. Earlier mockups, stories and frozen references remain.

| Family              | Cases                                                                                                                                                |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| JSON API            | Checkout request, created response, paginated collection, 24 nested levels, validation errors, nullable/empty values, null/false/zero/string scalars |
| XML                 | SOAP request/response/fault, namespaces/attributes, repeated elements, mixed content, CDATA, escaped entities and truncated XML                      |
| Webhooks            | Payment event, retry/error response and a 120-field metadata envelope                                                                                |
| MCP                 | tools/call request, structured output, content items, tool/resource/prompt catalogs, resource-read content, prompt-get messages and JSON-RPC error   |
| Streaming           | Multiple captured events, single JSON result, heartbeat/multiline/incomplete source                                                                  |
| Text and edge cases | Logs, empty body, unsupported content type, Unicode/escaped strings, truncated JSON and a 20,000-character line                                      |
| Volume              | 400 JSON records, 500 XML elements and a 1,200-record coloring-threshold case                                                                        |

### Volume sizes (Formatted)

| Case               | UTF-8 bytes | Source lines | Expected behavior                                                                             |
| ------------------ | ----------: | -----------: | --------------------------------------------------------------------------------------------- |
| 400 JSON records   |     138,034 |        4,809 | JSON coloring, folds, full-text find and 500-line pages                                       |
| 500 XML elements   |      56,804 |        2,002 | XML coloring, element folds, full-text find and 500-line pages                                |
| 1,200 JSON records |     414,765 |       14,409 | Coloring pauses visibly; folds, full-text find, full copy and 500-line pages remain available |

## Remaining limits

- Folding operates on multiline nodes. Inline nodes sharing one source line use the outer fold control; use Formatted for independent nested folds.
- This is literal find, with case matching. Regex, JSONPath, schema diagnostics and Monaco's other editor commands are outside this experiment.
- Search expands the active match's ancestors. Closing find does not restore the previous ancestor folds.
- Large documents use 500-line pages rather than virtualized scrolling. Find searches the full text, switches to the active match’s page and reveals its folded ancestors. Copy always includes all pages. Syntax coloring pauses above 256 KiB; folding, search and full copy remain available. This is a visible limit, not a claim of large-document parity.
- Coloring is scoped to JSON/XML; other content is plain text in Code Block. Monaco retains its existing language support.
- The first integration is request/response bodies. Dedicated MCP, SSE and trace viewers retain their current Monaco surfaces; the catalog can compare their payloads in isolation.
- Legacy request/response empty-body placeholders remain. Empty/scalar isolated stories exercise the reusable viewer directly.
- Dark and narrow cases protect embedding behavior. They do not constitute acceptance of the application's broader dark-mode redesign.

## Validation

The browser matrix checks raw and formatted copy, folds and literal search for every catalog entry. Additional checks cover folded descendants, scoped shortcuts, independent themes, real panels, operation/content reset, wrapping and production URL gating. Component contracts cover invalid XML, safe text rendering, metadata sizes and sibling-section state retention. The report and screenshots are written to `artifacts/phase8/payload-viewer/`. The final run passes all 78 raw/formatted cases across 39 fixtures and ten accessibility states with zero violations and no runtime errors. All 166 component tests, 57 unit tests, both builds, existing app workflows, packaged consumers, formatting and whitespace checks pass.

Default replacement remains a separate decision after reviewing this experiment and its limits.
