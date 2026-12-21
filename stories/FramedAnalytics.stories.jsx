import React from 'react';
import { within } from '@testing-library/dom';
import { WorkspaceScenario } from './Workspace.stories.jsx';

export default {
  title: 'Apps/Framed/Analytics',
  parameters: { layout: 'fullscreen' }
};

const renderWorkspace = (initialView) => (
  <WorkspaceScenario
    mode="populated"
    initialModule="analytics"
    initialView={initialView}
    connectionStatus="connected"
    analyticsDashboard
  />
);

const story = (view, prepare) => ({
  render: () => renderWorkspace(view),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await prepare(canvas);
    canvasElement.dataset.documentationReady = 'true';
  }
});

const openDataset = async (canvas) => {
  (await canvas.findByRole('button', { name: /Endpoint performance/ })).click();
  await canvas.findByRole('heading', { name: 'Endpoint performance' });
};

export const DatasetLibrary = story('analytics/datasets', (canvas) =>
  canvas.findByRole('button', { name: /Endpoint performance/ })
);
export const DatasetView = story('analytics/datasets', openDataset);
export const DatasetBuilder = story('analytics/datasets', async (canvas) => {
  await openDataset(canvas);
  (await canvas.findByRole('button', { name: 'Edit definition' })).click();
  await canvas.findByText('Query configuration');
});
export const SnapshotLibrary = story('analytics/snapshots', (canvas) =>
  canvas.findByRole('button', { name: /Monthly API usage/i })
);
export const SnapshotView = story('analytics/snapshots/monthly-usage', (canvas) =>
  canvas.findByRole('table', { name: 'Result spreadsheet' })
);
export const SnapshotQuery = story('analytics/snapshots/monthly-usage', async (canvas) => {
  (await canvas.findByRole('button', { name: 'Query', exact: true })).click();
  await canvas.findByRole('region', { name: 'Query snapshot' });
});
export const PipelineLibrary = story('analytics/pipelines', (canvas) =>
  canvas.findByRole('button', { name: /Monthly API usage/i })
);
export const PipelineEditor = story('analytics/pipelines/monthly', (canvas) =>
  canvas.findByText('Workflow canvas')
);
