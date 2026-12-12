# Three visual directions for the confirmed request workspace

Status: Signal Workbench's structure and cobalt dark/light pair are preferred. Keep operations on the left and request details on the right, with direct top-level navigation links. The module dropdown is rejected. See [palette refinement](palette-refinement.md) and the [functional parity corrections](functional-parity.md). Earlier structural alternatives remain [preserved for inspiration](concepts/exploration-archive/README.md).

## Final selection set

The three final images appeared in this order after the layout clarifications. Use this mapping for selection; earlier sketches are excluded.

| Selection | Direction | Visual target |
| --- | --- | --- |
| 1 | Signal Workbench | [Open image](concepts/signal-workbench.png) |
| 2 | Protocol Ledger | [Open image](concepts/protocol-ledger.png) |
| 3 | Relay Focus | [Open image](concepts/relay-focus.png) |

Images were requested as 1440 x 1024 compositions; the returned raster files are 1487 x 1058, preserving approximately the same aspect ratio. Use the actual source dimensions deliberately for the later prototype comparison.

## Shared product grounding

Human: a developer debugging an HTTP integration, a webhook delivery or an MCP call. They move between operations repeatedly, inspect headers and payloads, then copy or replay an exchange. Their attention should stay on request evidence rather than navigation or containers.

Domain: wire traffic, HTTP exchanges, webhook delivery, capture buffers, replay targets, correlation identifiers, headers, payloads, status codes and latency. The natural color world includes charcoal editor surfaces, white inspection sheets, cyan network indicators, green successful responses, red transport failures and amber activity signals. Those associations inform semantic roles; they do not justify making every control a different color.

Signature: the same compact operation identity strip follows an exchange from the list into request details, replay context and trace inspection. Method, path, status, timing and source remain visually stable. The selected row remains recognizable while the developer reads the payload.

Defaults deliberately replaced:

- Permanent module sidebar becomes direct top-level links, preserving request width without a desktop module dropdown.
- A dashboard of bordered cards becomes a continuous request workspace with quiet dividers.
- Bright color on every badge/control becomes one action accent plus purposeful semantic status colors.

## What stays fixed

- Request History is home. Optional modules do not occupy a permanent column.
- Approximately a quarter of desktop width is the adjustable operations list; details use the rest.
- Selecting the next operation retains list context and loads its correct details without jumping focus.
- The selected operation is POST /v1/checkouts, 201 Created, 184 ms, with staging/checkout tags and a readable payload.
- The same four operations are used in each image so palette and density can be compared fairly.
- Copy cURL and replay remain adjacent to the selected operation; the replay target is explicit.
- Existing filtering, query parameters, headers, response, MCP, SSE, trace links and capability states remain part of the implementation contract even when not all are visible in one mock.
- No new backend capabilities, AI features or collaboration features are implied.

## Signal Workbench

Intent: calm, familiar and highly legible during long debugging sessions. Recommended starting point, subject to visual selection.

Graphite surfaces and a refined cyan accent retain a connection to Inspectr's existing brand without copying the current collection of unrelated colors. IBM Plex Sans gives UI labels a technical but readable character; IBM Plex Mono handles identifiers and code. A compact identity strip and quiet disclosures place the payload higher in the inspector. The feed uses a fine selected keyline and a second line for timestamps/duration.

| Role | Dark concept | Corresponding light-theme intention |
| --- | --- | --- |
| Canvas | #111416 | Cool near-white |
| Supporting surface | #191D21 | Pale neutral gray |
| Text | #E9EDF0 | Charcoal |
| Supporting text | #A9B3BE | Contrast-tested slate |
| Action | #73DDE8 with dark label | Deep teal/cyan with light label |
| Divider | #2A3036 | Fine cool-gray rule |

Tradeoff: safest workflow evolution, but its quiet dark treatment needs careful differentiation between code, panels and popovers. Cyan should not become a color applied to every icon.

Application to other screens: rules use the same flat rows and compact identity hierarchy; traces reuse the inspector and code surface; mock settings use labeled field groups; analytics adopt the same type and surface roles with separate chart semantics.

## Protocol Ledger

Intent: bright, precise and easy to scan during daytime integration work.

