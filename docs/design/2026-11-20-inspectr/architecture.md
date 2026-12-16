# Proposed component architecture and design-system contract

Status: proposal for review, not an implementation or an approved API change.

## Product structure

Request History is the default daily workspace. The user prefers direct top-level links: Request History, Insights, Statistics, Usage, Rules and Settings. Keep those in the top bar alongside Inspectr and recording state; remove the earlier module-switcher dropdown proposal. Mock configuration remains in Settings > Mock. Trace views remain prominently reachable through applicable View trace actions and supported trace routes. No persistent application sidebar or icon rail is proposed.

Preserve deep links, history/back behavior, feature gates and embedded module ordering. Only show destinations available in the current host and capability configuration. Top-level links must remain readable and reachable at constrained widths. Compact layouts may reflow or use an explicit responsive navigation treatment, but the desktop design must not replace the requested direct links with a dropdown.

Request panes are feature content, not navigation. The desktop arrangement is confirmed: operations on the left, request details on the right. Preserve rapid switching, stable row selection and list position while details load. In narrow containers, use a list view and a detail view with Back to requests, retaining selection, filters and list position. Do not shrink two unusable panes next to each other.

## Layers

| Layer | Owns | Must not own |
| --- | --- | --- |
| Theme boundary | Scoped variables, theme choice, density, portal container, editor theme | Network connections or application routes |
| UI primitives | Accessible buttons, inputs, fields, menu, dialog, tabs, tooltip, badges, skeletons | Inspectr API payload shapes |
| Shared patterns | Operation identity, code/payload viewer, status/method labels, metadata, empty/error state, filter controls | SSE or IndexedDB lifecycle |
| Feature views | Request history, request details, trace timeline, rule builder, statistics, settings | New copies of provider state |
| Existing containers and hooks | Client calls, stored settings, selection, routing, registration, SSE recovery, Dexie | Repeated visual variants |
| Public exports | Existing components, provider, hooks, theme/storage helpers and CSS entry | Internal primitive implementation details |

Use function components and composition. Keep current JSX conventions; a simultaneous TypeScript or React major-version migration is unnecessary. Extract stateful adapters only when they clarify a real boundary. Existing context and data models remain authoritative.

## Proposed internal modules

These are future boundaries, not a request to move the entire repository at once.

```text
src/components/ui/             Owned shadcn primitive source and variants
src/components/patterns/       Shared Inspectr feature compositions
src/components/operations/     Existing operation views and compatibility adapters
src/components/rules/          Existing rule engine views and forms
src/components/tracing/        Existing trace-specific views
src/components/dashboards/     Existing analytics wrappers and chart compositions
src/components/settings/      Existing configuration views
src/styles/global.css          Existing CSS entry, semantic tokens and theme mapping
src/context/                   Existing provider and lifecycle
src/hooks/                     Existing routing and storage hooks
```

Keep existing public exports and component file entry points available. Introduce adapters rather than breaking consumer imports while feature internals are replaced. Add public exports intentionally rather than exposing every generated shadcn component.

## Primitive foundation

Confirmed component-library choice: shadcn/ui replaces Tremor across the product. The shared component layer is owned shadcn source, with Inspectr-specific compositions above it. This is an explicit migration requirement, not an optional alternative to retaining Tremor.

Use shadcn as owned source, not as a visual identity. Choose one primitive base and pin it when the implementation begins. Provisional recommendation: Radix-based shadcn components, because the project already uses Radix Tooltip; convert Headless UI interactions by feature and avoid a third simultaneous interaction system. Base UI is also supported by current shadcn documentation, but a change of base should be a deliberate dependency decision after compatibility checks, not a prerequisite for this redesign.

Before installation, inspect the current registry, React 18 compatibility, generated source, peer dependencies and package output. Do not run a preset overwrite or scaffold a new app inside this published library. No shadcn configuration currently exists in the checkout.

