# Phase 3: Tremor replacement

Completed locally 2026-11-27. The result is an owned shadcn/ui foundation, with production behavior and appearance preserved before Tailwind 4 and the approved visual redesign.

## Boundaries

React remains a peer dependency at 18.3.1 and Tailwind remains version 3. The existing library entry points, embeddable features, theme contract, protocol viewers and timeline stay in place. No prototype files or prior design images are removed. The frozen phase 2 baseline remains the reference, without automatically approving changes.

The installed shadcn configuration uses the Radix-based `new-york` component structure. Components live in `src/components/ui`, class merging lives in `src/lib/utils.js`, and semantic colors are defined in the existing global stylesheet and Tailwind configuration. Registry components require Tailwind 3 adaptation during this phase. Do not apply a current Tailwind 4 preset over this library.

## Replacement map

The starting inventory contained 31 imported symbols in 45 files, with approximately 317 JSX uses. The generated inventory is available under the ignored `artifacts/phase3/` directory when regenerated locally.

| Tremor family | Owned replacement | Migration considerations |
| --- | --- | --- |
| Card | shadcn Card composition | Preserve padding, ring, shadow, refs and caller overrides |
| Badge | shadcn Badge with semantic variants and `tone` | Preserve protocol/status colors, compact sizes and label structure |
| Title, Text, Metric | Inspectr typography primitives | Preserve metrics; domain components select semantic heading levels |
| List, ListItem | Native list composition | Preserve settings row layout and separators |
| Divider | Radix Separator | Decorative by default, preserve section spacing |
| Table, TableHead, TableHeaderCell, TableBody, TableRow, TableCell | shadcn Table, TableHeader, TableHead, TableBody, TableRow, TableCell | Explicitly map the differently named header primitives |
| Grid, Flex | Native layout utilities | No dependency wrapper for ordinary flex/grid layout |
| Button | shadcn Button using Slot and CVA | Preserve disabled, focus and form semantics |
| TextInput | shadcn Input | Translate value callbacks to native change events at the caller |
| Select, SelectItem | Radix shadcn Select composition | Trigger, value, content, group and items; controlled value and keyboard behavior |
| TabGroup, TabList, Tab, TabPanels, TabPanel | Radix shadcn Tabs composition | Move index state to explicit values at each caller; preserve inactive content lifecycle |
| ProgressBar | Owned Progress composition | Preserve values, accessible name and existing usage thresholds |
| AreaChart, BarChart, LineChart, DonutChart | Owned Recharts chart compositions | Direct compatible Recharts dependency; formatter, legend, tooltip and selection contracts |
| BarList | Inspectr ranked-bar composition | Preserve proportions, labels, link behavior and empty states |

There is no all-purpose Tremor compatibility barrel. Accessible interaction belongs to primitives, ordinary layout belongs to native elements, and protocol-specific content stays in the existing domain components.

## Verification and rollout

1. Foundation and passive components: run component/domain tests, package and Storybook builds, then compare the existing screenshots.
2. Interactive controls: add focused contracts for controlled state, keyboard operation and callbacks; run existing production workflows.
3. Charts: preserve geometry and interaction contracts; compare populated and empty states at desktop and narrow widths.
4. Remove the dependency, module scanning and obsolete theme names only after the last consumer migrates. Retain equivalent token values.
5. Run `npm run regression` against the frozen original source and inspect actual differences. Report any unresolved deviation rather than updating the baseline.

Phase 4 changes the CSS engine. Phase 5 changes token values and component presentation. Phase 6 adopts the official shadcn Chart foundation and upgrades Recharts. Phase 7 changes screen composition. These remain separate review stages.

## Implementation notes

- Radix primitives support the existing React 18 peer range. `components.json` is recognized by the shadcn CLI as `new-york`, Radix, JavaScript and Tailwind 3, with the existing Vite project and `@/` alias. Vite, Vitest and TypeScript resolve that alias to `src`; a focused test import exercises the same path future CLI-added components will use.
- The direct Recharts dependency is pinned to 2.15.4, the version already rendered by the frozen original. Moving to Recharts 3 is a separate dependency upgrade, so chart-engine changes are not mixed into this extraction.
- Inactive tabs remain mounted, matching the original panel lifecycle. Dynamic MCP representation tabs use stable values. Native Input events replace value-only input callbacks at the caller.
- Semantic foundation variables retain the original values and media-driven dark mode. Remaining screen utility names use the owned `inspectr` scale. The approved prototype palette, density and typography are still phase 5/6 work.
- A trace group previously relied on Tailwind's alphabetical rule order to override a transparent border. The migrated group uses class merging so the selected border and shadow remain explicit.
- Foundation stories include controls, surfaces, tones, progress, Cartesian charts, donut/ranked bars and empty charts. The new browser contracts exercise tab state retention, keyboard selection, focus return, chart formatting, bar range selection, legend selection/reset and empty states.

- Ranked bars retain the original dark yellow opacity as a scoped tone rule. The frozen stylesheet made yellow opaque while cyan stayed translucent. This exception preserves the migration baseline; the later design-system phase can normalize the palette deliberately.

## Final verification

`npm run regression` exited 0 against the final source. All 13 checks passed: 44 Node tests, 38 component tests, package build, candidate and freshly built frozen-reference Storybook, 114 captures per build, all 114 image comparisons and the existing, migration and owned-component browser workflows. Both capture manifests have zero errors. The frozen source commit remains `98e1a420f7f189008b7fa898ada0f406bf810e8f`; no threshold or baseline approval was changed.

Evidence is in the ignored `artifacts/regression/` directory, including `results.json` and baseline/candidate manifests. The final run log is `/private/tmp/inspectr-phase3-final-regression.log`. The parent independently checked these results, dependency boundaries and whitespace after reviewing the Luna patches. CI is configured; a hosted run awaits a user push.

Three Luna agents provided a controls review, migration/chart review and regression execution. The parent identified a Vitest alias gap, reviewed its failing/passing test evidence, reviewed the scoped dark yellow parity correction and accepted the final gate. Existing Vite native-loader, MDX-pattern, old CSS `@theme` and chunk-size warnings remain outside this dependency-extraction phase.

Review checkpoint: `refactor(ui): replace Tremor with owned shadcn components`. No files were staged and no commits were created. Phase 4 is the Tailwind 4 upgrade; the approved visual-system changes remain phases 5/6.
