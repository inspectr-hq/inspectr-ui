import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RequestListItem from '../../src/components/operations/RequestListItem.jsx';

const operation = {
  id: 'captured-1',
  request: { method: 'POST', path: '/orders', query_params: [{ name: 'region', value: 'eu' }] },
  response: { status: 201 },
  timing: { duration: 125 }
};
const row = (props) => (
  <ul>
    <RequestListItem operation={operation} opId={operation.id} onSelect={vi.fn()} {...props} />
  </ul>
);

describe('RequestListItem migration contract', () => {
  it('selects the captured operation', async () => {
    const onSelect = vi.fn();
    render(row({ onSelect }));
    await userEvent.click(screen.getByText('/orders'));
    expect(onSelect).toHaveBeenCalledWith(operation);
  });

  it('removes the correct operation without also selecting it', async () => {
    const onSelect = vi.fn();
    const onRemove = vi.fn();
    render(row({ onSelect, onRemove }));
    await userEvent.click(screen.getByRole('button'));
    expect(onRemove).toHaveBeenCalledWith('captured-1');
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('only shows query parameters when the user enables them', () => {
    const { rerender } = render(row());
    expect(screen.queryByText('?region=eu')).not.toBeInTheDocument();
    rerender(row({ showQueryParams: true }));
    expect(screen.getByText('?region=eu')).toBeVisible();
    expect(screen.getByText('201')).toBeVisible();
    expect(screen.getByText('POST')).toBeVisible();
  });

  it('omits deletion when no remove action is available', () => {
    render(row());
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
