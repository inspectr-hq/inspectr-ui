# Phase 4: Tailwind v4 migration

Status: complete locally on 2026-11-27. This phase upgrades the styling engine while retaining the production appearance verified at the end of phase 3. The approved Signal Workbench visual system remains phase 5/7 work; the official shadcn Chart migration is phase 6.

## Preserved checkpoint

The uncommitted phase 3 source, built package, palette and validation metadata are saved at `/private/tmp/inspectr-phase4-before`. This is a local recovery and review checkpoint, not a commit. The official screenshot reference remains commit `98e1a420f7f189008b7fa898ada0f406bf810e8f`, which phase 3 matched across all 114 comparisons.

Pre-upgrade verification: 44 Node tests and 38 component tests pass. No Git worktrees, staging or commits are part of this phase. Prototype files and prior mock screenshots are retained.

## Migration boundaries

- Keep React/ReactDOM peers at 18.3.1, direct Recharts at 2.15.4 and the owned shadcn/Radix component architecture.
- Use a supported Tailwind 4 compiler integration and compatible class merging.
- Preserve the existing hexadecimal palette and font metrics explicitly. Do not activate previously ignored theme declarations as an incidental visual redesign.
- Configure source detection for production files and dynamic classes deliberately, excluding design prototypes from production class generation.
- Replace removed/renamed utilities while preserving their previous rendering, including shadows, radii, forced-color outlines, flex sizing, rings and arbitrary grid syntax.
- Check Preflight, forms, space/divide selectors, media-driven dark mode, portal content and the existing embedded theme contract against rendered evidence.
- Keep package ESM, UMD and `@inspectr/ui/style.css` exports functional in a consumer that does not compile Inspectr source or run Tailwind itself.

## Browser contract

The UI adopts Tailwind 4's documented minimums: Chrome 111+, Safari 16.4+ and Firefox 128+. See the official [compatibility requirements](https://tailwindcss.com/docs/compatibility) and [upgrade guide](https://tailwindcss.com/docs/upgrade-guide).

The sibling `@inspectr/sdk` documents older Chrome/Firefox support, but its README explicitly excludes React components. That SDK support statement does not establish an older-browser promise for `@inspectr/ui`. No UI-specific minimum was found in the UI or consuming app documentation during this audit. This phase does not change the SDK or its documented support. Hosts consuming the new UI must meet the UI requirements; automated Chromium checks do not prove compatibility in every supported browser engine.

## Work ownership

The compiler and mechanical utility migration had been delegated earlier in the phase. After the user asked to stop using subagents, the remaining debugging, integration, and final verification were completed directly in the shared checkout. Broad layout or design changes were limited to migration fixes supported by focused screenshot evidence.

## Validation gate

The final gate passed all 14 checks: 44 Node contracts, 38 component tests, package and Storybook builds, packed ESM/UMD/CSS consumer checks, 114 same-environment screenshot comparisons, and the existing, migration and owned-component browser workflows. The packed consumer check verified public component behavior, embedded theme isolation, host styling, and the absence of unexpected network or runtime errors. The baseline revision and threshold were not advanced.

## Implementation review notes

- Installed Tailwind and its Vite plugin at 4.3.5, with tailwind-merge 3.4.0. The Vite integration replaces the old PostCSS/autoprefixer setup; the JavaScript Tailwind configuration is replaced by explicit CSS theme/source declarations.
- Shadcn metadata recognizes Tailwind 4 and retains the Radix base, New York style, JavaScript components and existing aliases.
- Palette and metric declarations remain static values. Semantic aliases that reference per-element runtime variables use `@theme inline`, so badge tone variables resolve on the badge rather than at the document root.
- The first focused comparison exposed changed space-between selector behavior. Correct only demonstrated margin overlaps in their owning compositions; preserve the rest of the layouts.
- Pin the Tailwind 3 fixed text leading values in the CSS theme. Tailwind 4's unitless text-scale leading changed nested, arbitrary-size labels in MCP schemas, metadata tables and rule tag chips; the compatibility tokens restore the captured metrics.
- Express wrapped request-list toolbar sibling spacing explicitly and use flex gaps for compact action buttons. This preserves the original narrow layout under Tailwind 4's changed `space-x` selector behavior.
- The clean package test found that both phase 3 and the first phase 4 artifacts retained `process.env.NODE_ENV` references. Their raw browser initialization failed without a Node global. The build now defines that environment value explicitly, with development reserved for the explicit development mode, while retaining external React/ReactDOM. See Vite's [library environment guidance](https://vite.dev/guide/build#library-mode). This correction must pass through the actual packed-artifact check rather than a consumer-side process shim.

Final report: `artifacts/regression/results.json`, `passed: true`, source screenshot reference remains `98e1a420f7f189008b7fa898ada0f406bf810e8f`. The report was generated by `npm run regression` on 2026-11-27. Local hosted CI remains pending a push.
