import { chromium } from '@playwright/test';

// CI uses Playwright's lockfile-pinned Chromium; developers may explicitly opt into Chrome.
export function launchBrowser() {
  const channel = process.env.PLAYWRIGHT_CHANNEL;
  return chromium.launch({ headless: true, ...(channel ? { channel } : {}) });
}
