# Inspectr UI

React UI components for [Inspectr](https://github.com/inspectr-hq/inspectr#readme).

<img src="https://raw.githubusercontent.com/inspectr-hq/inspectr/main/assets/inspectr-app.png" alt="Request Inspectr" width="80%">

## Introduction

**Inspectr UI** is a collection of React UI components built for the [Inspectr](https://github.com/inspectr-hq/inspectr#readme) project. It leverages modern tools like Vite and TailwindCSS to provide a fast, customizable, and modular UI library for your React applications.

## Installation

<a href="https://www.npmjs.com/package/@inspectr/ui" alt="Latest Stable Version">![npm](https://img.shields.io/npm/v/@inspectr/ui.svg)</a>
<a href="https://www.npmjs.com/package/@inspectr/ui" alt="Total Downloads">![npm](https://img.shields.io/npm/dw/@inspectr/ui.svg)</a>

Install the package via npm:

```
npm install @inspectr/ui
```

## Usage

Import the components and accompanying CSS into your React project:

```jsx
import React from 'react';
import { InspectrApp } from '@inspectr/ui';
import '@inspectr/ui/style.css';

const App = () => (
  <div>
    <InspectrApp />
  </div>
);

export default App;
```

## Embeddable Core (Phase A)

The embeddable foundation keeps standalone behavior as the default while exposing namespaced runtime primitives for embedded consumers.

- Storage adapters:
  - `createDefaultStorageAdapter()`
  - `createNamespacedStorageAdapter(namespace, baseAdapter?)`
- Event DB factory:
  - `createEventDB({ dbName, namespace })`
  - `getNamespacedEventDBName(namespace)`
- Hooks:
  - `useStorageAdapter(key, defaultValue, adapter)`
  - `useInspectrStorage(key, defaultValue)` (provider-scoped adapter usage)

Phase A verification commands:

```bash
npm test
npm run build
```

## Embedded Usage (Phase B API Surface)

Use `InspectrProvider` in `embedded` mode and mount `InspectrEmbeddedApp` when consuming from host apps (for example Bins):

- Embedded mode applies `sessionBootstrap` values as the source of truth and skips hosted `app/auth/bootstrap` auto-fetch.
- Theme precedence contract: when `InspectrEmbeddedApp` receives a `themeConfig` prop, it takes precedence over provider `themeConfig` (no deep merge).
- Set `theme="light"`, `theme="dark"` or `theme="system"` (the default) on `InspectrEmbeddedApp` to select the base palette, controls and payload-viewer mode independently of custom color tokens. Custom dark colors should be paired with `theme="dark"`.

```jsx
import React from 'react';
import { InspectrProvider, InspectrEmbeddedApp } from '@inspectr/ui';
import '@inspectr/ui/style.css';

export default function EmbeddedInspectrMount() {
  return (
    <InspectrProvider
      mode="embedded"
      namespace="workspace-123/bin-7"
      sessionBootstrap={{
        apiEndpoint: 'api',
        channelCode: 'demo',
        channel: 'bins',
        token: 'token',
        sseEndpoint: 'https://example.com/sse'
      }}
      featureConfig={{
        modules: { history: true, detail: true, trace: false, statistics: false, rules: false, settings: false },
        actions: { allowReplay: false, allowDelete: false, allowTagEdit: false, allowExport: false }
      }}
      themeConfig={{
        tokens: {
          surfaceBackground: '#f8fafc',
          accentPrimary: '#0f766e',
          accentPrimaryContrast: '#ffffff'
        }
      }}
    >
      <InspectrEmbeddedApp defaultModule="history" />
    </InspectrProvider>
  );
}
```

Theme token contract (initial):
- `surfaceBackground` -> `--inspectr-surface-background`
- `surfaceMuted` -> `--inspectr-surface-muted`
- `borderSubtle` -> `--inspectr-border-subtle`
- `textPrimary` -> `--inspectr-text-primary`
- `textSecondary` -> `--inspectr-text-secondary`
- `accentPrimary` -> `--inspectr-accent-primary`
- `accentPrimaryContrast` -> `--inspectr-accent-primary-contrast`

Default light/dark palette values are authored in `src/styles/theme-palettes.json`. Run
`npm run tokens:generate` after changing them. The generated `theme-palettes.css` preserves
system and explicit-theme selectors; builds run `tokens:check` to reject stale output.

The current screenshot gate uses the pinned redesign in `tests/visual/baseline.json`.
The original Tremor reference remains in `tests/visual/historical-baseline.json`. See
[release validation](docs/design/2026-11-20-inspectr/release-readiness.md) for the comparison policy.

Bins migration checklist:
- supply a stable `namespace` per embedded runtime (for storage + Dexie isolation),
- inject `sessionBootstrap` from Bins runtime credentials (do not rely on global browser state),
- pass `featureConfig` for enabled modules/actions,
- pass optional `themeConfig` tokens from Bins design system.

## Storybook

Explore and test components in isolation with Storybook.

- Start Storybook locally:

```bash
npm run storybook
```

- Build a static Storybook site:

```
npm run build-storybook
```

For repeatable screenshots from curated deterministic stories, see the
[product screenshot guide](docs/product-screenshots.md).

## Contributing

Contributions are welcome! If you have ideas, improvements, or bug fixes, please open an issue or submit a pull request via the [GitHub repository](https://github.com/inspectr-hq/inspectr-ui).

## Bugs & Issues

Found a bug or have a feature request? Please report it via the [issue tracker](https://github.com/inspectr-hq/inspectr-ui/issues).
