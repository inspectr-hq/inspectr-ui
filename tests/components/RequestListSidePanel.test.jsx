import React, { useState } from 'react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RequestListSidePanel from '../../src/components/operations/RequestListSidePanel.jsx';

beforeAll(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    }))
  );
});
afterAll(() => vi.unstubAllGlobals());

function Filters({ onClose = vi.fn() }) {
  const [filters, setFilters] = useState({
    path: '/orders',
    method: ['POST'],
    tags: ['env:staging'],
    host: 'api.test'
  });
  const [sortField, setSortField] = useState('status');
  const [sortDirection, setSortDirection] = useState('asc');
  const [persistSort, setPersistSort] = useState(false);
  const [persistFilters, setPersistFilters] = useState(false);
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
        persistSort={persistSort}
        onPersistSortChange={(value) => setPersistSort(value === 'true')}
        persistFilters={persistFilters}
        onPersistFiltersChange={(value) => setPersistFilters(value === 'true')}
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
  it('searches and adds an HTTP status by keyboard without changing other filters', async () => {
    const user = userEvent.setup();
    render(<Filters />);
    await user.click(screen.getByRole('combobox', { name: 'Add HTTP status' }));
    await user.type(screen.getByRole('combobox', { name: 'HTTP status search' }), '500');
    await user.keyboard('{Enter}');
    expect(state().filters.status).toEqual(['500']);
    expect(state().filters.path).toBe('/orders');
    expect(screen.getByRole('button', { name: 'Remove HTTP status 500' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Remove HTTP status 500' }));
    expect(state().filters.status).toEqual([]);
  });

  it('keeps sorting and filter persistence independent', async () => {
    const user = userEvent.setup();
    render(<Filters />);
    const sorting = screen.getByRole('switch', { name: 'Keep sorting on reload' });
    const filtering = screen.getByRole('switch', { name: 'Keep filters on reload' });
    await user.click(sorting);
    expect(sorting).toHaveAttribute('aria-checked', 'true');
    expect(filtering).toHaveAttribute('aria-checked', 'false');
    expect(state().filters.path).toBe('/orders');
  });

  it('dismisses the picker before the drawer with Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Filters onClose={onClose} />);
    await user.click(screen.getByRole('combobox', { name: 'Add HTTP status' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });
});
