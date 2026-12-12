import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import AuthIndicator from '../../src/components/operations/AuthIndicator.jsx';

describe('Authentication metadata shortcut', () => {
  it('supports keyboard activation for captured array guard fields', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <AuthIndicator
        operation={{
          meta: { inspectr: { guard: [{ name: 'inspectr-auth-key', value: 'demo-key' }] } }
        }}
        onClick={onClick}
      />
    );
    await user.tab();
    expect(screen.getByRole('button', { name: 'Inspect Guard Key' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledOnce();
  });
  it.each([
    [{ Authorization: 'Bearer demo-token' }, 'Bearer'],
    [[{ name: 'Authorization', value: 'Basic ZGVtbw==' }], 'Basic Auth'],
    [{ 'X-API-Key': 'demo-key' }, 'API Key']
  ])('retains header authentication identity', (headers, label) => {
    render(<AuthIndicator operation={{ request: { headers } }} />);
    expect(screen.getByText(label)).toBeVisible();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
