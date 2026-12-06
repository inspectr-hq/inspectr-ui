import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import MonacoViewer from '../../src/components/payload/MonacoViewer.jsx';
import { InspectrTheme } from '../../src/components/ui/theme.jsx';

const options = () =>
  JSON.parse(screen.getByTestId('payload-editor').getAttribute('data-monaco-options'));

describe('shared Monaco foundation', () => {
  it('retains per-view options and follows theme changes', () => {
    const view = render(
      <InspectrTheme theme="dark">
        <MonacoViewer
          value="payload"
          options={{ wordWrap: 'on', padding: { top: 10, bottom: 10 } }}
        />
      </InspectrTheme>
    );
    expect(screen.getByTestId('payload-editor')).toHaveAttribute(
      'data-monaco-theme',
      'inspectr-dark'
    );
    expect(options()).toMatchObject({
      readOnly: true,
      fontSize: 13,
      lineHeight: 20,
      wordWrap: 'on',
      padding: { top: 10, bottom: 10 }
    });
    view.rerender(
      <InspectrTheme theme="light">
        <MonacoViewer value="next payload" />
      </InspectrTheme>
    );
    expect(screen.getByTestId('payload-editor')).toHaveAttribute(
      'data-monaco-theme',
      'inspectr-light'
    );
    expect(options().padding).toEqual({ top: 12, bottom: 12 });
    expect(options().wordWrap).toBeUndefined();
  });

  it('preserves resource editor defaults and caller overrides', () => {
    render(
      <MonacoViewer
        profile="resource"
        value="resource"
        options={{ fontSize: 14, wordWrap: 'on' }}
      />
    );
    expect(options()).toMatchObject({ fontSize: 14, wordWrap: 'on' });
    expect(options().readOnly).toBeUndefined();
    expect(options().minimap).toBeUndefined();
    expect(options().lineHeight).toBeUndefined();
  });
});
