// src/utils/monacoTheme.js

export const INSPECTR_MONACO_FONT = '"JetBrains Mono", "SFMono-Regular", Consolas, monospace';

/**
 * Defines a custom Monaco Editor theme that matches the Inspectr dark mode colors.
 * This theme is based on the VS Dark theme but with colors adjusted to match
 * the Inspectr dark mode palette.
 *
 * @param {Object} monaco - The Monaco Editor instance
 */
export const defineMonacoThemes = (monaco) => {
  monaco.editor.defineTheme('inspectr-light', {
    base: 'vs',
    inherit: true,
    rules: [
      { token: 'string.key.json', foreground: 'ac291d' },
      { token: 'string.value.json', foreground: '0646be' },
      { token: 'number', foreground: '237737' },
      { token: 'attribute.name', foreground: 'ac291d' },
      { token: 'attribute.value', foreground: '0646be' }
    ],
    colors: {
      'editor.background': '#ffffff',
      'editor.foreground': '#171b22',
      'editorLineNumber.foreground': '#586170',
      'editor.selectionBackground': '#dbe8ff',
      'editor.inactiveSelectionBackground': '#edf0f4'
    }
  });
  monaco.editor.defineTheme('inspectr-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'string.key.json', foreground: 'ffb1a3' },
      { token: 'string.value.json', foreground: 'a5c8ff' },
      { token: 'number', foreground: 'b5e899' },
      { token: 'attribute.name', foreground: 'ffb1a3' },
      { token: 'attribute.value', foreground: 'a5c8ff' }
    ],
    colors: {
      'editor.background': '#111827',
      'editor.foreground': '#e1e7ef',
      'editorLineNumber.foreground': '#b2bac7',
      'editorLineNumber.activeForeground': '#f9fafb',
      'editor.selectionBackground': '#1e2c47',
      'editor.inactiveSelectionBackground': '#253044'
    }
  });
};

/**
 * Returns the name of the Monaco Editor theme to use based on the current color scheme.
 *
 * @returns {string} The name of the theme to use
 */
export const getMonacoTheme = () => {
  // Check if we're in dark mode
  if (typeof window !== 'undefined') {
    const isDarkMode =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    // You can also check for a dark mode class on the document if your app uses that approach
    const hasDarkClass = document.documentElement.classList.contains('dark');

    if (isDarkMode || hasDarkClass) {
      return 'inspectr-dark';
    }
  }

  // Default to light theme
  return 'inspectr-light';
};
