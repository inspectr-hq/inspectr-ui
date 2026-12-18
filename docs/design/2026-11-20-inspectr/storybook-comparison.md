# Compare the original and redesigned Storybooks

Run from the Inspectr UI repository:

```sh
npm run storybook:compare
```

This builds and starts three local pages:

| Page                    | URL                   |
| ----------------------- | --------------------- |
| Side-by-side comparison | http://127.0.0.1:6208 |
| New Storybook           | http://127.0.0.1:6206 |
| Old Storybook           | http://127.0.0.1:6207 |

The existing Storybook on port 6106 is unaffected. Stop the comparison with Ctrl+C in its terminal. The old build is cached; the current build is refreshed each run. These are static builds, so restart the command after changing components or stories.

## What is compared

The old production code and styling come from the local `main` Git revision. The tool uses a temporary Git archive, not a checkout or worktree. It resolves and displays the exact commit before comparison. It does not fetch or advance `main`.

By default, the tool shares compatible current story harnesses and their data dependencies with that archive. Every production import must resolve in the old source. No current `src` component, stylesheet or dependency version is copied into the old build. Stories depending on new production modules retain the original old story where one exists. Original old stories that have no current equivalent remain available in the old Storybook and manual pairing selector.

Initial coverage, 5 December 2026: **251 of 332 current stories have an exact matching ID**, including **238 using shared story fixtures**. The other **81 are new-only**. The page computes these counts from each build's actual story index, so they will evolve with the catalog.

- **Shared fixtures:** the same story harness and data render through original and redesigned components. Older components may ignore later props or expose different states; a matching ID is not a guarantee of identical rendered behavior.
- **Native old fixture:** the story ID matches, but the original fixture is used because the current harness depends on newer components. Data and initial state can differ.
- **New-only:** no exact old story exists. The old pane explains this instead of showing an unrelated screenshot. Choose an old example manually for a structural comparison; the page identifies that pairing as different examples.

The comparison adds no production feature and does not change the frozen automated regression source commit or approved screenshot references.

## Manual review

1. Start with Matching stories. Search by screen/component, then select an example.
2. Both previews use the same selected desktop viewport, initially 1440 × 900. Fit previews scales the frames without changing their internal viewport. Turn it off for actual-size content with scrolling, or use Stacked on a smaller display.
3. Use Old Storybook and New Storybook in separate windows for full-size review. Open story links retain the selected example in each manager, including controls and navigation.
4. Interact with each side independently. Clicks, filters, selected tabs and scrolling are not synchronized. Separate origins keep old and new storage isolated.
5. Use All current stories or New-only stories to find the newer component catalog. The Old example selector supports explicit manual pairing.

Useful starting points include Workspace, RequestDetailsPanel, McpContent, SseFramesViewer, TracingApp, RulesApp, SettingsApp, StatisticsApp and UsageApp. The fixture provenance notice explains whether a comparison uses shared or native data.

## Options

An untouched old story catalog:

```sh
npm run storybook:compare -- --native
```

A specific old commit or local Git ref:

```sh
npm run storybook:compare -- --ref d21f9e3
```

Different ports:

```sh
npm run storybook:compare -- --new-port 6306 --old-port 6307 --port 6308
```

Build without starting servers:

```sh
npm run storybook:compare -- --prepare-only
```

Add `--offline` when the old revision's locked dependencies are already in the npm cache. An uncached dependency requires an ordinary run with registry access. Current and old dependencies stay separate, including Tremor, Recharts and Tailwind versions.

Generated builds, the exact old/current commits, pairing coverage and skipped story reasons are under `artifacts/storybook-comparison/`. `compare/catalog.json` records the catalog and whether the current tree had uncommitted changes. The temporary source archive is removed after preparation; cached old static builds remain for reuse. After stopping the servers, this generated directory can be removed to discard the comparison cache.

## Verification, 5 December 2026

Both Storybooks built successfully against `main` commit `d21f9e336bc5` and current working-tree commit `4b4135f4`. Four focused contracts verify exact ID matching, fixture provenance and rejection of newer production/style dependencies. The embedded browser verified paired Workspace, MCP output, Rules and SSE screens; shared/native fixture notices; search and new-only filtering; an explicit manual old-example override; equal 1440px and 1280px iframe viewports; stacked layout; actual-size mode; and both full Storybook managers. No console errors were reported in the reviewed comparison tab. This samples representative workflows rather than certifying every indexed story.

Sending SIGINT to the runner closed all three comparison ports. The final instance was restarted for review. Formatting and `git diff --check` passed. A comparison screenshot is saved in `artifacts/storybook-comparison/evidence/side-by-side.jpg`.
