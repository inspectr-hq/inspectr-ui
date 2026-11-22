# Inspectr: design review and modernization proposal

Date: 20 November 2026. Status: Signal Workbench's structure and cobalt dark/light pair preferred; [functional parity corrections](functional-parity.md) are being incorporated. Keep direct top-level navigation links, not the rejected module dropdown. See [light and dark palette comparisons](palette-refinement.md). All earlier explorations remain preserved for inspiration.

Current interaction correction: Query, Headers and Body expand independently; toggling one leaves the others unchanged. This supersedes the older single-open mock behavior.

Tracing update: the [restored original workflow](tracing-refinement.md) is implemented in the isolated prototype. Its grouped timeline, resizable panes and protocol-specific inspector replace the simplified trace demonstration. Request History light styling is approved; tracing awaits visual review before proceeding to the remaining design checks.

Latest implementation, 21 November: [light-mode refinement](light-mode-refinement.md) adds the approved typography, table-heading structure, compact pagination, colored badges and grouped payload disclosures. Review light mode first; dark-mode alignment follows acceptance. All earlier mock screenshots remain preserved.

Interactive V7 prototype: [review and verification](prototype/README.md), with [visual QA](prototype/design-qa.md). The isolated request-history prototype is implemented and compared with the selected references; production migration remains a later phase.

Latest visual references: [Signal footer v7](concepts/signal-footer-v7/README.md). V7 moves the icon-only Table/List toggle into the bottom pagination footer and removes Page 1 of 1. This revision reconciles Table/List choice, the proposed default one-line table with headers, the single-open accordion preference, the Metadata label and the retained flat inspector/navigation decisions. Earlier v3-v6 images remain exploration history. Static mocks do not establish complete protocol/trace coverage or validated interaction behavior.

