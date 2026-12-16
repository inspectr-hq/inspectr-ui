# Desktop light-mode design assessment

Assessment date: 6 December 2026. Primary lens: the project's `frontend-design` skill. Reviewed the current static Storybook on port 6206 through the embedded browser at 1280 × 720, with a fresh capture of the approved prototype on port 4173. No production changes were made.

## Verdict

The result reads as a professional, compact developer application. Subjective overall assessment: **8/10**. Typography, the operations/detail split, trace visualization and dashboard metrics are coherent. The remaining work is a focused refinement pass, especially information clarity and forms.

Inspectr's character comes from meaningful HTTP method/path color, protocol badges, trace bars and readable technical payloads. These are appropriate places to spend visual emphasis. Keep the 13px interface scale, IBM Plex Sans/JetBrains Mono pairing, compact desktop navigation, list/table choice, date markers and independently expandable sections. There is no evidence here supporting a new visual direction or a font replacement.

## Priority findings

| Priority | Finding | Evidence and consequence | Recommendation |
| --- | --- | --- | --- |
| High | Connection inputs have no associated accessible names | Step 10. The three visible labels are separate from their inputs. Browser inspection confirmed empty `input.labels`, no IDs, and no `aria-label` or `aria-labelledby` on endpoint, channel and access code. | Associate the visible labels with unique input IDs. Preserve the current panel composition. Verify accessible names and clicking a label to focus its input. |
| High | A historical SSE example reads as actively streaming | Step 11. The selected operation was received on 19 November; the captured review on 6 December still shows `Streaming…`. The renderer falls back to this label when a usable frame timestamp and explicit completion marker are missing. | Establish stream state from authoritative lifecycle data; represent unknown state explicitly. Make archived/completed Storybook examples truthful. Verify actual live-stream updates separately. This observation does not establish that all production SSE operations are mislabeled. |
| Medium | Insights graphs lack a visible numeric vertical scale | Step 7. The graph legends name Response time and Baseline, but no vertical tick values or axis unit are visible. Side metrics and hover values supply milliseconds, while the graph itself shows trend without readable magnitude. Source inspection confirms `showYAxis={false}`. | Add a restrained millisecond scale or explicit range labels. If this is intentionally a sparkline, simplify its grid and make its trend-only role explicit. Verify cross-endpoint interpretation before changing scale domains. |
| Medium | Rule editor setup consumes most of the initial viewport | Step 5. At 720px height, the Conditions heading is only reaching the sticky footer; condition fields and actions require scrolling. The wide modal provides ample horizontal room, but name, description, priority/active and event setup are stacked vertically. | Keep the requested wide editor. Reduce low-value setup height, use horizontal space for appropriate short fields, and retain the footer. Make the first condition visible sooner without shrinking input text or targets. |
| Medium | Dropdown affordance varies in the rule editor | Step 5. Event trigger resembles a plain input and has no visible chevron, while All conditions match clearly exposes a dropdown chevron. | Apply a consistent select trigger treatment to event, operator, value type and action type. Retain the searchable combobox for fields that need search. This assessment does not recommend replacing every select with a combobox. |
| Low | Repeated explanatory copy adds scanning work | Step 4. The expanded Operation received step repeats the rule description already visible immediately above, then adds event and condition-logic prose in the same paragraph. | Remove the duplicated description from the step. Keep the event explanation concise and expose the condition logic where it aids interpretation. Preserve technical action names where needed for accurate inspection. |

## What is working

- **Typography:** IBM Plex Sans gives the interface a deliberate character, while monospace identifies paths, IDs and payloads. The compact scale is appropriate for sustained inspection. Large Statistics/Usage totals are useful exceptions to the normal interface scale.
- **Hierarchy:** selected rows, shaded table headings and lighter section counts are recognizable. Request/Response sections form a connected surface. MCP Input/Output and Properties have clear containment.
- **Color:** blue selection, HTTP method/path color, green success, red failure, and MCP category distinctions support scanning. Do not assign arbitrary new colors to ordinary controls. Distinct content-type hues should remain a small local aid alongside visible labels.
- **Layout:** the primary workflow receives the available width. The split navigation and header connection entry are appropriate. The trace timeline receives a useful share of the canvas and gives operations an understandable temporal structure.
- **Dashboard composition:** Statistics has a clear KPI tier before charts. Usage clearly distinguishes totals, source breakdowns and entitlements. Their metric cards serve real comparisons.
- **Templates:** the group sidebar, fixed search area, concise Event/Actions summary and opt-in details are a strong application of progressive disclosure.
- **Controls:** compact actions and current count treatments support density. Keep accessible names and tooltips reliable for the icon-only toolbar.

## Screen review and captured evidence

