import React, { useState } from 'react';
import DashboardEditor from '../src/components/dashboards/builder/DashboardEditor.jsx';
import InspectrDashboardRenderer from '../src/components/dashboards/builder/InspectrDashboardRenderer.jsx';
import { useDashboardData } from '../src/components/dashboards/builder/useDashboardData.js';
import { createDashboardClient } from './fixtures/dashboardFixtures.js';
import definition from '../tests/fixtures/dashboard/monthly.json';
import catalog from '../tests/fixtures/dashboard/catalog.json';
import '../src/components/dashboards/builder/dashboard-builder.css';

export default { title: 'Dashboards/Builder/Editor', component: DashboardEditor };

function StoryPreview({ definition: draft }) {
  const client = React.useMemo(() => createDashboardClient(), []);
  const datasets = useDashboardData(client, draft, draft.filters);
  return (
    <InspectrDashboardRenderer definition={draft} datasets={datasets} filters={draft.filters} />
  );
}

export const MonthlyUsage = {
  render: () => {
    const [draft, setDraft] = useState(structuredClone(definition));
    const [message, setMessage] = useState('');
    const client = React.useMemo(() => createDashboardClient(), []);
    return (
      <DashboardEditor
        definition={draft}
        client={client}
        catalog={catalog}
        onChange={setDraft}
        preview={<StoryPreview definition={draft} />}
        onSave={() => setMessage('Draft saved in this story.')}
        onCancel={() => {
          setDraft(structuredClone(definition));
          setMessage('');
        }}
        error={message}
      />
    );
  }
};

export const EmptySection = {
  render: () => {
    const [draft, setDraft] = useState({
      ...structuredClone(definition),
      sections: [{ id: 'overview', title: 'Overview', columns: 2, tiles: [] }]
    });
    const client = React.useMemo(() => createDashboardClient(), []);
    return (
      <DashboardEditor
        definition={draft}
        client={client}
        catalog={catalog}
        onChange={setDraft}
        onSave={() => {}}
        onCancel={() => {}}
      />
    );
  }
};

export const TileLayout = {
  render: () => {
    const [draft, setDraft] = useState(() => {
      const next = structuredClone(definition);
      next.sections[0].tiles[0].layout = { width: '2', height: 'regular' };
      next.sections[0].tiles[0].filters = { range: 'last_7_days' };
      return next;
    });
    const client = React.useMemo(() => createDashboardClient(), []);
    return (
      <DashboardEditor
        definition={draft}
        client={client}
        catalog={catalog}
        onChange={setDraft}
        onSave={() => {}}
        onCancel={() => {}}
      />
    );
  }
};

export const TileDisplay = {
  render: () => {
    const [draft, setDraft] = useState(() => {
      const next = structuredClone(definition);
      next.sections[0].tiles[0].display = { compact_numbers: true, show_trend: false };
      next.sections[0].tiles[2].display = { series_color: 'teal', show_legend: false };
      return next;
    });
    const client = React.useMemo(() => createDashboardClient(), []);
    return (
      <DashboardEditor
        definition={draft}
        client={client}
        catalog={catalog}
        onChange={setDraft}
        onSave={() => {}}
        onCancel={() => {}}
      />
    );
  }
};