| Current usage | Proposed owned replacement | Preserve |
| --- | --- | --- |
| Tremor Button, HeaderActionButton, miscellaneous buttons | Button variants and a composed split action | Disabled, pending, destructive and keyboard states |
| Tremor Badge, method/status utility functions | Badge plus HttpStatus and HttpMethod patterns | Numeric status, method text and source compatibility |
| Tremor Card | Flat section or Card only when content is an actual separate object | Heading associations and density |
| Tremor/Headless UI select, menus, tabs and overlays | One consistent primitive stack | Selection, focus, portal positioning, Escape and validation |
| RuleBuilderDialog custom overlay | Named Dialog or Sheet with field compositions | Dirty state, save/cancel behavior and return focus |
| Repeated error/loading placeholders | Alert, Skeleton and empty-state pattern | Retry callbacks, existing error messages and state distinctions |
| Tremor charts | Owned shadcn Chart compositions with a directly declared Recharts dependency | Labels, units, data transforms, comparison controls and tooltips |
| Existing Monaco integration | CodeSurface and PayloadViewer around Monaco | JSON/XML, copy, content types, existing workers and offline policy |
| ToastNotification | One consistent feedback surface | Existing success/error outcomes and readable announcements |

The current source imports Tremor in 45 files. This is a cross-feature migration, not just a dashboard replacement. Inventory each imported symbol and its behavior before removal. Charts, form controls, layout components and Insights tables all need a migration path.

## Shared Inspectr patterns

Functional parity is a design gate. The earlier palette mocks omitted Sync, Delete all, per-row deletion, bottom pagination, the resize grip, several detail actions, collapse and expanded metadata. The [functional parity matrix](functional-parity.md) defines their explicit locations and conditional behavior. Those omissions are not approved feature removals.

### Operation details adapt to capabilities

The common inspector shell must not become a single HTTP JSON viewer. An operation can combine transport, protocol and content capabilities: an MCP exchange can arrive over HTTP/SSE and can also belong to a trace. Do not model HTTP, MCP, SSE and trace membership as mutually exclusive operation types.

Preserve the current `RequestDetailsPanel` behavior: Request and Response are available for ordinary operations; Info is conditional on guard/directive metadata; MCP is conditional on `isMcpOperation`. Response content chooses the appropriate source, JSON, preview or SSE events representation. Retain HTML/image/binary and other supported content handling, rather than redesigning solely around JSON fixtures.

| Capability | Required detail experience |
| --- | --- |
| Ordinary HTTP or webhook | Request/response headers, parameters, bodies, timing, tags and existing actions |
| MCP | Method/category context; tool arguments; structured/content/raw results; tools, prompts, resources and session-specific displays where currently supported |
| SSE | Chronological event frames, event IDs/types/timestamps, expandable payloads, source view, malformed/raw handling and single-JSON-frame behavior |
| Inspectr metadata | Conditional Info view for guard/directive information |
| Trace membership | Prominent View trace entry preserving the selected operation and an explicit return path |

Use a capability-driven composition of existing feature renderers behind shared visual primitives. The operation header, spacing, tabs, code surfaces and action variants can be shared; the protocol-specific information architecture must remain appropriate to its content. When moving between operations, keep a detail tab only if it is valid for the new operation, otherwise choose a valid fallback. Do not flash the previous operation's content while the next operation loads. Preserve list position, filters and keyboard focus during rapid switching.

### Trace inspection is a primary debugging workflow

Trace is a distinct correlated-operation workspace, not an extra payload tab or a metadata card. Preserve its trace selection, grouped timeline, per-operation timing/duration, filters, operation selection, deep links and Back to request behavior. The selected timeline operation needs the appropriate HTTP/MCP/content-specific details, using shared renderers where their data contracts permit reuse.

Keep timeline navigation visible while inspecting steps, just as the ordinary history view keeps its operation list visible. A trace may contain mixed operation capabilities. Include the existing MCP initialize, tools/list and tools/call sequence and high-volume trace story in design validation. Access to traces must remain discoverable from trace-linked operations and the supported trace routes/module entry points; it must not be hidden solely in a secondary metadata disclosure.

The current visual concepts only show ordinary HTTP details. Their selection establishes the visual language and list/detail structure, not approval of unshown MCP, SSE or trace layouts. Before production implementation, show and validate those representative states in the selected direction.

