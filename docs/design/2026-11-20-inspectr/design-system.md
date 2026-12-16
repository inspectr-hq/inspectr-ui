# Inspectr design system, Phase 5

Status: implemented for local review on 27 November 2026. Light mode is the visual acceptance target. Dark mode has compatibility and accessibility checks; its final visual alignment is deferred. Screen composition remains phase 7; the official Chart migration is phase 6 and the alternative Code Block experiment is phase 8.

## Design source

The accepted light-mode prototype and [refinement decisions](light-mode-refinement.md) are the source, including the user's later approval of recognizable method/path colors and connected list borders. IBM Plex Sans is the interface family; JetBrains Mono is for payloads, paths and precise values. The original concepts, prototype and frozen production baseline remain preserved.

Applied UI UX Pro Max to type hierarchy, font pairing and focus visibility, and unslop to restraint, spacing and content hierarchy. Existing product decisions take precedence over generic large-control or mobile typography defaults. This is a compact desktop developer workbench.

## Foundation contract

| Role | Value / treatment |
| --- | --- |
| Interface | IBM Plex Sans, 13px / 20px, regular 400, labels 500, headings 600 |
| Metadata and labels | 12px / 16px |
| Section / operation heading | 16px / 24px, semibold |
| Payloads | JetBrains Mono, 13px, existing Monaco folding/find behavior retained |
| Standard controls | 32px high, 6px radius, 16px icons |
| Compact footer controls | 28px high; coarse-pointer controls expand to at least 36px |
| Rows / heading bands | 36px rows, 32px section and table bands |
| Canvas / text | `#ffffff` / `#171b22` |
| Secondary text | `#586170` |
| Heading / section surfaces | `#edf0f4` / `#f1f3f6` |
| Divider / field border | `#d8dde5` / `#8793a3`; field border darkened to identify controls clearly |
| Primary / hover | `#2563eb` / `#1d4ed8` |
| Selected row | `#f5f8ff` with a blue edge; distinct from semantic badge fills |
| Methods | GET blue, POST/PUT teal, PATCH orange, DELETE red; retain text labels |
| MCP categories | Tool blue, resource green, prompt violet, each with its original small icon |
| Protocol identity | MCP SVG, regular API braces, webhook icon; sky protocol, teal SSE, blue authentication |
| Motion | 120ms control feedback, 160ms standard duration; reduced motion removes transition/spinner animation |

The CSS entry `src/styles/global.css` owns the values. Semantic Tailwind aliases resolve `--ui-*` variables at each element, so values follow the owning theme boundary. Legacy `inspectr` utility tokens remain for screen adoption; raw screen utility colors are not rewritten in this phase.

Five local WOFF2 files cover IBM Plex Sans weights 400/500/600/700 and the JetBrains Mono variable font. They are bundled into library CSS rather than fetched from a remote font host. The Latin subset falls back to system fonts for other scripts. SIL Open Font License notices are included in the published package under `src/assets/fonts/`.

## Components and patterns

- `Button`: primary, outline, secondary, ghost and destructive variants; default/small/large/icon/icon-small sizes. Existing native form behavior and the `asChild` contract are preserved. Icon-only buttons require accessible names.
- `Input` and Radix `Select`: compact dimensions, visible focus, invalid and disabled states, neutral text and strong field borders. Select menus use an opaque themed surface and retain keyboard/Escape behavior.
- Radix `Tabs`: compact underline navigation, horizontal scrolling for long labels and retained inactive panel state.
- `Badge`, `StatusBadge`, `MethodLabel`, `ProtocolBadge`: semantic identity/status variants. Labels and icons carry meaning alongside color; ordinary tags remain neutral. Legacy tone props remain supported and their text is darkened/lightened for contrast.
- `Card`, typography and table primitives: smaller content insets, restrained borders, clear heading bands, consistent semibold titles. No added decorative card effects.
- `InspectionGroup` and `InspectionSection`: a single bounded group with neutral header strips. Sections expand independently, retain mounted content state when closed, and place copy/actions beside the disclosure button so they do not toggle it. Controlled and uncontrolled expansion are supported.
- Monaco: approved code font/size and readable light/dark token colors. The component is retained; no alternative viewer engine is introduced.

## Scoped themes and embedding

