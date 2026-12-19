## Inspectr UI screenshots

The documentation screenshots:
- [Website UI captures](./website-ui-captures) — light and dark screenshots
- [Product captures](./website-product-captures) — product screenshots at multiple resolutions
- [Website examples](./website-example-captures)
- [Website guides](./website-guide-captures)

Populated Apps stories are captured in [Website UI captures](./website-ui-captures).
Regenerate this subset with `npm run screenshots:product -- --set website-apps --out <directory> --theme both --viewport 1280x720`.

Framed app captures use the workspace primary navigation and are stored in [Framed app captures](./website-framed-app-captures).
Regenerate them with `npm run screenshots:product -- --set website-framed-apps --out <directory> --theme both --viewport 1440x900`.

Dashboard and analytics views are also available as the `website-framed-analytics` capture set. Review the stories under **Apps → Framed → Analytics** and **Apps → Framed → Dashboard List / Dashboard Detail / Dashboard Editor**.
