# Product screenshots from Storybook

Use deterministic Storybook stories as the source for screenshots on the website and in documentation. The export command builds Storybook, starts a temporary local server, and reuses the existing Playwright capture flow. It captures the app canvas without Storybook's manager interface. Compare multiple full-screen sizes in one run with a comma-separated viewport list.

Google Chrome must be installed. Screenshots are generated only when requested and are not committed automatically.

## Quick start

```sh
npm run screenshots:product -- --set product --theme light --viewport desktop --out docs/assets/product-screenshots
```

The command builds Storybook and saves PNGs plus an `errors-light.json` report under the output directory. Each filename includes its story ID, viewport dimensions, and theme. Re-run with a different output folder when you need another size or color scheme.

## Reusable sets

| Set                | Stories                                                                                                                           |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `product`          | Workspace request history and MCP examples, Rules workspace, rich MCP trace, and fully themed embedded app                        |
| `workspace`        | Screenshot-style request history, all HTTP methods and response status classes, and MCP examples                                  |
| `http`             | Request history, method and status examples, and request details                                                                  |
| `mcp`              | Workspace MCP history, MCP request details, imported MCP tool call, and rich MCP trace                                            |
| `fastmcp-details`  | Focused FastMCP weather request details with the MCP tab selected                                                                  |
| `dotnet-details`  | Focused .NET WeatherForecast request details with the Response tab selected                                                       |
| `exposing-publicly` | Full Workspace request history and response for a request received through public Inspectr ingress                     |
| `tracing`          | Rich MCP workflow, high-volume trace, and Workspace operation linked to a trace                                                   |
| `guide-examples`   | API, webhook, Ollama, on-prem, public API, and FastMCP guide screens                                                              |
| `website-examples` | One focused Inspectr request, webhook, or MCP state for each of the 19 website example pages                                      |
| `website-guides`   | Six focused request states for webhook debugging, CORS, frontend inspection, public API proxying, ingress, and API traffic guides |
| `website-ui`       | Current UI states used by product and feature pages, including request history, charts, rules, settings, MCP, tracing, and dialogs |

The story set definitions live in `tests/visual/product-screenshot-sets.json`. They reference Storybook IDs, so screenshots always use the same source fixtures and component implementation as Storybook.

## Options

```sh
npm run screenshots:product -- --set mcp --theme dark --viewport mobile --out website/public/images/inspectr
npm run screenshots:product -- --set fastmcp-details --theme light --viewport 1600x740,1280x720 --out docs/review/website-ui-captures
npm run screenshots:product -- --set dotnet-details --theme light --viewport 1280x720 --out docs/review/website-ui-captures
npm run screenshots:product -- --set exposing-publicly --theme light --viewport 1280x720 --out docs/review/website-ui-captures
npm run screenshots:product -- --set tracing --theme both --viewport both --out docs/assets/tracing
npm run screenshots:product -- --set http --theme light --viewport 1600x1000 --out website/public/images/inspectr-wide
npm run screenshots:product -- --set guide-examples --theme light --viewport 1600x900,1280x720 --out docs/review/guide-example-captures/dimension-variants
npm run screenshots:product -- --set website-examples --theme light --viewport 1600x900,1280x720 --out docs/review/website-example-captures
npm run screenshots:product -- --set website-guides --theme light --viewport 1600x900,1280x720 --out docs/review/website-guide-captures
npm run screenshots:product -- --set website-ui --theme both --viewport 1280x720 --out docs/review/website-ui-captures
```

- `--set`: `product`, `workspace`, `http`, `mcp`, `fastmcp-details`, `dotnet-details`, `exposing-publicly`, `tracing`, `guide-examples`, `website-examples`, `website-guides`, or `website-ui`.
- `--out`: required destination directory. Existing files with matching names are replaced.
- `--theme`: `light`, `dark`, or `both`. Defaults to `light`.
- `--viewport`: `desktop` (1440 by 900), `mobile` (390 by 844), `both`, a custom `WIDTHxHEIGHT`, or a comma-separated list such as `1600x900,1280x720`. Defaults to `desktop`. Use 1280 by 720 as the standard guide image size, and 1600 by 900 when a larger full-screen review image is useful.
- `--help`: list command options.

The generated PNGs are full-page captures of each selected story. The browser clock is fixed and animations are disabled to keep repeated exports stable.

## Add a story to a set

1. Build or choose a deterministic Storybook story with the fixture and state you want to show.
2. Add its Storybook ID to the appropriate array in `tests/visual/product-screenshot-sets.json`.
3. Run `npm run build-storybook` or the screenshot command. The command checks set IDs against the Storybook index before capture.

This is an on-demand asset workflow. It does not run visual comparisons or a continuous screenshot job.

## Capture from the Storybook toolbar

In the local development Storybook, select a story and open the camera button in the preview toolbar. Choose Full story or Story viewport, then select Light, Dark or Light and dark. Capture PNG produces a download link for each image.

The capture uses the preview dimensions and story arguments. It opens a fresh render, so transient interactions and browser-local state may differ from the visible preview. Full story expands the workspace and settings panes where possible. Editors and other scrollable widgets retain their own viewport.

The local server requires Playwright Chromium. Install it with `npx playwright install chromium` if needed. The toolbar is available in development Storybook only. Use the existing screenshot command for batch exports and static Storybook builds.
