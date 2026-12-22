import React, { useState } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import DashboardEditor from '../../src/components/dashboards/builder/DashboardEditor.jsx';
import definition from '../fixtures/dashboard/monthly.json';
import catalog from '../fixtures/dashboard/catalog.json';

describe('Live dataset binding', () => {
  it('edits required parameters for the selected tile independently', async () => {
    const draft = structuredClone(definition);
    draft.datasets.overview = {
      source: { type: 'dataset', parameters: { dataset_id: 'usage', values: {} } }
    };
    const client = {
      analytics: {
        list: async () => [
          {
            id: 'usage',
            name: 'Usage',
            parameters: { endpoint: { type: 'string', required: true } },
            fields: [{ name: 'requests', type: 'number' }]
          }
        ],
        listSnapshots: async () => []
      },
      dashboards: { query: async () => ({ rows: [] }) },
      operations: { listTags: async () => ({ tags: [] }) }
    };
    let latest;
    function Editor() {
      const [value, setValue] = useState(draft);
      latest = value;
      return (
        <DashboardEditor
          definition={value}
          catalog={catalog}
          client={client}
          onChange={setValue}
          onSave={() => {}}
          onCancel={() => {}}
        />
      );
    }
    render(<Editor />);
    const input = await screen.findByRole('textbox', { name: 'endpoint *' });
    await userEvent.setup().type(input, '/orders');
    const tile = latest.sections[0].tiles[0];
    expect(latest.datasets[tile.dataset].source.parameters.values.endpoint).toBe('/orders');
    expect(latest.datasets.overview.source.parameters.values).toEqual({});
  });
  it.each(['dataset', 'snapshot'])(
    'preserves a %s source when changing visualization',
    async (type) => {
      const source =
        type === 'dataset'
          ? { type, parameters: { dataset_id: 'usage', values: { month: '2026-11' } } }
          : { type, parameters: { snapshot_id: 's1', output: 'usage' } };
      const draft = structuredClone(definition);
      draft.datasets.overview = { source };
      const scoped = {
        ...catalog,
        savedDatasets: { usage: { fields: [{ name: 'requests', type: 'number' }] } },
        savedSnapshots: {
          s1: { tables: { usage: { fields: [{ name: 'requests', type: 'number' }] } } }
        }
      };
      draft.sections[0].tiles[0].bindings = { value: 'requests' };
      const onChange = vi.fn();
      const client = {
        analytics: {
          list: async () =>
            Object.values(scoped.savedDatasets).map((item) => ({ ...item, id: 'usage' })),
          listSnapshots: async () => [{ id: 's1', ...scoped.savedSnapshots.s1 }]
        },
        dashboards: { query: async () => ({ rows: [] }) }
      };
      render(
        <DashboardEditor
          definition={draft}
          catalog={scoped}
          client={client}
          onChange={onChange}
          onSave={() => {}}
          onCancel={() => {}}
        />
      );
      await waitFor(() => expect(client.analytics.list).toBeDefined());
      const settings = screen.getByRole('complementary', { name: 'Selected tile settings' });
      await userEvent.setup().click(within(settings).getByRole('button', { name: 'Table' }));
      const next = onChange.mock.calls.at(-1)[0];
      const tile = next.sections[0].tiles[0];
      expect(tile.type).toBe('table');
      expect(tile.dataset).toBe('overview');
      expect(next.datasets.overview.source).toEqual(source);
    }
  );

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
