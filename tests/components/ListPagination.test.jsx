import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ListPagination from '../../src/components/ListPagination.jsx';

describe('ListPagination migration contract', () => {
  it('requests pages within boundaries and ignores the selected page', async () => {
    const onPageChange = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(
      <ListPagination currentPage={1} totalPages={3} onPageChange={onPageChange} />
    );
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: '1', exact: true }));
    expect(onPageChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(onPageChange).toHaveBeenLastCalledWith(2);
    rerender(<ListPagination currentPage={3} totalPages={3} onPageChange={onPageChange} />);
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Previous' }));
    expect(onPageChange).toHaveBeenLastCalledWith(2);
  });

  it('uses API metadata and clamps an out-of-range current page', () => {
    render(
      <ListPagination
        currentPage={1}
        totalPages={1}
        meta={{ page: '99', total_pages: '8' }}
        onPageChange={vi.fn()}
      />
    );
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '8', exact: true })).toBeVisible();
  });

  it('shows a bounded set of page choices for long histories', () => {
    render(<ListPagination currentPage={50} totalPages={100} onPageChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: '49', exact: true })).toBeVisible();
    expect(screen.getByRole('button', { name: '51', exact: true })).toBeVisible();
    expect(screen.queryByRole('button', { name: '25', exact: true })).not.toBeInTheDocument();
    expect(screen.getAllByText('...')).toHaveLength(2);
  });

  it('hides empty or optionally single-page pagination', () => {
    const { rerender } = render(<ListPagination totalPages={0} />);
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    rerender(<ListPagination totalPages={1} alwaysShow={false} />);
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('disables navigation when no page-change callback is supplied', () => {
    render(<ListPagination currentPage={2} totalPages={3} />);
    for (const button of screen.getAllByRole('button')) expect(button).toBeDisabled();
  });
});
