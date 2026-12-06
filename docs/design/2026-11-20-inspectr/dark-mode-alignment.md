# Desktop dark-mode alignment

Implemented 6 December 2026. Ready for visual review, with the approved compact desktop layout and 13px UI typography retained.

## References and review links

| View                    | Prototype                                                                                               | Implementation                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Request History and MCP | [Dark history](http://127.0.0.1:4173/?theme=dark#history)                                               | [Dark History story](http://127.0.0.1:6206/?path=/story/apps-workspace-workspace--dark-history) |
| Trace                   | [Dark inventory trace](http://127.0.0.1:4173/?theme=dark&view=trace&operation=op-mcp-inventory#history) | [Dark Trace story](http://127.0.0.1:6206/?path=/story/apps-workspace-workspace--dark-trace)     |
| SSE                     | Same shared prototype palette                                                                           | [Dark Stream story](http://127.0.0.1:6206/?path=/story/apps-workspace-workspace--dark-stream)   |

The implementation stories use representative prototype fixtures. These local links require the comparison servers to be running. Rebuild the new comparison Storybook with `npm run build-storybook -- --output-dir artifacts/storybook-comparison/new`.

## Theme decisions

| Role                                 | Dark value |
| ------------------------------------ | ---------- |
| Canvas, cards and navigation         | `#111419`  |
| Popovers                             | `#1c2129`  |
| Section surfaces                     | `#1b2027`  |
| Heading surfaces and timeline tracks | `#292f39`  |
| Primary text                         | `#f0f2f5`  |
| Secondary text                       | `#b2bac7`  |
| Primary blue                         | `#7ba8ff`  |
| Selected operation                   | `#222e43`  |
| Borders                              | `#363d48`  |

MCP tool, resource and prompt colors retain separate semantic roles. HTTP method and status colors remain recognizable. Trace status bars use brighter pastel colors against neutral tracks. Code uses coral keys, cyan strings and green numbers. Keep IBM Plex Sans and JetBrains Mono from the approved light design.

## Implementation

- Scoped Tailwind dark variants now follow an explicit Inspectr theme, with OS fallback for unthemed consumers. Explicit light instances remain light under a dark host.
- Workspace navigation and page surfaces use shared semantic tokens instead of fixed light or gray utility colors.
- MCP badges, date separators, selected rows, connection borders and chart tick labels read the owning theme.
- Monaco follows the owning Inspectr color scheme in normal payloads, MCP content, resources and SSE events. The internal Code Block viewer shares the syntax palette.
- Dedicated dark stories make review states reproducible without changing the production viewer default.

## Verification

Browser review covered History, request content, MCP, trace, filters, connection settings, Usage, Statistics, Insights, Settings, Rules and its editor, and SSE event payloads. Also checked the light workspace and independent embedded light/dark instances. Evidence is stored locally in `artifacts/dark-mode-alignment/`, including prototype, before and after captures.

Library and comparison Storybook builds passed. All 179 component tests and 64 Node tests passed. Component coverage includes an owning-theme transition regression for the default Monaco viewer. Formatting and `git diff --check` passed.

## Review boundaries

This is desktop theming, not a layout redesign or full accessibility certification. Visual acceptance of dark mode remains with the user. Monaco's global editor-theme behavior for simultaneously mounted editors with different themes in one document is not resolved by this pass. The earlier light-mode assessment remains a separate set of recommendations.

## HTTP status range refinement, 6 December 2026

Status badges now use one mapping across History, details, tracing, Insights, legacy status classes and selected status filters. Informational responses use cyan and redirects use violet; client errors remain amber. The approved success green and server-error red pairs are unchanged. Trace indicators follow the informational and redirect roles. Review all five ranges and unavailable values in both themes in the [HTTP Status Ranges story](http://127.0.0.1:6206/?path=/story/foundation-design-system--http-status-ranges).
