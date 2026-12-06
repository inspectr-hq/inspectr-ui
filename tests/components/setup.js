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

// Radix Select uses pointer capture and scrolling, which require a real layout engine.
// Browser interaction tests verify the actual pointer, focus and scroll behavior.
Element.prototype.hasPointerCapture = () => false;
Element.prototype.setPointerCapture = () => {};
Element.prototype.releasePointerCapture = () => {};
Element.prototype.scrollIntoView = () => {};

// Monaco requires a browser layout/worker. Its real rendering is covered in Storybook.
vi.mock('@monaco-editor/react', () => ({
  default: ({ value, theme, options }) =>
    createElement(
      'pre',
      {
        'data-testid': 'payload-editor',
        'data-monaco-theme': theme,
        'data-monaco-options': JSON.stringify(options)
      },
      value
    )
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
  window.location.hash = '';
});
