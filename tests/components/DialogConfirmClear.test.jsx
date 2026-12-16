import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DialogConfirmClear from '../../src/components/DialogConfirmClear.jsx';

describe('Clear request scope migration contract', () => {
  it('does not render until confirmation is requested', () => {
    render(<DialogConfirmClear open={false} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('cancels without clearing requests', async () => {
    const onClose = vi.fn();
    const onConfirmAll = vi.fn();
    render(<DialogConfirmClear open onClose={onClose} onConfirmAll={onConfirmAll} />);
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(onConfirmAll).not.toHaveBeenCalled();
  });

  it.each(['filtered', 'all'])('clears only the explicitly selected %s scope', async (scope) => {
    const onClose = vi.fn();
    const onConfirmFiltered = vi.fn();
    const onConfirmAll = vi.fn();
    render(
      <DialogConfirmClear
        open
        hasFilters
        onClose={onClose}
        onConfirmAll={onConfirmAll}
        onConfirmFiltered={onConfirmFiltered}
      />
    );
    await userEvent.click(
      screen.getByRole('button', {
        name: scope === 'filtered' ? 'Clear Filtered' : 'Clear All',
        exact: true
      })
    );
    expect(scope === 'filtered' ? onConfirmFiltered : onConfirmAll).toHaveBeenCalledOnce();
    expect(scope === 'filtered' ? onConfirmAll : onConfirmFiltered).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledOnce();
  });
});
