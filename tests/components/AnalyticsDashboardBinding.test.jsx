import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import DashboardEditor from '../../src/components/dashboards/builder/DashboardEditor.jsx';
import definition from '../fixtures/dashboard/monthly.json';
import catalog from '../fixtures/dashboard/catalog.json';

describe('Live dataset binding', () => {
  it('offers saved dataset fields in the tile editor', async () => {
    const client = {
      analytics: {
        list: async () => [
          {
            id: 'saved-usage',
            name: 'Saved usage',
            parameters: {},
            fields: [{ name: 'requests', type: 'number', unit: 'requests' }]
          }
        ]
      },
      dashboards: { query: async () => ({ rows: [], columns: {} }) },
      operations: { listTags: async () => ({ tags: [] }) }
    };
    const onChange = vi.fn();
    render(
      <DashboardEditor
        definition={definition}
        catalog={catalog}
        client={client}
        onChange={onChange}
        onSave={() => {}}
        onCancel={() => {}}
      />
    );
    const user = userEvent.setup();
    const picker = await screen.findByRole('button', { name: 'Dataset' });
    await user.click(picker);
    await user.type(screen.getByRole('textbox', { name: 'Search datasets' }), 'Saved usage');
    await user.click(await screen.findByRole('button', { name: /Saved usage/ }));
    expect(screen.getByText('requests')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Use dataset' }));
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    const next = onChange.mock.calls.at(-1)[0];
    const tile = next.sections[0].tiles[0];
    expect(next.datasets[tile.dataset].source.parameters.dataset_id).toBe('saved-usage');
    expect(tile.bindings.value).toBe('requests');
  });

  it('binds a dashboard tile to a fixed snapshot output', async () => {
    const client = {
      analytics: {
        list: async () => [],
        listSnapshots: async () => [
          {
            id: 'snapshot-1',
            name: 'November usage',
            tables: { usage: { fields: [{ name: 'requests', type: 'number', unit: 'requests' }] } }
          }
        ]
      },
      dashboards: { query: async () => ({ rows: [], columns: {} }) },
      operations: { listTags: async () => ({ tags: [] }) }
    };
    const onChange = vi.fn();
    render(
      <DashboardEditor
        definition={definition}
        catalog={catalog}
        client={client}
        onChange={onChange}
        onSave={() => {}}
        onCancel={() => {}}
      />
    );
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Dataset' }));
    await user.click(await screen.findByRole('button', { name: /November usage \/ usage/ }));
    await user.click(screen.getByRole('button', { name: 'Use dataset' }));
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    const next = onChange.mock.calls.at(-1)[0];
    const tile = next.sections[0].tiles[0];
    expect(next.datasets[tile.dataset].source).toEqual({
      type: 'snapshot',
      parameters: { snapshot_id: 'snapshot-1', output: 'usage' }
    });
    expect(tile.bindings.value).toBe('requests');
  });
});
