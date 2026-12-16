import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import InspectrEmbeddedApp from '../../src/components/InspectrEmbeddedApp.jsx';
import InspectrContext from '../../src/context/InspectrContext.jsx';
import { InspectrTheme } from '../../src/components/ui/theme.jsx';
import RequestListSidePanel from '../../src/components/operations/RequestListSidePanel.jsx';

const embed = (props = {}, providerTheme) => (
  <InspectrContext.Provider value={{ client: {}, themeConfig: providerTheme }}>
    <InspectrEmbeddedApp moduleOrder={['detail']} showModuleTabs={false} {...props} />
  </InspectrContext.Provider>
);

describe('Embedded theme ownership', () => {
  it('carries owner overrides into a portalled filter and its nested value picker', async () => {
    const user = userEvent.setup();
    render(
      <InspectrContext.Provider value={{ themeConfig: { tokens: { accentPrimary: '#ff0000' } } }}>
        <InspectrTheme
          theme="dark"
          themeConfig={{ tokens: { surfaceBackground: '#17202b', accentPrimary: '#cc88ff' } }}
          style={{ '--ui-selection': '#314159' }}
        >
          <RequestListSidePanel
            isOpen
            onClose={() => {}}
            sortField="time"
            sortDirection="desc"
            setSortField={() => {}}
            setSortDirection={() => {}}
            setFilters={() => {}}
          />
        </InspectrTheme>
      </InspectrContext.Provider>
    );
    const themeRoot = screen.getByRole('dialog').closest('.inspectr-theme');
    expect(themeRoot).toHaveAttribute('data-theme', 'dark');
    expect(themeRoot.style.getPropertyValue('--inspectr-accent-primary')).toBe('#cc88ff');
    expect(themeRoot.style.getPropertyValue('--ui-selection')).toBe('#314159');
    const trigger = screen.getByRole('combobox', { name: 'Add HTTP status' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
    await user.click(trigger);
    const picker = screen
      .getByRole('listbox', { name: 'HTTP status options' })
      .closest('.inspectr-theme');
    expect(picker.style.getPropertyValue('--inspectr-accent-primary')).toBe('#cc88ff');
    expect(picker.style.getPropertyValue('--ui-selection')).toBe('#314159');
  });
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
