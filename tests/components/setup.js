import { createElement } from 'react';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

// Theme-aware controls query a browser API that jsdom does not implement.
window.matchMedia = vi.fn(() => ({
  matches: false,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn()
}));

// jsdom has no layout observer. Real resize behavior is exercised in Playwright.
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Monaco requires a browser layout/worker. Its real rendering is covered in Storybook.
vi.mock('@monaco-editor/react', () => ({
  default: ({ value }) => createElement('pre', { 'data-testid': 'payload-editor' }, value)
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
  window.location.hash = '';
});
