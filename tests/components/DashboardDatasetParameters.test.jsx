import React, { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DashboardEditor from '../../src/components/dashboards/builder/DashboardEditor.jsx';
import catalog from '../fixtures/dashboard/catalog.json';

describe('Dashboard dataset parameters', () => {
  it('persists typed values and isolates tiles sharing a dataset', async () => {
    const saved = {
      id: 'd1',
      name: 'Endpoint usage',
      fields: [{ name: 'requests', type: 'number' }],
      parameters: { endpoint: { type: 'string', required: true }, limit: { type: 'number' } }
    };
    const definition = {
      schema_version: 1,
      name: 'Usage',
      filters: { range: 'last_7_days' },
      datasets: {
        live: { source: { type: 'dataset', parameters: { dataset_id: 'd1', values: {} } } }
      },
      sections: [
        {
          id: 'section',
          title: 'Usage',
          columns: 2,
          tiles: ['a', 'b'].map((id) => ({
            id,
            title: id,
            type: 'metric',
            dataset: 'live',
            bindings: { value: 'requests' }
          }))
        }
      ]
    };
    const client = {
      analytics: { list: async () => [saved], listSnapshots: async () => [] },
      dashboards: { query: async () => ({ rows: [{ requests: 42 }], columns: {} }) }
    };
    const changed = vi.fn();
    function Editor() {
      const [draft, setDraft] = useState(definition);
      return (
        <DashboardEditor
          definition={draft}
          catalog={catalog}
          client={client}
          onChange={(next) => {
            changed(next);
            setDraft(next);
          }}
          onSave={() => {}}
          onCancel={() => {}}
        />
      );
    }
    render(<Editor />);
    const endpoint = await screen.findByLabelText('endpoint *');
    fireEvent.change(endpoint, { target: { value: '/orders' } });
    fireEvent.change(screen.getByLabelText('limit'), { target: { value: '25' } });
    await waitFor(() => expect(changed).toHaveBeenCalled());
    const next = changed.mock.lastCall[0];
    const [first, second] = next.sections[0].tiles;
    expect(first.dataset).not.toBe(second.dataset);
    expect(next.datasets[first.dataset].source.parameters.values).toEqual({
      endpoint: '/orders',
      limit: 25
    });
    expect(next.datasets[second.dataset].source.parameters.values).toEqual({});
  });
});