- **OperationIdentity:** method, readable path, status text/code, duration, URL and optional tags. Reused in requests, traces and replay context. It is the visual signature of the product.
- **CaptureControl:** idle/recording/pending/disabled states, named text action and count. It must not conflate connection with recording. Preserve the existing recording semantics.
- **ConnectionStatus:** connected, reconnecting, disconnected and failed states with text and a recovery action. Keep this subordinate during ordinary inspection.
- **RequestFeed / RequestRow:** deterministic columns, stable selection, explicit keyboard interaction, no focus movement when live items arrive. Preserve query-parameter visibility, filters and pagination.
- **OperationActions:** copy cURL and existing variants, replay with explicit target, export, refresh and secondary menu. Preserve disabled capability states.
- **PayloadViewer:** body, headers and parameters using shared tab/disclosure styles; copy feedback; syntax theme; long-line scrolling confined to content.
- **FilterBar / FilterPanel:** preserve status/method/path/time/tags/MCP/duration/host filtering; expose active filters and reset without forcing every control to stay visible.
- **RuleConditionRow / RuleActionRow:** field name, operator, typed value and reorder/remove controls; one trigger field and one save action.
- **Metric / ChartFrame:** meaningful labels, units and legends; status colors separate from ordered latency colors; textual summaries where needed.

This list defines reusable seams. Do not create a single generic mega-component that switches among all modules.

## Token architecture

Use three levels: palette primitives, semantic roles, component variants. Expose semantic CSS variables through the existing `--inspectr-*` namespace, then map shadcn variables and Tailwind v4 theme utilities to them within an Inspectr theme boundary. Do not make every feature choose raw color utilities or independent `dark:` overrides.

Maintain backward compatibility with the existing seven theme inputs:

| Existing token | Proposed role |
| --- | --- |
| surfaceBackground | Main application canvas |
| surfaceMuted | Supporting panels and inset code surfaces |
| borderSubtle | Dividers and quiet structural edges |
| textPrimary | Main text and high-value identifiers |
| textSecondary | Labels and metadata |
| accentPrimary | Primary action and selected/focus accent |
| accentPrimaryContrast | Text on primary action |

Add semantic roles for elevated/popover surfaces, input background/border, muted text, focus ring, selection background/border, disabled state, success, warning, error, HTTP methods, chart series and code syntax. Keep these optional with derived defaults so current consumers do not need a new configuration object to render correctly.

Theme precedence remains local component theme configuration over provider configuration, as implemented today. Audit whether omitted tokens intentionally fall back to defaults rather than silently merging provider and local objects differently.

Avoid setting global document colors or a document-wide dark class for one embedded instance. Provide theme classes/data attributes and variables on an instance boundary. Attach overlay portals to an appropriate themed container or propagate the instance variables deliberately. Give Monaco equivalent theme values; test two simultaneous differently themed instances and a neutral host page.

## Candidate dimensions and type

These measurements become implementation targets after direction selection. Generated mockups communicate composition; do not copy malformed generated text or incidental spacing as specification.

| Element | Proposed target |
| --- | --- |
| Base spacing | 4px; commonly 4, 8, 12, 16, 24 and 32px |
| Main text | 13px chrome, 14px reading text; 20px line height |
| Code | 13px with 20px line height; user zoom remains usable |
| Supporting text | 12px minimum for secondary metadata |
| Operation title | 16px, semibold; path remains readable |
| Page title | 24px for secondary modules, used sparingly |
| Compact control | 32px high; adequate pointer target spacing |
| Default control | 36px high; 40-44px for coarse-pointer interactions |
| Request row | 36px Table; approximately 56px for two-line List |
| Radius | 4-6px controls, 8px overlays; no rounded boxes around every section |
| Frame | 48px top bar; pagination remains at the bottom of the operations pane |
| Workbench feed | Target 320-360px at 1440px, adjustable with a usable minimum |