Warm near-white surfaces, deep teal actions and restrained status dots create a clear inspection sheet. Manrope UI with JetBrains Mono gives a less terminal-like visual rhythm while preserving technical clarity. Status, method and time align consistently in the same left operations feed. The right details pane uses fine typography and almost no elevation.

| Role | Light concept | Corresponding dark-theme intention |
| --- | --- | --- |
| Canvas | #F7F6F2 | Warm graphite |
| Content | #FFFEFB | Slightly elevated warm charcoal |
| Text | #202824 | Warm near-white |
| Supporting text | #59645D | Desaturated pale green-gray |
| Action | #0F6B5A with white label | Pale mint/teal with dark label |
| Selection | #E6F2EB | Low-chroma teal tint |

Tradeoff: strong readability and a distinctive light theme, but it needs enough contrast and structure to remain an effective dense developer tool. Avoid excessive empty space or a document-like appearance that weakens the operation hierarchy.

Application to other screens: rules become compact readable conditions with fine rules; settings use simple labeled rows; traces use a warm-neutral timeline; charts use quiet axes and explicit labels instead of decorative fills.

## Relay Focus

Intent: a compact, precise inspection instrument with a stronger action hierarchy.

Deep midnight surfaces and copper action accents give the product a distinctive alternative to conventional blue developer dashboards. Geist Sans and Geist Mono create a tighter technical rhythm. The same left feed remains persistent. Inside the right inspector, compact Body/Headers/Parameters tabs reduce stacked disclosure chrome and keep the payload near the top. The replay target receives an explicit adjacent control.

| Role | Dark concept | Corresponding light-theme intention |
| --- | --- | --- |
| Canvas | #111A25 | Cool pale gray |
| Content | #172330 | White with a blue-neutral inset |
| Text | #E9EDF2 | Deep navy |
| Supporting text | #A8B8CA | Contrast-tested blue-gray |
| Action | #E7AA7A with dark label | Deep copper with light label |
| Divider | #304052 | Fine blue-gray rule |

Tradeoff: more individual and compact, but copper must remain distinct from warning semantics. Dense secondary controls need explicit labels and complete keyboard behavior. The detail tab change requires careful mapping of existing controls and persistence.

Application to other screens: rule editors use compact structured rows; traces inherit the same technical metadata; mock settings expose clear target/configuration states; analytics keep copper for actions rather than reusing it indiscriminately in error charts.

## Decision and comparison

Compare the final images for readable operation paths, width available to the payload, clarity of the selected request, action hierarchy, font character and long-session comfort. Do not choose solely on light versus dark: the selected visual system will receive both themes.

The shared left/right structure is already confirmed. Visual direction and details of the token system remain open. After selection, an isolated interactive prototype will be built and compared side by side with the chosen visual at the same viewport and selected operation state.

The current images show ordinary HTTP only. Selection does not approve unshown protocol states. The selected direction must also demonstrate MCP-specific details, SSE event inspection and the dedicated trace timeline with selected-step details before production implementation. HTTP, MCP, SSE and trace membership can overlap; a consistent shell must preserve their different content and workflows. See the required coverage matrix in [migration.md](migration.md).

Generated mocks are art direction rather than production screenshots. Correct incidental generated labels, counts, typography availability and state inconsistencies during prototype implementation; document those corrections instead of treating mistakes as approved behavior.

Full generation prompts are retained in [prompts.md](prompts.md). All images use the built-in ImageGen tool and the inspected current desktop request screenshot as an actual attached reference.

## Corrections to carry into the selected prototype

The confirmed structure is represented in all three images. Generated artwork still contains incidental deviations from the brief: the top bar exposes more module links than the proposed compact switcher; the request feed is wider than the 320-360px target in some images; stacked disclosures still push code lower than the desired compact header in the first two images. These are known refinement items, not approved dimensions.

Recording states also differ: the first image says Start recording, the second Stop recording, and the third Stop capture. Normalize this to the existing product's recording semantics and the same state when comparing the interactive prototype. Do not infer a changed network capture model from generated button copy. Preserve the current replay target capability model rather than implementing an arbitrary-host selector solely because the third image resembles one.

After visual selection, resolve these details in a refined mock if needed before coding. Do not silently call an inaccurate implementation faithful to the image or an untested mock accessible.
