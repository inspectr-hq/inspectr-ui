import React, { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import TraceTimelineFilterPanel from '../../src/components/tracing/TraceTimelineFilterPanel.jsx';

beforeAll(() =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  )
);
afterAll(() => vi.unstubAllGlobals());
function Panel({
  initial = {
    path: '/orders',
    method: ['POST'],
    tags: ['env:staging'],
    durationMax: 0,
    mcpTool: ['lookup_inventory']
  }
}) {
  const [open, setOpen] = useState(false);
  const [filters, setFilters] = useState(initial);
  const [keep, setKeep] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open trace filters</button>
      <TraceTimelineFilterPanel
        isOpen={open}
        onClose={() => setOpen(false)}
        filters={filters}
        setFilters={setFilters}
        hasMcpOperations
        persistFilters={keep}
        onPersistFiltersChange={setKeep}
        mcpToolOptions={['lookup_inventory', 'create_order']}
        mcpResourceOptions={['stock://today']}
        mcpPromptOptions={['explain']}
        methodOptions={['GET', 'POST']}
        statusOptions={['200', '500']}
        tagOptions={['env:staging']}
        hostOptions={['api.test']}
      />
      <output aria-label="Filter state">{JSON.stringify(filters)}</output>
    </>
  );
}
const state = () => JSON.parse(screen.getByLabelText('Filter state').textContent);
async function openPanel(user) {
  await user.click(screen.getByRole('button', { name: 'Open trace filters' }));
  return screen.getByRole('dialog', { name: 'Trace filters' });
}

describe('Trace filter migration contract', () => {
  it('unmounts closed controls, traps modal focus and restores the trigger after Escape', async () => {
    const user = userEvent.setup();
    render(<Panel />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText('e.g. /mcp')).not.toBeInTheDocument();
    await openPanel(user);
    await user.tab();
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open trace filters' })).toHaveFocus();
  });
  it('resets a subgroup without clearing other filters and retains numeric zero', async () => {
    const user = userEvent.setup();
    render(<Panel />);
    const dialog = await openPanel(user);
    expect(within(dialog).getByRole('spinbutton', { name: 'Duration (ms) maximum' })).toHaveValue(
      0
    );
    await user.click(within(dialog).getByRole('button', { name: 'Reset HTTP filters' }));
    expect(state()).toEqual({
      tags: ['env:staging'],
      durationMax: 0,
      mcpTool: ['lookup_inventory']
    });
    await user.click(within(dialog).getByRole('button', { name: 'Reset MCP filters' }));
    expect(state()).toEqual({ tags: ['env:staging'], durationMax: 0 });
  });
  it('supports multiple selections, keyboard search and nested Escape without closing the drawer', async () => {
    const user = userEvent.setup();
    render(<Panel />);
    await openPanel(user);
    await user.click(screen.getByRole('combobox', { name: 'Add MCP tool' }));
    await user.type(screen.getByRole('combobox', { name: 'MCP tool search' }), 'create');
    await user.keyboard('{Enter}');
    expect(state().mcpTool).toEqual(['lookup_inventory', 'create_order']);
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Remove MCP tool lookup_inventory' }));
    expect(state().mcpTool).toEqual(['create_order']);
  });
  it('toggles reload persistence independently and resets every filter', async () => {
    const user = userEvent.setup();
    render(<Panel />);
    await openPanel(user);
    await user.click(screen.getByRole('switch', { name: 'Keep trace filters on reload' }));
    await user.click(screen.getByRole('button', { name: 'Reset all filters' }));
    expect(state()).toEqual({});
    expect(screen.getByRole('switch', { name: 'Keep trace filters on reload' })).toBeChecked();
  });
});