Use UI weight and foreground roles for hierarchy before escalating font size. Use monospace for identifiers, paths, JSON paths and payloads; tabular numerals for times and durations. Choose one UI family and one code family after selection and load them explicitly. Existing computed Request Details typography is a system sans stack; the `@theme` font declaration alone does not establish an installed or active Inter font in the current Tailwind 3 pipeline.

Approved light-mode refinement, implemented in the isolated prototype on 21 November: explicitly load IBM Plex Sans for UI and JetBrains Mono for code/technical values. Keep the compact scale. Use 12px semibold column labels on a neutral heading band, 13px semibold payload section titles and 28px desktop footer pagination. Group independently expandable payload sections within one shared border. Protocol/authentication/stream badges are owned shadcn variants backed by semantic background/foreground tokens. Production adoption and dark-mode alignment remain subsequent work; see the [current refinement report](light-mode-refinement.md).

## Light and dark themes

Every selected direction needs both themes, even though each concept image shows one. Dark mode is a separate surface and syntax system, not an inverted screenshot. Light mode must use a darker accent for text/actions when a light cyan is unsuitable. Both themes share spacing, hierarchy, semantic meaning and focus behavior.

Signal's proposed dark cyan #73DDE8 on #111416 has strong computed contrast; it is not appropriate as small text on white. Protocol's deep teal supports a light theme. Relay's copper is an action accent, not a warning indicator. Final colors, including syntax, selection, chart series and hover states, require rendered contrast measurements before acceptance.

## Accessibility and microinteractions

Target WCAG 2.2 AA behavior and contrast, then verify. Ordinary text should reach 4.5:1, qualifying large text 3:1, and required non-text UI indicators 3:1 against adjacent colors. Meet the applicable 24px target-size requirement or its spacing exceptions; make coarse-pointer controls larger. Do not label the system compliant based on mockups.

Use native semantics for request selection; keep row selection and deletion as separate focusable actions. Menus must have accessible names, dialogs must expose a title, tabs must announce selection, and all controls need a visible focus state. Test the panel separator by keyboard and expose its orientation, bounds and current value if resizing is retained.

Suggested timings: hover/press feedback 100-150ms; menus and panels 120-180ms; avoid moving the page or focus after each captured request. Respect reduced motion. Replace an indefinite pulse with a quiet recording indication where it adds no information. Copy feedback should change the action label briefly without shifting the layout; replay should show pending, then a result or a recoverable error. Announce meaningful completion/errors with an appropriate live region, not every live traffic row.

Do not claim unsaved changes, replay results, latency reductions or connection states that the implementation has not produced.

## Technical sources checked

- [shadcn theming](https://ui.shadcn.com/docs/theming): semantic variables and foreground/background roles.
- [shadcn Base UI support](https://ui.shadcn.com/docs/changelog/2026-01-base-ui): current base choices; this does not decide the project's base automatically.
- [Tailwind upgrade guide](https://tailwindcss.com/docs/upgrade-guide): infrastructure and browser-compatibility constraints for the later migration.

The architecture above is a project-specific proposal based on those sources and the local code, not an upstream-prescribed migration order.


## Shared form treatment (2026-12-06)

The approved connection popover sets the form baseline: 13px IBM Plex Sans values,
32px single-line controls, 6px corners, 10px horizontal inset, quiet neutral borders
and muted placeholders. Keyboard focus remains visibly blue; validation stays red.
The input border role is `--ui-input` (`#cdd4df` light, `#3e4754` dark), including
shared selects and existing scoped Rules and Settings controls. Embedded theme overrides
continue to supply that role.

`ui/input.jsx` owns shared text-control classes. `ui/textarea.jsx` reuses them while
allowing multiline height. Connection, schema text/number/password/array inputs,
object fields, rule descriptions/import payloads, connector descriptions and license
entry use those primitives. Payload-specific monospace styles remain deliberate overrides.

Connection actions use the prototype's Refresh CW, Save and Plug Zap stroke icons.
The field labels are associated with unique input IDs. The new Header Light and Header
Dark SettingsPanel stories use local fixtures so service discovery cannot replace their
example values.

Verified with 187 component tests, palette-generation unit checks, library and Storybook
builds, and browser review of connection forms, rule editors and shared Settings inputs.
