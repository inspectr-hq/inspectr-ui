# Release guide

## Release Inspectr UI

Release from `main`. Merge the changes from your working branch (`redesign` at the time of writing) through a pull request first.

```bash
git status
git switch main
git pull --ff-only
npm ci
npm audit fix
npm run format:check
npm run regression
```

The regression command runs tests, builds the library and Storybook, and checks packaged consumers and browser comparisons. Install the Playwright browser first if needed with `npx playwright install chromium`.

With a clean working tree and npm and GitHub publishing credentials configured, run the release command and follow the prompts.

```bash
npm run release
```

To select a bump directly, pass it to `np` through the script.

```bash
npm run release -- patch
# Or use minor, major, or an explicit version.
```

The script builds the library before invoking `np --branch main`. Check the npm version and GitHub release after publishing.

## Release Inspectr App

The UI GitHub release triggers a dependency pull request in `inspectr-app`. Review and merge it before releasing the app. For the app commands and manual dependency update, see `release.md` in the [inspectr-app repository](https://github.com/inspectr-hq/inspectr-app).

## GitHub Actions alternative

The UI **Publish to NPM** workflow accepts a version bump on `main`. Its current configuration has no explicit build step and `dist/` is Git ignored. Ensure the workflow builds the package before using it. The **Notify Dependent Repo** workflow sends the app update event after a published GitHub release.
