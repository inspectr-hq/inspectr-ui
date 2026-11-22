# MCP and Metadata request details

Date: 21 November 2026. Scope: isolated light-mode prototype. Production components, dependencies and Storybook stories are unchanged. The original MCP and Info stories are the content and structural references; the approved compact Inspectr typography and semantic tokens remain the visual system.

## Original comparison

The original `McpContent` shows a collapsible MCP identity summary, method/category badges, token counts, input arguments and output representations. The previous prototype showed a hardcoded description and three ungrouped JSON blocks. It omitted token counts, independent disclosures, parsed content items and raw output selection.

The original `MetaContent` shows captured Inspectr Guard fields and directives with recognizable authentication badges. The previous prototype replaced these fields with generic capture context and a verification statement unsupported by its sample data.

Captured reference stories:

- `components-mcp-mcpcontent--tools-call-structured-output`
- `components-operations-requestdetailspanel--info-tab`

[Original versus prototype composition](prototype/qa/mcp-metadata/original-comparison.png). Screenshots share a 1280 by 720 viewport; the source stories use different fixtures and standalone widths. This is a structural comparison, not a pixel match. Earlier prototype captures are preserved as `before-mcp.jpg` and `before-metadata.jpg` in the same folder. All earlier mock images remain available.

## Refined composition

MCP has four distinct sections: MCP overview, conditional Token estimates, Input and Output. The overview carries the captured name, method/category badges, JSON-RPC version, request ID and conditional SSE transport. Success, protocol error and tool/HTTP error states are distinct. Token values render only when supplied by the sample metadata; counts are not generated in the UI.

Input uses an argument/value table, preserving nested values. Output offers conditional Structured content and Content items tabs plus a Raw content fallback. Content items render their captured type and text; other content types preserve their raw representation. Copy targets follow the selected representation. Tools discovery supports tool descriptions, required schema fields, input/output schemas and captured annotations/metadata. Prompt/resource lists have compact descriptions and arguments/URIs with raw fallback. Full prompt/resource/media rendering remains later migration work.

Metadata shows separate Guard and Directives tables, only when captured. Guard Token and Guard Key fields receive semantic badges. Values and exact field names remain visible and copyable. Generic capture context is secondary and initially collapsed. The Metadata tab is available for directives-only captures as well as Guard captures. The unsupported authentication verification statement was removed.

All sections collapse independently. Closing a section preserves its children's state, including the selected output representation. Headers and copy controls are separate interactive elements. The overall navigation, operations list, compact request summary and tracing layout remain intact.

## Component architecture

- `DetailSection.jsx`: owned shadcn Collapsible composition with independent state, semantic heading levels, optional badge and accessible copy control. Mounted hidden content preserves nested inspection state.
- `McpDetails.jsx`: typed MCP overview, estimates, arguments, output representations and discovery schema inspection.
- `MetadataDetails.jsx`: captured Guard/directive normalization and tables, authentication labels and secondary context.
- `details.css`: scoped compositions using approved fonts, density, borders and semantic color tokens. Existing owned Table, Tabs and Badge primitives provide the foundation.

The representative inventory fixture now supplies explicit synthetic Guard/directive fields and token estimates, matching the trace sample. These values are local demonstration data. Metadata availability follows captured fields rather than the old boolean Guard shortcut.

## Validation

Run `npm run test:details` in the prototype directory. The suite covers independent sections, copying selected representations, Guard/directive values, MCP over SSE, discovery schemas, protocol errors, directives-only captures, Guard Key captures, absent metadata and narrow layouts. It saves final captures and results under [qa/mcp-metadata](prototype/qa/mcp-metadata/results.json).

Eight detail scenarios pass. Six automated accessibility scans of settled MCP/Metadata states at 1486, 1024 and 430px report no violations. Page and active detail-panel overflow checks pass at the smaller widths. All 17 existing request-history interaction scenarios pass. Formatting, prototype build and four packaging checks pass. The existing build size advisory remains, approximately 539 KB of JavaScript before gzip. These checks do not certify complete production parity or accessibility compliance. Dark-mode alignment remains deferred.

Review [MCP](prototype/qa/mcp-metadata/mcp-light.png), [content items](prototype/qa/mcp-metadata/mcp-content-light.png), [Metadata](prototype/qa/mcp-metadata/metadata-light.png), [tools discovery](prototype/qa/mcp-metadata/tools-list-light.png), [protocol error](prototype/qa/mcp-metadata/mcp-error-light.png), [narrow MCP](prototype/qa/mcp-metadata/mcp-430.png) and [narrow Metadata](prototype/qa/mcp-metadata/metadata-430.png).

Suggested checkpoint: `feat(prototype): restore MCP and metadata inspection`.