1. **Request History and MCP inspection, strong.** Clear list/detail split and technical identity. Several MCP sections share similar weight, but containment and explicit labels make them navigable. On the example reviewed, output begins below the initial fold; existing collapse controls are useful. No recommendation to remove the approved sections.

   ![Request History and MCP inspection](../../../artifacts/design-assessment-2026-12-06/01-workspace-mcp.jpg)

2. **Filter and sorting drawer, sound.** Full-width parent bars distinguish Sorting and Filters, with lighter subgroup bars, section resets and a pinned result summary. It is intentionally dense. Keep the accepted structure.

   ![Filter and sorting drawer](../../../artifacts/design-assessment-2026-12-06/02-filter.jpg)

3. **Request detail, strong.** Connected Query parameters/Headers/Body surface, light counters and code typography work together. This review observed collapsed query and header sections; it did not repeat every empty-state test.

   ![Request detail](../../../artifacts/design-assessment-2026-12-06/03-request.jpg)

4. **Trace, strong; Rules overview, sound.** Trace bars, group nesting and selected-row treatment communicate sequence. The properties/detail pane supports the selected operation. Rules has clear live/inactive states and an understandable event/condition/action sequence. Expanded Rules repeats descriptive copy, as noted above. The screenshot below records the trace state; Rules notes are from the fresh expanded-rule browser observation.

   ![Trace timeline and operation details](../../../artifacts/design-assessment-2026-12-06/04-trace.jpg)

5. **Rule editor, refinement recommended.** Width is appropriate. The initial viewport spends too much height on configuration before conditions, and select affordance is inconsistent.

   ![Rule editor](../../../artifacts/design-assessment-2026-12-06/05-rule-editor.jpg)

6. **Statistics, strong.** KPI cards give totals and rates clear emphasis; controls are compact and right-aligned; chart headings and legends are readable. The long dashboard merits normal scrolling rather than compressing every chart to fit one viewport.

   ![Statistics](../../../artifacts/design-assessment-2026-12-06/06-statistics.jpg)

7. **Insights, refinement recommended.** Endpoint identity and health metrics scan well. Trend graphs need a clearer magnitude/scale contract.

   ![Insights](../../../artifacts/design-assessment-2026-12-06/08-insights.jpg)

8. **Usage, strong.** Traffic totals, labeled Proxy/Ingress tracks and allowances have distinct roles. Consistent source colors support comparisons across the three operation cards.

   ![Usage](../../../artifacts/design-assessment-2026-12-06/07-usage.jpg)

9. **General Settings, sound.** Sidebar and shaded section headers are clear. Long definition rows have substantial space between label and value; this is a lower-priority opportunity for a constrained information width on large screens. It does not require the entire page to become narrow.

   ![General Settings](../../../artifacts/design-assessment-2026-12-06/09-settings.jpg)

10. **Connection panel, visually strong; accessible-name fix required.** Position and grouping fit the navigation. Visible labels need programmatic association with inputs.

    ![Connection panel](../../../artifacts/design-assessment-2026-12-06/10-connection.jpg)

11. **Streaming Response, sound layout; state clarity needs correction.** Event navigation, payload area and Events/List/Source controls are clear. The historical example displays a misleading streaming state.

    ![Streaming Response](../../../artifacts/design-assessment-2026-12-06/13-streaming-response.jpg)

12. **Template catalog, strong.** Useful grouping, concise summaries and opt-in details. The loading state was observed before the populated catalog; the accepted screenshot shows the loaded catalog.

    ![Template catalog](../../../artifacts/design-assessment-2026-12-06/11-templates.jpg)

13. **Approved prototype comparison.** Same MCP operation and desktop viewport. The current structure follows the reference. Badge placement and tag treatments incorporate later user decisions. The prototype retains labeled Trace/Copy/Replay actions at this width, while the implementation uses compact icons; this is a discoverability tradeoff, not a reason to discard the compact toolbar preference.

    ![Approved prototype](../../../artifacts/design-assessment-2026-12-06/12-prototype.jpg)

## Recommended sequence

1. Fix the connection-field names and clarify historical/live/unknown SSE state.
2. Review Insights scale labeling and the rule editor's initial viewport, including select affordance. Apply small refinements against the existing design.
3. Remove repeated explanatory copy where it slows scanning.
4. Begin dark-mode alignment with the same semantic hierarchy.

## Limits

This is a qualitative desktop/light assessment with a small amount of DOM and source confirmation. The score is a design judgment, not a measured usability outcome. Fresh screenshots are saved under `artifacts/design-assessment-2026-12-06/`; they are local review artifacts and are not baseline approval.

The session exercised navigation, the filter drawer, request inspection, trace entry, rule expansion/editor, the template catalog and connection panel. It did not submit settings, replay traffic, alter rules, or run a complete keyboard, screen-reader, contrast, zoom, performance or regression suite. It did not assess dark mode, mobile, every Settings subpage or every loading/error/payload variant. No full accessibility conformance claim is made. Automated contrast checks and timed microinteraction evaluation remain separate verification work.
