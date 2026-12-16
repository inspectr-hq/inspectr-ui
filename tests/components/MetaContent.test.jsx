import React from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import MetaContent from '../../src/components/operations/MetaContent.jsx';

const operation = {
  id: 'metadata-op',
  meta: {
    protocol: 'mcp',
    trace: { trace_id: 'trace-capture-42' },
    inspectr: {
      guard: { 'inspectr-auth-token': 'demo-token', 'inspectr-auth-key': 'demo-key' },
      directives: {
        'inspectr-response-status': 200,
        'inspectr-retry': false,
        'inspectr-policy': { retries: 2 }
      }
    }
  }
};

describe('Metadata inspection', () => {
  it('expands sections independently and copies their complete captured fields', async () => {
    const user = userEvent.setup();
    render(<MetaContent operation={operation} />);
    expect(screen.getByRole('table', { name: 'Guard fields' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Guard (2)' }));
    expect(screen.queryByRole('table', { name: 'Guard fields' })).not.toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Inspectr directives' })).toBeVisible();
    expect(screen.getByText('false')).toBeVisible();
    expect(screen.getByText(/"retries": 2/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Copy Inspectr directives' }));
    expect(await navigator.clipboard.readText()).toBe(
      JSON.stringify(
        Object.entries(operation.meta.inspectr.directives).map(([name, value]) => ({
          name,
          value
        })),
        null,
        2
      )
    );
    await user.click(screen.getByRole('button', { name: 'Guard (2)' }));
    await user.click(screen.getByRole('button', { name: 'Copy Guard fields' }));
    expect(await navigator.clipboard.readText()).toBe(
      JSON.stringify(
        Object.entries(operation.meta.inspectr.guard).map(([name, value]) => ({ name, value })),
        null,
        2
      )
    );
  });

  it('reopens the Guard section from the authentication shortcut and highlights the requested field', async () => {
    const user = userEvent.setup();
    render(<MetaContent operation={operation} />);
    await user.click(screen.getByRole('button', { name: 'Guard (2)' }));
    act(() =>
      window.dispatchEvent(
        new CustomEvent('inspectr:openMetaGuard', { detail: { name: 'inspectr-auth-key' } })
      )
    );
    expect(screen.getByRole('button', { name: 'Guard (2)' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    expect(screen.getByText('inspectr-auth-key').closest('tr')).toHaveAttribute(
      'data-highlighted',
      'true'
    );
    expect(screen.getByText('Guard Key')).toBeVisible();
    expect(screen.getByText('Guard Token')).toBeVisible();
  });

  it('supports array fields and exposes capture context without missing-value placeholders', async () => {
    const user = userEvent.setup();
    render(
      <MetaContent
        operation={{
          id: 'array-op',
          meta: {
            mcp: { method: 'tools/call' },
            inspectr: {
              guard: [{ name: 'inspectr-auth-token', value: 'array-token' }],
              directives: [{ name: 'inspectr-delay', value: 0 }]
            },
            trace: { trace_id: 'trace-array' }
          }
        }}
      />
    );
    expect(screen.getByText('array-token')).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Capture context' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Capture context' }));
    const context = screen.getByRole('region', { name: 'Capture context' });
    expect(within(context).getByText('array-op')).toBeVisible();
    expect(within(context).getByText('MCP')).toBeVisible();
    expect(within(context).getByText('trace-array')).toBeVisible();
    expect(screen.getByText('0')).toBeVisible();
  });

  it('clears disclosure/highlight state when selecting another operation ', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<MetaContent operation={operation} />);
    await user.click(screen.getByRole('button', { name: 'Capture context' }));
    act(() =>
      window.dispatchEvent(
        new CustomEvent('inspectr:openMetaGuard', { detail: { name: 'inspectr-auth-token' } })
      )
    );
    rerender(<MetaContent operation={{ ...operation, id: 'another-op' }} />);
    expect(screen.queryByRole('region', { name: 'Capture context' })).not.toBeInTheDocument();
    expect(screen.getByText('inspectr-auth-token').closest('tr')).toHaveAttribute(
      'data-highlighted',
      'false'
    );
  });

  it('handles absent metadata without crashing', () => {
    render(<MetaContent />);
    expect(screen.getByText('No Inspectr metadata')).toBeVisible();
  });
  it('cleans up a pending guard highlight when unmounted', () => {
    vi.useFakeTimers();
    try {
      const { unmount } = render(<MetaContent operation={operation} />);
      act(() =>
        window.dispatchEvent(
          new CustomEvent('inspectr:openMetaGuard', { detail: { name: 'inspectr-auth-token' } })
        )
      );
      expect(vi.getTimerCount()).toBe(1);
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