Production code, dependency manifests, configuration, stories, and built output have not been changed. This proposal uses the running Storybook from the local checkout of [inspectr-ui](https://github.com/inspectr-hq/inspectr-ui), rather than a reconstructed interface.

## Decision brief

The developer's primary task is to find a captured HTTP request or webhook, understand its request/response, then copy or replay it. Request History should own the screen. Other modules support occasional work and should not consume a persistent navigation column.

User clarifications: a permanent application sidebar takes too much width, and a module dropdown is not preferred. Keep the direct top-level links and allocate horizontal space to requests and payloads. The earlier sidebar and module-dropdown sketches remain preserved for inspiration.

The user also confirmed that the operations list must remain on the left and selected request details on the right. Keeping the operations list visible enables rapid switching without losing context. All three final directions preserve that arrangement. Earlier top-table and bottom-tray sketches are superseded.

Signal Workbench is the preferred direction, with the cobalt dark/light pair. Preserve its highlighting and two-pane request workspace without an application sidebar. Earlier Protocol Ledger and Relay Focus images remain inspiration references. Palette-only mocks are incomplete workflow references; the functional parity corrections explicitly restore the current product's controls and conditional information.

## Audit verdict

Inspectr has the right functional ingredients: a resizable request/detail split, syntax-highlighted payloads, cURL copy and replay, HTTP and MCP details, trace correlation, rule automation, and an embeddable shell. The design needs a clearer attention model and a consistent component foundation. A large navigation redesign or a feature rewrite is unnecessary.

The most serious issues are narrow-screen reflow, inaccessible custom interaction patterns, and incomplete propagation of theme tokens. The largest visual opportunity is to move visual weight from containers and generic headings to the selected operation and its payload.

## Current-run audit steps

Captured through the in-app browser on the existing Storybook at port 6006. Desktop screenshots are 1440 x 1024; mobile screenshots are 390 x 844. Each image below was saved and reopened during this audit. Fixture dates are preserved in these existing-screen captures.

| Step | Surface and action | Health | Evidence |
| --- | --- | --- | --- |
| 1 | Workspace, select POST /v1/checkouts | Useful workflow; excess visual chrome | [Desktop request](audit/01-request-checkout-desktop.jpg) |
| 2 | Workspace, open Rules | Clear entry; nested containers and redundant actions | [Rules](audit/02-rules.jpg) |
| 3 | Expand an existing rule | Understandable sequence; action hierarchy is weak | [Expanded rule](audit/03-rule-editor.jpg) |
| 4 | Open Edit rule | Needs accessibility and information hierarchy work | [Rule dialog](audit/04-rule-dialog.jpg) |
| 5 | Open Statistics | Useful overview; dense controls and competing chart treatments | [Statistics](audit/05-statistics.jpg) |
| 6 | Reflow Statistics to 390px | Controls stack; charts are pushed below the first screen | [Mobile statistics](audit/06-statistics-mobile.jpg) |
| 7 | Open Settings > Mock | Readable configuration; primary product capability is hard to discover | [Mock configuration](audit/07-mock-settings.jpg) |
| 8 | Open Replay target menu | Target selection exists; unavailable target needs an explanation | [Replay menu](audit/08-replay-target.jpg) |
| 9 | Reflow Request History to 390px | Poor: list, path, toolbar and body clip | [Mobile history](audit/09-history-mobile.jpg) |
| 10 | Open TracingApp default | Useful timeline; styling differs from request inspection | [Trace](audit/10-tracing.jpg) |
| 11 | Open InspectrEmbeddedApp FullyThemed | Partial theming: dark shell around light content | [Embedded theme](audit/11-embedded-theme.jpg) |

An additional 670px request screenshot is retained as diagnostic evidence in `audit/01-request-checkout.jpg`; it is not the desktop reference.

### 1. Request inspection

![Current desktop request inspection](audit/01-request-checkout-desktop.jpg)

Strengths: the list remains visible while inspecting an operation; code is readable; request/response, export, replay and cURL copy are adjacent to the operation.

Weaknesses: the generic Request Details heading competes with the endpoint. The metadata card occupies about 200px before tabs and repeated gray disclosure bars. Status pills, blue selection, colored HTTP methods, cyan import/export, green recording, red delete and the disconnected footer all compete. The list toolbar uses three visually unrelated button colors. The payload starts about halfway down the screen. Request and response deserve the largest uninterrupted area.

Recommendation: use a compact operation identity strip, a tight metadata row, restrained section labels, and one consistent action hierarchy. Keep the resizable request/detail relationship. Keep destructive controls accessible in an overflow or explicit bulk-action context instead of coloring every row's remove affordance red.

### 2. Rules overview

![Current rules overview](audit/02-rules.jpg)

Strengths: the title, rule count and Add rule action are clear. Active state is expressed with text and an icon as well as color.

Weaknesses: the list is a card containing a header region and a stack of individually bordered cards. Operation Tags receives nearly a third of the workspace even with only three entries. There are simultaneous global and local import/refresh actions.

Recommendation: a single grouped rule list with title, trigger and state columns; put tag administration in an adjacent tab or collapsible secondary region. Preserve templates and import without giving them the same emphasis as creation.

### 3. Expanded rule

![Current expanded automation rule](audit/03-rule-editor.jpg)

Strengths: the trigger, conditions and actions form a recognizable sequence.

Weaknesses: six equal-weight footer actions make it harder to distinguish Edit and Pause from Duplicate, Export and Delete. The explanatory trigger text wraps across a wide line. The colored square icons are more prominent than condition paths and values.

Recommendation: retain the sequence, tighten its typography, render JSON paths and comparison values in monospace, and group secondary actions into a menu. Make the active/inactive state a predictable control with explicit feedback.

### 4. Rule editor

![Current rule editing dialog](audit/04-rule-dialog.jpg)

Strengths: the sticky save footer keeps the final action visible; existing inputs contain meaningful labels and explanatory copy.

Weaknesses: Edit rule, Edit Rule and Editing repeat the same information. Event Trigger and Event repeat the selector. A dialog contains a panel containing Rule Flow containing further panels. The field identifying the rule is labeled Edit Rule rather than Name. Conditions are already below the fold on desktop. The source uses a custom fixed div overlay instead of an accessible dialog primitive. In the captured accessibility tree the editor is not exposed as a dialog and focus remains on the background Edit button after opening.

Recommendation: one named dialog or dedicated editing surface; one event field; compact condition rows; consistent field errors; sticky Cancel/Save. Use a dialog primitive for focus entry, trapping, return, Escape and background inertness. Test those behaviors rather than assuming them from a screenshot.

### 5. Statistics

![Current statistics overview](audit/05-statistics.jpg)

Strengths: four headline values, date controls and endpoint statistics are useful. Existing fixtures make a populated screen review possible.

Weaknesses: the page combines card-heavy KPIs, nested chart metrics, blue/orange/teal/red series, raw variable names in legends and several equal-weight time controls. A red destructive action sits beside Refresh. Chart heights leave little room for the endpoint questions a developer is likely to ask next.

Recommendation: establish a compact metric strip and one primary traffic or latency visualization, followed by prioritized endpoint detail. Replace variable-name legends with human labels such as Minimum, Average and Maximum. Define consistent status semantics and a separate ordered latency series palette. Preserve Overview and Compare functionality.

Fixture limitation: the page header uses today's date while chart fixtures are anchored to 15 January 2026. This is a Storybook clock/data alignment issue in this audit, not evidence of a production analytics defect.

### 6. Statistics on mobile

![Current mobile statistics](audit/06-statistics-mobile.jpg)

Strengths: controls and headline metrics stack instead of remaining desktop-sized.

Weaknesses: the first screen is almost entirely controls and KPI containers. The horizontally scrollable module navigation exposes only part of later destinations without a strong affordance.

Recommendation: a two-column compact metric summary, a single date-range trigger, and an explicit module menu. Prioritize useful numbers and the primary chart before secondary controls. Additional lower-page chart reflow and zoom testing remain necessary.

### 7. Mock configuration

![Current mock settings](audit/07-mock-settings.jpg)

Strengths: status, OpenAPI source and example count are readable; the configuration action is clear.

Weaknesses: a primary Inspectr use case is reachable only through a generic Settings destination. The label Set OpenAPI is terse for an existing configuration. There is ample empty space but little guidance about where mock behavior applies.

Recommendation: keep the existing configuration capabilities, expose Mock configuration as a secondary top-menu destination linking to the existing settings route, and distinguish configured, active, launching and failed states. Do not invent a per-request mock editor or a new mock-from-capture capability.

### 8. Replay target selection

![Current replay target menu](audit/08-replay-target.jpg)

Strengths: host and Inspectr targets are already distinguished. Escape closes the observed Headless UI menu and returns focus to its trigger.

Weaknesses: the visible main button says Replay but its current target is disclosed inside the menu. The unavailable Inspectr target gives no recovery guidance in this fixture.

Recommendation: surface the selected target as concise supporting text or a named split action. Preserve disabled capability states, explain their dependency where known, and show pending, success and failure feedback. The prototype must simulate replay locally and must not send real HTTP requests.

### 9. Request History on mobile

![Current mobile request history clipping](audit/09-history-mobile.jpg)

The two-pane relationship remains even when each pane is too narrow. Endpoint text becomes unrecognizable; toolbar controls extend past the viewport; metadata and code clip. This prevents the main debugging task, rather than being a spacing defect.

Recommendation: below the tested usable two-pane width, show the list or the selected request as separate views. Provide Back to requests, retain filters and scroll position, and allow only the code area to scroll horizontally. Use available container width for the embedded library, not only the browser viewport.

### 10. Trace inspection

![Current trace inspection](audit/10-tracing.jpg)

Strengths: linked requests, grouped operations, duration bars and properties are valuable. The timeline/detail split matches the underlying debugging task.

Weaknesses: trace headers, all-capital section labels, badges and property typography differ from request details. Supporting labels and timestamps appear faint. The first detail view emphasizes a long identifier table rather than a payload. Two bordered cards surround further bordered sections.

Recommendation: reuse the operation identity strip, code surface and metadata disclosure from Request History; retain the timeline as the feature-specific component. Default disclosure states should suit the selected operation type. Measure contrast for labels and timeline marks in both themes.

### 11. Embedded theming

![Current custom dark shell with light content](audit/11-embedded-theme.jpg)

The FullyThemed story provides all seven supported tokens, but only the shell and module tabs visibly adopt them while request content retains light styles in this light-preference browser. This confirms incomplete custom-token propagation, not a complete test of system dark mode.

Recommendation: one scoped semantic token contract for every control and feature, including Monaco and overlay portals. Keep per-instance theming independent so two embedded Inspectr instances can use different themes on the same host page.

## Prioritized findings

| Priority | Finding | Evidence | Design response |
| --- | --- | --- | --- |
| P1 | Request workflow clips on narrow containers | Step 9 | List/detail navigation with preserved context |
| P1 | Request selection lacks keyboard semantics in source | Step 1 and `RequestListItem.jsx` | Native links/buttons or an explicitly designed accessible row pattern |
| P1 | Rule overlay lacks dialog semantics and focus entry | Step 4 and `RuleBuilderDialog.jsx` | A single accessible dialog primitive |
| P1 | Per-instance token customization stops at shell | Step 11 and global CSS | Scoped tokens propagated through features, editors and portals |
| P2 | Payload hierarchy is weaker than its containers | Steps 1, 8, 10 | Compact identity strip and large readable code surface |
| P2 | Too many unrelated action and status colors | Steps 1, 2, 5 | Semantic status roles, consistent primary/secondary/destructive variants |
| P2 | Repeated content and nested surfaces in rules | Steps 2, 3, 4 | One editing hierarchy and compact structured rows |
| P2 | Primary product actions are hard to discover | Steps 7, 8 | Clear replay target and direct menu access to existing mock configuration |
| P2 | Header button text has a contrast risk | `HeaderActionButton.jsx` | Contrast-tested action tokens |
| P3 | Typography and component language drift by feature | Steps 1, 5, 10 | Explicit type scale and shared feature recipes |

Source evidence: `RequestListItem.jsx` attaches selection to a clickable `li` without tabIndex, keyboard handling or a native selection link; its remove button exposes an unqualified multiplication symbol. `RequestDetail.jsx` also uses a clickable span for copying the URL. `RuleBuilderDialog.jsx` implements the overlay with ordinary divs and no focus-management primitive. These are implementation findings, not claims based on color alone.

For the header action's declared `text-cyan-500` on white, the Tailwind 3 color pair #06b6d4/#ffffff calculates to approximately 2.43:1, below the normal small-text target. This calculation uses declared source colors; all rendered variants, backgrounds and hover states still require measurement. The present UI also needs accessible names for its icon-only list actions and an explicit focus-visible system.

## Evidence limits

This is a representative UI and source audit, not a full accessibility certification or end-to-end backend test. It does not claim screen-reader, zoom, forced-color, all-keyboard, contrast or performance compliance. Only the replay menu's Escape behavior was directly exercised. Rule saving, replay execution, capture/network lifecycle and mock launch were not executed. The Workspace uses local fixtures and deliberately reports Disconnected. That state does not prove a production connection issue. System dark preference was not changed; the theme finding above is specifically about the custom embedded token contract.

The fixtures and existing source establish regression coverage potential, not freshly passing baseline results. Existing historical checks in PLAN.md were read but not rerun as part of this design-only phase.

## Next artifacts

- [Visual directions and their tradeoffs](directions.md)
- [Component architecture and design-system proposal](architecture.md)
- [Six-phase migration and prototype acceptance strategy](migration.md)

Suggested review checkpoint: `docs: audit Inspectr and propose design directions`

MCP and Metadata request-details follow-up: [original comparison, component structure and verification](mcp-metadata-refinement.md).

22 November follow-up: [rich MCP discovery, live reference and category colors](mcp-rich-discovery.md).
