# Rich MCP discovery and category colors

Date: 22 November 2026. Scope: isolated light-mode prototype. Production code remains unchanged.

## Reference and correction

Additional paired references reviewed on 22 November:

| Capture | Method | Inspection structure |
| --- | --- | --- |
| `c05eca3a-d8d3-4ecb-803c-7e707428ef94` | `tools/call` for `search_tags` | Captured argument values in Input; execution response in Output with Structured content, Content items and Raw content tabs. |
| `11178c60-546a-427b-8a2c-d259acd52a1b` | `tools/list` | Output catalog of 32 tool definitions, including descriptions, behavior hints, parameters, constraints, output schemas and metadata. |

The shared shell includes method/category identity, success state and conditional token estimates. Input renders when the call supplies arguments. Discovery schemas describe allowed inputs and outputs; they are distinct from the captured values of an execution. See [tool-call reference](prototype/qa/mcp-reference-pair/tool-call.jpg) and [tools-list reference](prototype/qa/mcp-reference-pair/tools-list.jpg). These references were inspected directly; this follow-up records context without changing prototype behavior or importing live payloads.

The user supplied `http://localhost:4567/#inspectr/3927acc2-03e6-46f8-8b9c-aa70adaab66c/mcp`. The in-app browser initially had no captured operations. Syncing the original app populated 42 operations and made the exact capture available. Its MCP tab contains a `tools/list` response with 32 definitions, request/response/total estimates of 21/33729/33750, full descriptions, behavior badges, parameter counts, constraints, output schemas and metadata. The original request-details tool renderer is `src/components/mcp/ToolCard.jsx`.

The previous prototype had demonstrated a single `tools/call` execution and a minimal discovery case. Those were insufficient evidence of rich discovery parity. The new sample exercises the richer definition structure without copying the live capture's proprietary descriptions, credentials or payloads into fixture code. [Original app](prototype/qa/mcp-rich-tools/original-live.jpg) and [parameter details](prototype/qa/mcp-rich-tools/original-live-parameters.jpg) are retained as visual evidence.

## Composition

Keep the separate, independently collapsible Input and Output panels the user likes. Calls retain argument inspection in Input and their selected representation in Output. Discovery places tool definitions inside Output; an empty discovery request does not create a redundant Input panel.

Each tool definition now retains:

- Human title, machine name and complete description.
- Read-only, Destructive, Idempotent and Open world badges when declared. Destructive is suppressed when Read-only is explicitly true, matching the original renderer. These are captured hints, not independent safety assessments.
- Parameter count, required count, visible input parameters, type unions and required markers.
- Constraints including enum, format, defaults, numeric bounds, string lengths/patterns and array/object limits. False, null, zero and empty values are preserved.
- Independent input schema, output schema, metadata and annotations disclosures, with field/key counts and copy controls available while closed.
- Raw schemas for complete nested definitions and full-definition copying. Unsupported schema constructs remain preserved in raw form.

Tools use blue, resources green and prompts indigo, matching the original `getMcpMethodColor` families. Owned shadcn Badge variants use semantic tokens. Identity, method and category retain explicit labels. The same tokens apply in the trace inspector caption. Light-mode contrast was scanned; dark colors have token fallbacks but still await the planned dark visual alignment.

## Review sample

[Open rich discovery](http://127.0.0.1:4173/?theme=light&fixture=mcp-discovery&detail=mcp). The optional fixture adds three synthetic tool definitions, a resource list and a prompt list alongside the normal capture. Select the first three operations to compare category colors. It opens directly in MCP. The ordinary prototype URL retains the existing eight-operation sample and Request-first behavior.

[Tools desktop](prototype/qa/mcp-rich-tools/tools-light.png), [narrow tools](prototype/qa/mcp-rich-tools/tools-430.png), [resource color](prototype/qa/mcp-rich-tools/resource-category-light.png), [prompt color](prototype/qa/mcp-rich-tools/prompt-category-light.png).

![Resources in the in-app prototype](prototype/qa/mcp-rich-tools/in-app-resources.jpg)

`McpToolDefinition.jsx` owns definition presentation. `McpDetails.jsx` retains protocol output routing. `mcpCategory.js` centralizes kind/Badge selection. `mcpDiscoveryFixture.js` supplies synthetic tool definitions. `DetailSection.jsx` adds unique accessible region labels and optional copying while collapsed. No new dependency was installed.

## Verification and limits

Four rich-discovery scenarios pass, including six settled accessibility scans at desktop and narrow widths, parameter constraints, nested/raw schemas, clipboard equality and all three category colors. Eight existing MCP/metadata scenarios, seventeen history scenarios and eight tracing scenarios also pass, for 37 browser workflow checks. Formatting, build and four packaging checks pass. The existing bundle advisory is approximately 548 KB before gzip.

The live reference and prototype use different datasets and widths within the same 1280 by 720 browser viewport. This comparison checks hierarchy and information coverage, not pixel identity. The optional synthetic fixture contains three representative definitions, not the live capture's 32 tools. The complete live payload was not imported into the prototype; production adapters and full JSON Schema interpretation remain migration work.

Earlier MCP screenshots are preserved in `prototype/qa/archive/before-rich-mcp-tools/`; prior mockups remain intact. See [rich results](prototype/qa/mcp-rich-tools/results.json) and [MCP/metadata results](prototype/qa/mcp-metadata/results.json).

Suggested checkpoint: `feat(prototype): enrich MCP discovery and category colors`.

## Request badge icons

22 November follow-up: the prototype now uses the user-supplied MCP SVG unchanged, Lucide Braces for ordinary API badges and Lucide Webhook for webhook badges. The SVG is a color-inheriting CSS mask; its Vite data URL is quoted so the actual mark renders correctly. Webhook samples carry explicit kind metadata. Visible labels remain available and the existing SSE badge stays distinct. All three were visually inspected in the native preview, including MCP in both themes. Seventeen existing history scenarios, formatting and build pass. See [badge comparison](prototype/qa/request-icons/badge-comparison.png).

Suggested checkpoint: `fix(prototype): distinguish request badge icons`.
