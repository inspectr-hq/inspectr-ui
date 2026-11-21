# V7 interactive prototype implementation plan

**Goal:** Build and visually verify the selected Signal V7 request-history workbench without modifying production code.

**Architecture:** A separate React/Vite package in `docs/design/2026-11-20-inspectr/prototype`. Owned shadcn/ui primitives use Radix and Tailwind v4 semantic tokens. Deterministic fixtures adapt the existing Storybook operations and extend them for SSE and trace inspection. All mutations, capture and replay are local simulations.

**Source of truth:** `concepts/signal-footer-v7/signal-footer-{light,dark}.png`, with behavior defined in `navigation-and-tabs.md` and the current overlay of `functional-parity.md`.

## Tasks

- [x] Read workspace rules, selected references and implementation skills; bootstrap the isolated Product Design web starter.
- [x] Add shadcn controls and scoped semantic light/dark tokens. Keep prototype dependencies independent of the published package.
- [x] Add browser acceptance checks before app implementation: default MCP state, single-open accordion, HTTP/MCP/SSE transitions, trace/return, pagination and selection retention, resize/collapse, filtering and local actions.
- [x] Implement the workbench as composed Header, OperationsPane, OperationInspector, PayloadSections and TraceWorkspace components. Keep fixture/state logic separate.
- [x] Run the preview, acceptance checks and production build for the prototype. Fix functional failures and inspect browser errors.
- [x] Capture both themes at the exact V7 image sizes, compare full and focused regions, and save `prototype/design-qa.md`.
- [x] Verify narrow layout, keyboard controls and readable contrast; retain captures as review evidence.
- [x] Update design documentation and leave the local prototype running for review.

## Review checkpoints

1. Functional workbench and fixtures: suggested commit `feat(prototype): add Signal request-history workbench`.
2. Verified visual reference and interaction coverage: suggested commit `test(prototype): verify Signal workflows and design fidelity`.

No commits are created by the agent. No worktree is used. No live requests, recording or backend changes are made by this prototype.

