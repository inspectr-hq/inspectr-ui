import React from 'react';
import { within } from '@testing-library/dom';
import { WorkspaceScenario } from './Workspace.stories.jsx';
import { websiteMcpToolsTrace } from './fixtures/websiteMcpTrace.js';

export default {
  title: 'Apps/Framed',
  parameters: { layout: 'fullscreen' }
};

// Use the real workspace shell so navigation and connection controls match the app.
const ConnectedWorkspace = (props) => (
  <WorkspaceScenario {...props} connectionStatus="connected" analyticsDashboard />
);

export const Statistics = () => <ConnectedWorkspace mode="populated" initialModule="statistics" />;
export const DashboardList = () => (
  <ConnectedWorkspace mode="populated" initialModule="dashboards" initialView="dashboards" />
);
export const DashboardDetail = () => (
  <ConnectedWorkspace
    mode="populated"
    initialModule="dashboards"
    initialView="dashboards/monthly"
  />
);
export const DashboardEditor = {
  render: () => (
    <ConnectedWorkspace
      mode="populated"
      initialModule="dashboards"
      initialView="dashboards/monthly"
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    (await canvas.findByRole('button', { name: 'Edit', exact: true })).click();
    await canvas.findByRole('main', { name: 'Dashboard canvas' });
    canvasElement.dataset.documentationReady = 'true';
  }
};
export const History = () => <ConnectedWorkspace mode="reference" />;
export const HistoryMcp = () => <ConnectedWorkspace mode="mcp" initialTab="mcp" />;
export const Insights = () => <ConnectedWorkspace mode="populated" initialModule="insights" />;
export const Rules = () => <ConnectedWorkspace mode="populated" initialModule="rules" />;
export const Usage = () => <ConnectedWorkspace mode="populated" initialModule="usage" />;
export const Settings = () => <ConnectedWorkspace mode="populated" initialModule="settings" />;
export const Tracing = () => (
  <ConnectedWorkspace
    mode="populated"
    initialModule="traces"
    initialView="traces/trace-checkout-batch-01"
  />
);

export const TraceTimeline = () => (
  <ConnectedWorkspace
    mode="website-mcp-trace"
    initialModule="traces"
    initialView={`traces/${websiteMcpToolsTrace.trace.trace_id}/${websiteMcpToolsTrace.selectedOperationId}`}
  />
);
