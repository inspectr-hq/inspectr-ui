# Operations filter parity

22 November 2026. Reference: live localhost:4567 Filter & Sort drawer, `src/components/operations/RequestListSidePanel.jsx`, `InspectrApp.jsx` and `src/utils/eventDB.js`.

The simplified prototype popover omitted substantial existing behavior. The prototype now uses a 440px left shadcn Sheet with the approved compact light typography, 32px inputs and semantic colored selections. The icon trigger stays beside Search. It applies edits immediately, with Escape/outside dismissal and keyboard focus return. No Apply button is introduced.

| Area | Restored controls and behavior |
| --- | --- |
| Sorting | Timestamp, status or method; ascending/descending; independent reset and Keep on reload |
| Time | Original eleven quick presets; custom start/end including one-sided ranges; presets replace custom values and vice versa |
| HTTP | Searchable multiple exact status codes and methods; partial case-sensitive path |
| Tags | Multiple captured tags; all selected tags must match |
| MCP | Conditional tool, resource, prompt, method and category fields; multiple values; original metadata/category/name and tag identities |
| Timing & Host | Inclusive duration minimum/maximum, including zero; partial case-insensitive host |
| Resets | Time, HTTP, tags, MCP and timing/host reset independently; filter reset preserves sorting |
| Persistence | Filters and sorting have separate opt-in settings; disabling one clears its saved value without resetting the current selection |

Multiple HTTP/MCP values match any selected value within their field; distinct fields combine. Options are derived from the complete capture, with selected values retained even if no operations match. The original predefined HTTP options remain available alongside actual captured methods/statuses. Changing a filter or sort resets pagination. Sorting alone does not count as filtering or scope deletion as filtered.

`OperationFilters.jsx` composes existing Sheet, Popover, Field, Input, Badge, Switch and Button primitives. `operationFilters.js` owns matching, sorting and option extraction; `useWorkbench.js` owns state and separate persistence. The prototype-only protocol and combined sorting dropdowns were removed. Search remains the existing workbench enhancement.

For migration, keep the original provider/EventDB schema (`timestampRange`, `status`, `method`, `path`, `tags`, `mcpTool`, `mcpResource`, `mcpPrompt`, `mcpMethod`, `mcpCategory`, `durationMin`, `durationMax`, `host`) and field/direction sort contract. Adapt these controlled components to current namespaced storage and queries. Do not replace production IndexedDB queries with the prototype's in-memory matching or change production capture pagination.

The default fixture contains tool calls and discovery operations, so it shows MCP tool/method/category. Resource/prompt filters appear only when a capture contains those identities or they are already selected, matching the original conditional behavior. Imported representative operations verify both fields. Quick relative time presets use the current local time, so historical fixed samples can correctly return no matches; use specific dates for those samples.

Verification: six predicate tests, seven focused browser workflows and seventeen existing history workflows pass. Desktop, active-selection and 430px drawer accessibility scans report no violations. Formatting and build pass. Automated scans cover the tested states only. Native captures: [original](prototype/qa/operations-filter/original-top.jpg), [prototype top](prototype/qa/operations-filter/prototype-top.jpg), [prototype lower](prototype/qa/operations-filter/prototype-lower.jpg). Earlier mockups and production source remain unchanged.

Suggested checkpoint: `fix(prototype): restore operation filter behavior`.