`InspectrTheme` is exported from the package. It accepts `theme="system"`, `"light"` or `"dark"`, `themeConfig`, `style` and layout props. Workspace and InspectrEmbeddedApp now establish this boundary without changing screen composition. The local embedded `themeConfig` still overrides provider configuration as before.

```jsx
<InspectrTheme theme="light" themeConfig={{ tokens: {
  surfaceBackground: '#f6fafc',
  surfaceMuted: '#e1f3f7',
  borderSubtle: '#8ab8c4',
  textPrimary: '#18313a',
  textSecondary: '#24515c',
  accentPrimary: '#086577',
  accentPrimaryContrast: '#ffffff'
} }}>
  {/* Shared Inspectr components */}
</InspectrTheme>
```

All seven legacy tokens keep their CSS variable names and gain derived semantic aliases for shared components. Embedded CSS overrides remain supported. Select and Tooltip portals are rendered in the owning theme boundary, so two instances can have different colors and fonts without relying on document-wide mutations. Menus derive their opaque surface from `surfaceMuted`, allowing `surfaceBackground` to remain transparent for embedded shells. Existing raw feature markup and all legacy dialog implementations are not claimed to be fully tokenized; feature-specific adoption and overlay review continue in phase 7. Monaco still uses its named light/dark engine themes rather than arbitrary per-instance host palettes.

## Review and verification

Review [Light](http://localhost:6106/?path=/story/foundation-design-system--light), [Dark compatibility](http://localhost:6106/?path=/story/foundation-design-system--dark-compatibility), and [Embedded themes](http://localhost:6106/?path=/story/foundation-design-system--embedded-themes). Existing stories remain available.

Run `npm run test:all`, `npm run build`, `npm run build-storybook`, then `STORYBOOK_URL=http://127.0.0.1:6106 npm run test:design-system` against the served static Storybook. The design-system browser check saves its report and screenshots in `artifacts/phase5/`. It checks actual font loading, text and control contrast, dimensions, independent disclosures, copy, keyboard/select focus, explicit themes on a dark OS, embedded portal inheritance, narrow/zoom-equivalent layout and reduced motion.

The three existing production browser workflow suites and clean packed ESM/UMD/CSS consumer checks remain part of validation. Visual styling changes are intentional in this phase. The frozen baseline and its comparison threshold are not updated automatically; the old 114-state screenshot gate remains the historical migration reference, not an assertion that the new foundation is pixel-identical.

### Local results, 27 November 2026

- 44 Node tests and 41 component tests pass, including the independent disclosure, retained state and native form contracts.
- Library and Storybook builds pass. The packed ESM/UMD/CSS consumer checks pass with no runtime errors or external requests; host styles, shell colors, pagination and copy behavior are preserved.
- All three existing browser workflow suites pass: original production workflows, migration interactions, and owned keyboard/chart interactions.
- `test:design-system` passes all seven grouped checks. All five font faces load, standard/compact controls measure 32px/28px, coarse-pointer controls expand to 36px, and reduced-motion spinner animation is disabled.
- Four axe WCAG A/AA scan states report zero violations: desktop light, narrow light, dark compatibility and two embedded themes. This is scoped automated evidence, not a full accessibility certification.
- Measured light-mode contrast: primary text 17.27:1, secondary text 6.25:1, primary action label 5.17:1, field border 3.12:1, protocol/category text 6.38:1 to 7.12:1. See `artifacts/phase5/design-system.json` for all sampled pairs and scan results.
- 390px and 720px zoom-equivalent layouts have no page overflow; select keyboard/Escape behavior and both themed portal surfaces pass.
- The font assets increase packed CSS size. The final CSS is approximately 735 KB before gzip and 258 KB gzipped, including the existing Monaco CSS; phase 4's equivalent output was about 544 KB / 120 KB. Font notices are included in the package.

Screenshots and reports are under `artifacts/phase5/`: `foundation-light.png`, `foundation-narrow.png`, `foundation-zoom-equivalent.png`, `foundation-dark-compatibility.png`, `embedded-menu-1.png`, `embedded-menu-2.png`, `design-system.json`, and `packaged-consumer.json`. Existing screenshots and the prototype remain preserved.

User acceptance of the light-mode foundation is the next review gate. The frozen 114-state comparison will intentionally show design changes and must go through explicit visual review before its reference is updated; this phase does not claim that old pixel comparisons or hosted CI are green.
