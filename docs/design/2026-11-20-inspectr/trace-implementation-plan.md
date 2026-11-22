# Original tracing workflow restoration

Approved on 21 November 2026 after the original HTTP/MCP comparison. Scope: isolated prototype. Keep approved Request History styling and production source unchanged.

1. Add trace workflow regression checks before implementing the missing controls. Preserve existing source captures and the simplified prototype screenshot.
2. Introduce deterministic trace fixtures/adapters keyed to the originating history operation. Cover MCP initialize, tools/list, tool call, MCP over SSE and an HTTP webhook trace. Derive timing, source, group count and token totals from operations.
3. Compose owned shadcn Collapsible, Sheet, Accordion, Tabs and Resizable primitives into the original left grouped timeline and right inspector. Restore filters, reset/persistence, refresh, selection and origin navigation. Keep meaningful row metadata and aligned status-colored timing bars.
4. Restore protocol-specific detail: Properties first; HTTP headers/body/metadata disclosures; MCP typed versus Raw, Input, structured/content/raw Output, tools list and session details; captured SSE transport where applicable.
5. Validate workflow behavior, keyboard and pointer resizing, narrow layouts, current Request History regression coverage, automated accessibility and builds. Compare fresh original/prototype screens at matching dimensions. Record prototype-only limitations rather than claiming production parity.

Files: prototype `src/traceFixtures.js`, `src/components/TraceWorkspace.jsx`, trace composition components, `src/App.jsx`, trace-only styles, owned shadcn additions, trace tests and review evidence. No production migration or dark-mode redesign.

Suggested checkpoint: `feat(prototype): restore grouped trace inspection`.
