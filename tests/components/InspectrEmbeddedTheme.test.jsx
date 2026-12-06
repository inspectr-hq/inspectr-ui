import React from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import InspectrEmbeddedApp from '../../src/components/InspectrEmbeddedApp.jsx';
import InspectrContext from '../../src/context/InspectrContext.jsx';

const embed = (props = {}, providerTheme) => (
  <InspectrContext.Provider value={{ client: {}, themeConfig: providerTheme }}>
    <InspectrEmbeddedApp moduleOrder={['detail']} showModuleTabs={false} {...props} />
  </InspectrContext.Provider>
);

describe('Embedded theme ownership', () => {
  it('switches the owning mode without replacing the custom color configuration', () => {
    const themeConfig = { tokens: { surfaceBackground: '#17202b' } };
    const view = render(embed({ theme: 'dark', themeConfig }));
    const root = () => view.container.querySelector('.inspectr-embedded-root');
    expect(root()).toHaveAttribute('data-theme', 'dark');
    expect(root().style.getPropertyValue('--ui-background')).toBe(
      'var(--inspectr-surface-background)'
    );
    view.rerender(embed({ theme: 'light', themeConfig }));
    expect(root()).toHaveAttribute('data-theme', 'light');
    expect(root().style.getPropertyValue('--inspectr-surface-background')).toBe('#17202b');
    view.rerender(embed());
    expect(root()).toHaveAttribute('data-theme', 'system');
  });

  it('retains the local configuration override contract instead of merging provider colors', () => {
    const providerTheme = { tokens: { surfaceBackground: '#112233', accentPrimary: '#aabbcc' } };
    const view = render(embed({ theme: 'dark' }, providerTheme));
    const root = () => view.container.querySelector('.inspectr-embedded-root');
    expect(root().style.getPropertyValue('--inspectr-surface-background')).toBe('#112233');
    view.rerender(
      embed({ theme: 'dark', themeConfig: { tokens: { accentPrimary: '#cc88ff' } } }, providerTheme)
    );
    expect(root().style.getPropertyValue('--inspectr-accent-primary')).toBe('#cc88ff');
    expect(root().style.getPropertyValue('--inspectr-surface-background')).toBe('');
  });

  it('retains the chosen mode when no modules are available', () => {
    const { container } = render(embed({ theme: 'dark', moduleOrder: [] }));
    expect(container.querySelector('.inspectr-embedded-root')).toHaveAttribute(
      'data-theme',
      'dark'
    );
  });
});
