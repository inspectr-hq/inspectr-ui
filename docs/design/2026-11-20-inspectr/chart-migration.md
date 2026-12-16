# Phase 6: official shadcn Chart and Recharts 3

Status: implementation verified locally on 27 November 2026; final screenshot and packaged artifact review recorded below. Screen composition remains phase 7. Monaco and the phase 8 viewer experiment are unchanged.

## Source and dependency decision

The official Chart registry item was read with `npx shadcn@latest view @shadcn/chart` using CLI 4.23.1. The upstream item declares Recharts 3.8.0. Inspectr pins the current stable compatible Recharts **3.11.2**, with **react-is 18.3.1** matching the retained React/ReactDOM 18.3.1 peers. npm's installed tree confirms one deduplicated react-is version for Recharts. The existing Radix base, Tailwind 4 and public package exports remain.

Sources: [official shadcn Chart documentation](https://ui.shadcn.com/docs/components/radix/chart), [Recharts 3 migration guide](https://github.com/recharts/recharts/wiki/3.0-migration-guide), and package-registry peer metadata read at implementation time. Upstream MIT attribution is retained in `THIRD_PARTY_NOTICES.md`, included in the published package.

Registry source SHA-256 (before removing TypeScript): `35e2fa755465ef8eb8ff8b483d493204d452152e7a8863474b1a69f5d44484db`.

The source checkpoint before this stage is `/private/tmp/inspectr-phase6-before/source.tgz`; its production source revision is `4799f2a`. This is separate from the older frozen original production visual reference `98e1a420f7f189008b7fa898ada0f406bf810e8f`.

## Architecture

`src/components/ui/chart.jsx` now derives from the official registry source: ChartContainer, configuration/context, per-chart ChartStyle, ChartTooltip/ChartTooltipContent, ChartLegend/ChartLegendContent and payload-to-config lookup. It is no longer the local pre-migration imitation. TypeScript annotations are removed for this JavaScript library.

Inspectr adaptations are explicit:

- ChartContainer forwards refs for React 18, keeps an explicit measurable height, and retains the upstream initial-dimension fallback. Its optional overlay slot supports a keyboard tooltip inside the same configuration/theme context.
- ChartStyle retains per-chart CSS variables and unique identifiers, escapes punctuation/spaces in metric keys, and resolves the owning InspectrTheme's light/dark/system mode. It does not depend on a document-wide `.dark` class, so neighboring instances remain independent. Color declarations use React style-tag children rather than raw HTML insertion.
- Tooltip typography, borders and elevation use Inspectr's compact tokens. The existing `valueFormatter` prop is supported in addition to the official formatter/config API.
- LegendContent supports an item-render slot. Inspectr's separate interactive legend adapter composes the official legend content with keyboard-operable selection buttons and height measurement.
- Default chart series derive from five `--ui-chart-*` roles, independently of HTTP status and badge colors. Explicit named color arrays remain compatible.

`chart-adapters.jsx` owns empty states, color/number helpers, configuration creation, active data access and interactive legend behavior. `cartesian-chart.jsx` and `donut-chart.jsx` retain domain-facing props, data mapping and callbacks. Existing analytics screens continue using those adapters; their page composition is not rebuilt here.

## Recharts 3 behavior changes handled

- Preserve explicit legend ordering with `itemSorter={null}` rather than accepting the new default order.
- Retain original bar payload fields, including time-range boundaries, in selection callbacks.
- Keep persistent donut selection in Inspectr state and paint selected/unselected sectors directly. The removed `activeIndex` prop is not used.
- Use the public active-data hook for Cartesian keyboard selection. Arrow keys inspect; Enter selects; Escape clears. Capture handlers handle Enter before Recharts consumes that key's default behavior.
- Donut keyboard inspection uses explicit slice-index state with a shared shadcn tooltip, a live label and retained selection. It supports arrows, Home/End, Enter/Space and Escape; pointer input returns to normal hover behavior. Keyboard focus remains visible on the SVG surface.
- Keep animations disabled for deterministic inspection charts and reduced-motion behavior.
- Preserve isolated single observations and observations separated by null buckets as visible dots. Missing data does not become a connecting line or an invented zero.
- Preserve responsive layouts. Packed-consumer resizing waits for ResizeObserver to update the SVG before checking the final 375px layout; captured diagnostics distinguish transient old dimensions from persistent overflow.

## Review specimens

- [Charts / Light](http://localhost:6106/?path=/story/foundation-charts--light): stacked request counts, response duration with punctuation in its key, request trends and interactive status distribution.
- [Dark compatibility](http://localhost:6106/?path=/story/foundation-charts--dark-compatibility).
- [Empty and sparse](http://localhost:6106/?path=/story/foundation-charts--empty-and-sparse): empty, single observation, null gaps and zero totals.
- [Embedded themes](http://localhost:6106/?path=/story/foundation-charts--embedded-themes): the same configured series in independent light/dark instances.

The existing Owned UI and production Dashboard stories remain available. In review stories, selection outputs expose exact callback data for development; they are not added to product flows.

## Verification and visual review

Run `npm run test:all`, `npm run build` and `npm run build-storybook`. Against served Storybook, run `STORYBOOK_URL=http://127.0.0.1:6106 npm run test:charts`, the three existing browser workflow scripts, and the phase 5 design-system script. Run `REGRESSION_OUTPUT=artifacts/phase6 node tests/packaged-consumer.mjs` after building.

The focused chart report and screenshots are in `artifacts/phase6/`. The original and upgraded Owned UI/Dashboard views are captured at matching 1440px/390px viewports, fixed clock and light/dark modes under `before/` and `after/`. The frozen global screenshot baseline and threshold are unchanged. Engine geometry, compact official tooltips/legends and explicit series roles are intentional review differences; this phase does not claim the old global pixel gate or hosted CI passed.

Local verification: 44 Node tests and 41 Vitest component tests pass, along with the library and Storybook builds. All eight grouped chart browser checks and five axe scan states pass with no runtime errors. Existing owned UI, production and nine migration browser workflows pass; the seven phase 5 design-system groups also pass. Packed ESM and UMD consumers render the real public donut and Cartesian charts on React 18, retain host styles and settle without overflow at 375px.

Matching before/after light captures retain the fixture values, status-series identities and panel composition; legend markers become compact squares and grid/plot spacing changes with the official composition and new engine. The dark chart and independent embedded-theme captures were checked for readable labels and separate series colors. Production Statistics retains its existing narrow composition, which belongs to the screen redesign in phase 7. The new long-unit review specimen explicitly reserves 100px for its y-axis to avoid wrapping labels. These observations establish an implementation review checkpoint; user acceptance of the visual direction remains open.

Suggested checkpoint: `refactor(ui): adopt shadcn Chart and upgrade Recharts`.
