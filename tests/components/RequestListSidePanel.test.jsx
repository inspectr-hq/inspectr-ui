import React, { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RequestListSidePanel from '../../src/components/operations/RequestListSidePanel.jsx';

function Filters({ onClose = vi.fn() }) {
  const [filters, setFilters] = useState({
    path: '/orders',
    method: ['POST'],
    tags: ['env:staging'],
    host: 'api.test'
  });
  const [sortField, setSortField] = useState('status');
  const [sortDirection, setSortDirection] = useState('asc');
  return (
    <>
      <RequestListSidePanel
        isOpen
        onClose={onClose}
        filters={filters}
        setFilters={setFilters}
        sortField={sortField}
        setSortField={setSortField}
        sortDirection={sortDirection}
        setSortDirection={setSortDirection}
      />
      <output aria-label="Filter state">
        {JSON.stringify({ filters, sortField, sortDirection })}
      </output>
    </>
  );
}
const state = () => JSON.parse(screen.getByLabelText('Filter state').textContent);

describe('Operation filter migration contract', () => {
  it('resets HTTP fields without clearing tags, host or sorting', async () => {
    render(<Filters />);
    await userEvent.click(
      within(screen.getByText('HTTP', { exact: true }).parentElement).getByRole('button', {
        name: 'Reset HTTP'
      })
    );
    expect(state()).toEqual({
      filters: { path: '', method: [], status: [], tags: ['env:staging'], host: 'api.test' },
      sortField: 'status',
      sortDirection: 'asc'
    });
  });

  it('resets sorting separately from active filters', async () => {
    render(<Filters />);
    await userEvent.click(
      within(screen.getByText('Sorting', { exact: true }).parentElement).getByRole('button', {
        name: 'Reset sorting'
      })
    );
    expect(state().sortField).toBe('time');
    expect(state().sortDirection).toBe('desc');
    expect(state().filters.path).toBe('/orders');
  });

  it('updates the path filter immediately without changing other fields', async () => {
    const user = userEvent.setup();
    render(<Filters />);
    const path = screen.getByPlaceholderText('e.g. /api/users');
    await user.clear(path);
    await user.type(path, '/inventory');
    expect(state().filters.path).toBe('/inventory');
    expect(state().filters.host).toBe('api.test');
  });

  it('closes through the accessible close action', async () => {
    const onClose = vi.fn();
    render(<Filters onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: 'Close', exact: true }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
