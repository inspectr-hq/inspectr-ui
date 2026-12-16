import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DialogDeleteConfirm from '../../src/components/DialogDeleteConfirm.jsx';

describe('Destructive confirmation migration contract', () => {
  it('prevents duplicate confirmation while deletion is pending', async () => {
    const onConfirm = vi.fn();
    render(<DialogDeleteConfirm open isDeleting onConfirm={onConfirm} />);
    const confirm = screen.getByRole('button', { name: 'Deleting…' });
    expect(confirm).toBeDisabled();
    await userEvent.click(confirm);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('shows a failed deletion and allows an explicit retry', async () => {
    const onConfirm = vi.fn();
    render(<DialogDeleteConfirm open error="Deletion failed. Try again." onConfirm={onConfirm} />);
    expect(screen.getByText('Deletion failed. Try again.')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Delete Rule' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});
