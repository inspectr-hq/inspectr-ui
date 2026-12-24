import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AnalyticsDatasets } from '../../src/components/analytics/AnalyticsApp.jsx';

vi.mock('../../src/components/payload/MonacoViewer.jsx', () => ({
  default: ({ value, onChange, options }) => (
    <textarea
      aria-label={options.ariaLabel}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}));

describe('Analytics datasets', () => {
  it('shows dataset list errors without the empty library message', async () => {
    const analytics = {
      list: async () => {
        throw new Error('Dataset list unavailable');
      }
    };
    render(<AnalyticsDatasets client={{ analytics }} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Dataset list unavailable');
    expect(screen.queryByText('Nothing saved yet')).not.toBeInTheDocument();
  });
  it('opens a dataset directly in its result view and returns to the library on route change', async () => {
    const dataset = {
      id: 'usage',
      name: 'Usage',
      revision: 1,
      definition: { kind: 'statistics', provider: 'statistics.overview' },
      parameters: {}
    };
    const analytics = {
      list: async () => [dataset],
      get: vi.fn().mockResolvedValue(dataset),
      usage: async () => [],
      previewSaved: async () => ({
        result: { fields: [{ name: 'requests', type: 'number' }], rows: [[42]] }
      })
    };
    const { rerender } = render(<AnalyticsDatasets client={{ analytics }} selectedId="usage" />);
    expect(await screen.findByRole('table', { name: 'Result spreadsheet' })).toBeVisible();
    expect(analytics.get).toHaveBeenCalledWith(
      'usage',
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
    rerender(<AnalyticsDatasets client={{ analytics }} />);
    expect(await screen.findByRole('button', { name: 'Usage' })).toBeVisible();
  });

  it('duplicates a dataset into an editable new definition', async () => {
    const dataset = {
      id: 'usage',
      name: 'Usage',
      revision: 2,
      definition: { kind: 'sql', dialect: 'sqlite', sql: 'SELECT path FROM operation_metadata' },
      parameters: { month: { type: 'month' } },
      fields: [{ name: 'path', type: 'string' }]
    };
    const analytics = {
      list: async () => [dataset],
      usage: async () => [],
      previewSaved: async () => ({ result: { fields: dataset.fields, rows: [] } }),
      create: vi
        .fn()
        .mockImplementation(async (request) => ({ ...request, id: 'copy', revision: 1 })),
      update: vi.fn()
    };
    render(<AnalyticsDatasets client={{ analytics }} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Usage' }));
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate dataset' }));
    expect(screen.getByLabelText('Name').value).toBe('Usage copy');
    expect(analytics.create).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Usage revised' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save definition' }));
    await waitFor(() => expect(analytics.create).toHaveBeenCalled());
    expect(analytics.create.mock.calls[0][0]).toMatchObject({
      name: 'Usage revised',
      definition: dataset.definition,
      parameters: dataset.parameters,
      fields: dataset.fields
    });
    expect(analytics.update).not.toHaveBeenCalled();
  });
  it('opens saved datasets in a sortable result view and switches to editing', async () => {
    const dataset = {
      id: 'usage',
      name: 'Usage',
      revision: 1,
      definition: { kind: 'statistics', provider: 'statistics.overview' },
      parameters: {}
    };
    const analytics = {
      list: async () => [dataset],
      usage: async () => [],
      previewSaved: vi.fn().mockResolvedValue({
        result: { fields: [{ name: 'requests', type: 'number' }], rows: [[20], [3]] }
      })
    };
    render(<AnalyticsDatasets client={{ analytics }} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Usage' }));
    expect(await screen.findByRole('table', { name: 'Result spreadsheet' })).toBeVisible();
    expect(analytics.previewSaved).toHaveBeenCalledWith('usage', {});
    fireEvent.click(screen.getByRole('button', { name: /requests/ }));
    expect(screen.getAllByRole('row')[1]).toHaveTextContent('3');
    expect(screen.getByRole('button', { name: 'Take snapshot now' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Edit definition' }));
    expect(screen.getByText('Query configuration')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Run preview' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Save definition' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Take snapshot now' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(await screen.findByRole('table', { name: 'Result spreadsheet' })).toBeVisible();
  });

  it('shows the discovered operation metadata schema beside the custom query', async () => {
    const user = userEvent.setup();
    const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const analytics = {
      list: async () => [],
      discover: vi.fn().mockResolvedValue({
        operation_metadata: [
          { name: 'path', type: 'string' },
          { name: 'duration_ms', type: 'number', unit: 'ms' },
          { name: 'mcp_tool_name', type: 'string' },
          { name: 'total_tokens', type: 'number', unit: 'tokens' },
          { name: 'future_field', type: 'string' }
        ]
      })
    };
    render(<AnalyticsDatasets client={{ analytics }} />);
    fireEvent.click(screen.getByRole('button', { name: 'New dataset' }));
    fireEvent.click(screen.getByRole('radio', { name: /Custom Query/ }));
    expect(await screen.findByText('operation_metadata')).toBeVisible();
    expect(screen.getByText('duration_ms')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Insert column name mcp_tool_name' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Insert column name total_tokens' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Insert column name future_field' })).toBeVisible();
    expect(screen.getAllByText('number')).toHaveLength(2);
    expect(analytics.discover).toHaveBeenCalledOnce();
    await user.click(screen.getByRole('button', { name: 'Copy table name operation_metadata' }));
    expect(copy).toHaveBeenCalledWith('operation_metadata');
    await user.click(screen.getByRole('button', { name: 'Copy column name duration_ms' }));
    expect(copy).toHaveBeenCalledWith('duration_ms');
    const search = screen.getByRole('searchbox', { name: 'Search columns' });
    await user.type(search, 'tokens');
    expect(screen.getByRole('button', { name: 'Insert column name total_tokens' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Insert column name mcp_tool_name' })).toBeNull();
    await user.clear(search);
    await user.type(search, 'no_such_column');
    expect(screen.getByText('No matching columns.')).toBeVisible();
    await user.clear(search);
    expect(screen.getByRole('button', { name: 'Insert column name mcp_tool_name' })).toBeVisible();
  });

  it('keeps the query editor usable when table discovery fails', async () => {
    const analytics = {
      list: async () => [],
      discover: vi.fn().mockRejectedValue(new Error('Unavailable'))
    };
    render(<AnalyticsDatasets client={{ analytics }} />);
    fireEvent.click(screen.getByRole('button', { name: 'New dataset' }));
    fireEvent.click(screen.getByRole('radio', { name: /Custom Query/ }));
    expect(await screen.findByText('Could not load available tables.')).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'SQL query' })).toBeVisible();
  });

  it('passes source settings to previews and saves, and validates ranking limits', async () => {
    const analytics = {
      list: async () => [],
      preview: vi.fn().mockResolvedValue({ result: { fields: [], rows: [] } }),
      create: vi
        .fn()
        .mockImplementation(async (request) => ({ ...request, id: 'ranked', revision: 1 }))
    };
    render(<AnalyticsDatasets client={{ analytics }} />);
    fireEvent.click(screen.getByRole('button', { name: 'New dataset' }));
    expect(screen.queryByText('Source settings')).toBeNull();
    fireEvent.click(screen.getByRole('radio', { name: /Requests over time/ }));
    fireEvent.change(screen.getByLabelText('Interval'), { target: { value: 'week' } });
    fireEvent.click(screen.getByRole('button', { name: 'Run preview' }));
    await waitFor(() =>
      expect(analytics.preview).toHaveBeenCalledWith(
        expect.objectContaining({
          definition: expect.objectContaining({ source_parameters: { interval: 'week' } })
        }),
        {}
      )
    );
    fireEvent.click(screen.getByRole('radio', { name: /Ranked requests/ }));
    fireEvent.change(screen.getByLabelText('Dimension'), { target: { value: 'method' } });
    fireEvent.change(screen.getByLabelText(/Result limit/), { target: { value: '201' } });
    expect(screen.getByRole('button', { name: 'Run preview' }).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Save definition' }).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText(/Result limit/), { target: { value: '10' } });
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Methods' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save definition' }));
    await waitFor(() =>
      expect(analytics.create).toHaveBeenCalledWith(
        expect.objectContaining({
          definition: expect.objectContaining({
            source_parameters: { dimension: 'method', limit: 10 }
          })
        })
      )
    );
  });

  it('edits advanced JSON with Monaco while retaining typed parameter controls', async () => {
    const user = userEvent.setup();
    render(<AnalyticsDatasets client={{ analytics: { list: async () => [] } }} />);
    await user.click(screen.getByRole('button', { name: 'New dataset' }));
    await user.click(screen.getByRole('button', { name: 'Edit parameter definitions as JSON' }));
    const definitions = await screen.findByRole('textbox', {
      name: 'Parameter definitions (JSON)'
    });
    fireEvent.change(definitions, {
      target: { value: '{"month":{"type":"month","default":"last_calendar_month"}}' }
    });
    const write = vi.spyOn(navigator.clipboard, 'writeText');
    await user.click(screen.getByRole('button', { name: 'Copy Parameter definitions (JSON)' }));
    expect(write).toHaveBeenCalledWith(
      '{"month":{"type":"month","default":"last_calendar_month"}}'
    );
    await user.click(screen.getByRole('button', { name: 'Edit parameter definitions as form' }));
    expect(screen.getByLabelText('Parameter name').value).toBe('month');
    await user.click(screen.getByRole('button', { name: 'Edit preview parameters as JSON' }));
    expect(await screen.findByRole('textbox', { name: 'Preview parameters (JSON)' })).toBeTruthy();
    await user.click(screen.getByText('Advanced output schema'));
    expect(
      await screen.findByRole('textbox', { name: 'Output schema (JSON, optional)' })
    ).toBeTruthy();
  });

  it('keeps invalid parameter JSON in the editor until it can be shown as a form', async () => {
    const user = userEvent.setup();
    render(<AnalyticsDatasets client={{ analytics: { list: async () => [] } }} />);
    await user.click(screen.getByRole('button', { name: 'New dataset' }));
    await user.click(screen.getByRole('button', { name: 'Edit parameter definitions as JSON' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Parameter definitions (JSON)' }), {
      target: { value: '{"month":null}' }
    });
    expect(
      screen.getByRole('button', { name: 'Edit parameter definitions as form' }).disabled
    ).toBe(true);
    expect(screen.getByRole('alert')).toBeTruthy();
  });

  it('previews a new definition without saving it', async () => {
    const analytics = {
      list: vi.fn().mockResolvedValue([]),
      preview: vi.fn().mockResolvedValue({
        result: { fields: [{ name: 'requests', type: 'number' }], rows: [[42]] },
        truncated: false
      }),
      create: vi.fn()
    };
    render(<AnalyticsDatasets client={{ analytics }} />);
    fireEvent.click(screen.getByRole('button', { name: 'New dataset' }));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Usage' } });
    fireEvent.click(screen.getByRole('button', { name: 'Run preview' }));
    await screen.findByText('42');
    expect(analytics.preview).toHaveBeenCalledOnce();
    expect(analytics.create).not.toHaveBeenCalled();
  });

  it('filters the library and opens the guided parameter editor', async () => {
    const analytics = {
      list: async () => [
        {
          id: 'a',
          name: 'Usage',
          revision: 1,
          definition: { kind: 'statistics', provider: 'statistics.overview' },
          parameters: {}
        },
        {
          id: 'b',
          name: 'Latency',
          revision: 1,
          definition: { kind: 'sql', dialect: 'sqlite', sql: 'SELECT 1' },
          parameters: {}
        }
      ],
      usage: async () => []
    };
    render(<AnalyticsDatasets client={{ analytics }} />);
    await screen.findByRole('button', { name: 'Usage' });
    fireEvent.change(screen.getByRole('textbox', { name: 'Search datasets' }), {
      target: { value: 'latency' }
    });
    expect(screen.queryByRole('button', { name: 'Usage' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Latency' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit definition' }));
    fireEvent.click(screen.getByRole('radio', { name: /Built-in statistics/ }));
    expect(screen.getByRole('group', { name: 'Statistics source' })).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: /Requests over time/ }));
    expect(screen.getByRole('radio', { name: /Requests over time/ }).checked).toBe(true);
    fireEvent.click(screen.getByRole('radio', { name: /Custom Query/ }));
    expect(screen.getByRole('textbox', { name: 'SQL query' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add parameter' }));
    expect(screen.getByLabelText('Parameter name').value).toBe('parameter_1');
    fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'boolean' } });
    expect(screen.getByLabelText('Default').tagName).toBe('SELECT');
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: 'All datasets' }));
    expect(screen.getByRole('textbox', { name: 'SQL query' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'All datasets' }));
    expect(screen.getByRole('textbox', { name: 'Search datasets' })).toBeTruthy();
    confirm.mockRestore();
  });

  it('shows an error for an unavailable dataset link', async () => {
    const analytics = {
      list: async () => [],
      get: async () => {
        throw new Error('Dataset not found');
      }
    };
    render(<AnalyticsDatasets client={{ analytics }} selectedId="missing" />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Dataset not found');
    expect(screen.queryByText('Nothing saved yet')).not.toBeInTheDocument();
  });

  it('runs the current SQL from the editor and displays its results', async () => {
    const analytics = {
      list: async () => [],
      preview: vi.fn().mockResolvedValue({
        result: { fields: [{ name: 'requests', type: 'number' }], rows: [[42]] },
        truncated: false
      })
    };
    render(<AnalyticsDatasets client={{ analytics }} />);
    fireEvent.click(screen.getByRole('button', { name: 'New dataset' }));
    fireEvent.click(screen.getByRole('radio', { name: /Custom Query/ }));
    const sql = screen.getByRole('textbox', { name: 'SQL query' });
    fireEvent.change(sql, { target: { value: 'SELECT 42 AS requests' } });
    fireEvent.click(screen.getByRole('button', { name: 'Run preview' }));
    await screen.findByText('42');
    expect(analytics.preview).toHaveBeenCalledWith(
      expect.objectContaining({
        definition: expect.objectContaining({ sql: 'SELECT 42 AS requests' })
      }),
      {}
    );
    fireEvent.change(sql, { target: { value: '' } });
    expect(screen.getByRole('button', { name: 'Run preview' }).disabled).toBe(true);
    expect(screen.queryByText('42')).toBeNull();
    expect(screen.getByText(/Run the preview again/)).toBeVisible();
  });

  it('shows SQL errors in the Messages tab', async () => {
    const analytics = {
      list: async () => [],
      preview: vi.fn().mockRejectedValue(new Error('Invalid SQL'))
    };
    render(<AnalyticsDatasets client={{ analytics }} />);
    fireEvent.click(screen.getByRole('button', { name: 'New dataset' }));
    fireEvent.click(screen.getByRole('radio', { name: /Custom Query/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Run preview' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid SQL');
    expect(screen.getByRole('tab', { name: 'Messages' }).getAttribute('aria-selected')).toBe(
      'true'
    );
  });

  it('shows the preview schema and execution messages in separate tabs', async () => {
    const user = userEvent.setup();
    const analytics = {
      list: async () => [],
      preview: vi.fn().mockResolvedValue({
        result: { fields: [{ name: 'requests', type: 'number', nullable: false }], rows: [[42]] },
        truncated: true
      })
    };
    render(<AnalyticsDatasets client={{ analytics }} />);
    await user.click(screen.getByRole('button', { name: 'New dataset' }));
    await user.click(screen.getByRole('button', { name: 'Run preview' }));
    await screen.findByText('42');
    expect(screen.getByText('Preview limited')).toBeTruthy();
    await user.click(screen.getByRole('tab', { name: 'Schema' }));
    expect(screen.getByRole('columnheader', { name: 'Nullable' })).toBeVisible();
    expect(screen.getByRole('cell', { name: 'requests' })).toBeVisible();
    expect(
      screen
        .getByRole('cell', { name: 'number' })
        .querySelector('[data-slot="badge"][data-variant="outline"]')
    ).toBeTruthy();
    await user.click(screen.getByRole('tab', { name: 'Messages' }));
    expect(screen.getByText('Preview completed with a limited result sample.')).toBeVisible();
    expect(screen.getByText('Preview completed')).toBeVisible();
    expect(screen.getByText('Rows shown')).toBeVisible();
    expect(screen.getByText('Fields')).toBeVisible();
    expect(screen.getByText('The preview contains a limited sample of the result.')).toBeVisible();
    await user.click(screen.getByRole('tab', { name: 'Results' }));
    expect(screen.getByText('42')).toBeVisible();
  });

  it('shows dashboard references for saved datasets', async () => {
    const analytics = {
      list: async () => [
        {
          id: 'a',
          name: 'Usage',
          revision: 1,
          definition: { kind: 'statistics', provider: 'statistics.overview' },
          parameters: {},
          fields: []
        }
      ],
      usage: async () => [
        { dashboard_id: 'd', name: 'Monthly dashboard' },
        { pipeline_id: 'p', name: 'Usage pipeline' }
      ]
    };
    render(<AnalyticsDatasets client={{ analytics }} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Usage' }));
    await waitFor(() => expect(screen.getByText('Monthly dashboard')).toBeTruthy());
    const dashboard = screen.getByRole('link', { name: /Monthly dashboard/ });
    const pipeline = screen.getByRole('link', { name: /Usage pipeline/ });
    expect(dashboard.getAttribute('href')).toBe('#dashboards/d');
    expect(pipeline.getAttribute('href')).toBe('#analytics/pipelines/p');
    expect(dashboard.firstElementChild.tagName.toLowerCase()).toBe('svg');
    expect(pipeline.firstElementChild.tagName.toLowerCase()).toBe('svg');
    expect(screen.getByRole('button', { name: 'Delete Dataset' }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Edit definition' }));
    const sidebar = within(screen.getByRole('complementary', { name: 'Dataset settings' }));
    expect(sidebar.getByRole('link', { name: /Monthly dashboard/ })).toHaveAttribute(
      'href',
      '#dashboards/d'
    );
    expect(sidebar.getByRole('link', { name: /Usage pipeline/ })).toHaveAttribute(
      'href',
      '#analytics/pipelines/p'
    );
  });
});
