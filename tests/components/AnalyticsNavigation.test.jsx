import React, { useState } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import AnalyticsApp from '../../src/components/analytics/AnalyticsApp.jsx';
import AnalyticsPipelines from '../../src/components/analytics/AnalyticsPipelines.jsx';
import { TileContent } from '../../src/components/dashboards/builder/InspectrDashboardRenderer.jsx';
import { ParameterValues } from '../../src/components/analytics/AnalyticsWorkspace.jsx';

const analytics = {
  list: async () => [],
  listPipelines: async () => [],
  listRuns: async () => [],
  getPipeline: async () => ({
    id: 'p', name: 'Usage', revision: 1, parameters: {},
    steps: [{ id: 'usage', type: 'dataset', dataset_id: 'd' }],
    outputs: [{ step: 'usage', name: 'usage' }]
  })
};

vi.mock('../../src/context/InspectrContext.jsx', () => ({
  useInspectr: () => ({ client: { analytics } })
}));

it('returns from a new dataset to the library using the Datasets tab', async () => {
  render(<AnalyticsApp route={{ operationId: 'datasets' }} onRouteChange={() => {}} />);
  fireEvent.click(await screen.findByRole('button', { name: 'New dataset' }));
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Draft' } });
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
  fireEvent.click(screen.getByRole('link', { name: 'Datasets' }));
  expect(confirm).toHaveBeenCalledWith('Discard unsaved changes?');
  expect(await screen.findByRole('button', { name: 'New dataset' })).toBeVisible();
  confirm.mockRestore();
});

it('does not ask to discard when duplicating a saved pipeline', async () => {
  function Example() {
    const [id, setId] = useState('p');
    return <AnalyticsPipelines client={{ analytics }} selectedId={id} onSelect={setId} />;
  }
  render(<Example />);
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  fireEvent.click(await screen.findByRole('button', { name: 'Duplicate pipeline' }));
  expect(screen.getByLabelText('Pipeline name')).toHaveValue('Usage copy');
  expect(confirm).not.toHaveBeenCalled();
  confirm.mockRestore();
});

it('shows the required name and validates it locally', async () => {
  render(<AnalyticsPipelines client={{ analytics }} onSelect={() => {}} />);
  fireEvent.click(await screen.findByRole('button', { name: 'New pipeline' }));
  expect(screen.getByLabelText('Pipeline name')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Save pipeline' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Enter a pipeline name');
});

it('shows useful placeholders for missing chart bindings and required parameters', () => {
  const { rerender } = render(<TileContent tile={{ type: 'bar_list', bindings: { value: 'count' } }} result={{ rows: [{ count: 2 }] }} />);
  expect(screen.getByText('Choose a category')).toBeVisible();
  rerender(<ParameterValues label="Parameters" definitions={{ endpoint: { type: 'string', required: true } }} value="{}" onChange={() => {}} />);
  expect(screen.getByPlaceholderText('Required')).toBeVisible();
});

it('returns from a new pipeline to the library using the Pipelines tab', async () => {
  render(<AnalyticsApp route={{ operationId: 'pipelines' }} onRouteChange={() => {}} />);
  fireEvent.click(await screen.findByRole('button', { name: 'New pipeline' }));
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
  fireEvent.click(screen.getByRole('link', { name: 'Pipelines' }));
  expect(await screen.findByRole('button', { name: 'New pipeline' })).toBeVisible();
  expect(confirm).toHaveBeenCalledTimes(1);
  confirm.mockRestore();
});

it('asks once when leaving a draft through a hash-routed tab', async () => {
  window.history.replaceState(null, '', '#analytics/pipelines');
  render(<AnalyticsApp route={{ operationId: 'pipelines' }} />);
  fireEvent.click(await screen.findByRole('button', { name: 'New pipeline' }));
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
  const changed = new Promise((resolve) =>
    window.addEventListener('hashchange', resolve, { once: true })
  );
  fireEvent.click(screen.getByRole('link', { name: 'Datasets' }));
  await changed;
  expect(window.location.hash).toBe('#analytics/datasets');
  expect(confirm).toHaveBeenCalledTimes(1);
  confirm.mockRestore();
  window.history.replaceState(null, '', window.location.pathname);
});
