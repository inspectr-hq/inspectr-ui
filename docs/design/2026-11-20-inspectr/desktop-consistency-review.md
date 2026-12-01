# Desktop light-mode consistency review

Reviewed on 2026-12-01 in the embedded browser at 1280 × 720, using the current static Storybook on port 6106 and the approved prototype on port 5173. The starting operation was `op-mcp-inventory` in both views. This review preserves the approved design and subsequent badge/tag refinements.

## Findings and changes

| Step | Surface                             | Result                                                                                                                                                                                                                                                                                                                                                                                         |
| ---- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Request History                     | Direct primary navigation, operations/details split, compact actions, colored methods and date separators remain. Duration was missing at the default panel width. It now appears when the content has at least 360px; the extra timestamp waits until 520px.                                                                                                                                  |
| 2    | Filter drawer                       | Full-width Sorting and Filters bars, subgroup framing, scoped resets and reload switches match the prototype structure. Production searchable multi-value pickers remain intentional additions. No visual rewrite was needed.                                                                                                                                                                  |
| 3    | Request, Response, MCP and Metadata | Joined payload sections, rich MCP input/output, Guard Token reuse and flat detail framing remain. Manually opening request headers kept the body expanded. Existing later refinements, including rounded MCP pills and removable tag styling, were retained.                                                                                                                                   |
| 4    | Trace entry                         | Workspace operations linked to IDs the story's client did not serve. Shared the existing prototype trace adapter with Workspace and the dedicated trace stories. History now opens the matching three-step MCP and streaming traces and the two-step webhook trace. Capture timestamps stay aligned between history and trace. This fixes Storybook data, with no production trace API change. |
| 5    | Module navigation                   | Reviewed Insights, Statistics, Rules, Usage and Settings. The shared content scroller retained an earlier screen's offset, clipping headings on entry. Its identity now follows the active module. Navigating from scrolled Statistics to Insights shows the heading at the top. Navigation within a module retains the existing content boundary.                                             |
| 6    | Isolated width examples             | Added themed 422px Desktop Split and 640px Wide Panel stories. The five-page footer exposed overlap between pagination and the absolutely centered operation count. The count now occupies the available flex space. Browser measurements confirmed no overlap at 422px.                                                                                                                       |

## Evidence

Current-run screenshots are saved under `artifacts/phase7/desktop-consistency/`.

![Approved prototype and migrated workspace at the same viewport](../../../artifacts/phase7/desktop-consistency/27-workspace-comparison-after.jpg)

Key captures: `05-filter-current.jpg`, `06-filter-prototype.jpg`, `08-request-expanded.jpg`, `10-response.jpg`, `11-metadata.jpg`, `13-trace-populated.jpg`, `20-insights-after-navigation.jpg`, `21-statistics-after-navigation.jpg`, `22-stream-response.jpg`, `23-stream-trace.jpg`, `24-webhook-trace.jpg` and `25-desktop-split-story.jpg`. The earlier clipped-heading and empty-trace captures are retained as before evidence.

## Verification

- Library and static Storybook builds passed.
- Ten focused request-list and protocol-badge component tests passed.
- All nine migration interaction checks passed. Updated stale tab selectors to their current semantic roles, scoped the editor assertion to the active Request panel, selected SSE List explicitly after checking Events as the default, and asserted the complete captured JSON-RPC envelope for Raw content copy.
- Existing connector, import/export, SSE, trace filtering/inspection, MCP, Workspace, theme and Settings workflow checks passed.
- Embedded-browser checks covered table/list switching, independent request sections, panel resizing/reset, all primary modules and MCP/SSE/webhook trace entry. The 422px footer had an 8px gap on each side of the count, with no overlap. Reviewed browser tabs reported no console errors.
- Changed-file formatting and `git diff --check` passed.

This is a desktop/light review of local fixtures, not a new full accessibility certification or approval of screenshot baselines. No production service, mobile redesign or application dark-mode alignment was included. Phase 7 still needs user visual acceptance. Phase 8 remains an internal comparison, with Monaco as the default.

## Review links

- [Workspace](http://127.0.0.1:6106/?path=/story/apps-workspace-workspace--default), use its Trace button.
- [MCP stream](http://127.0.0.1:6106/?path=/story/apps-workspace-workspace--mcp-stream).
- [Desktop Split](http://127.0.0.1:6106/?path=/story/components-operations-requestlist--desktop-split).
- [Wide Panel](http://127.0.0.1:6106/?path=/story/components-operations-requestlist--wide-panel).

Suggested commit: `fix(ui): align desktop history and workspace navigation`
