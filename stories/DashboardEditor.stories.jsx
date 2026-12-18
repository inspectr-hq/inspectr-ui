import React, { useState } from 'react';
import DashboardEditor from '../src/components/dashboards/builder/DashboardEditor.jsx';
import definition from '../tests/fixtures/dashboard/monthly.json';
import catalog from '../tests/fixtures/dashboard/catalog.json';
import '../src/components/dashboards/builder/dashboard-builder.css';

export default { title: 'Dashboards/Builder/Editor', component: DashboardEditor };

export const MonthlyUsage = {
  render: () => {
    const [draft, setDraft] = useState(structuredClone(definition));
    const [message, setMessage] = useState('');
    return (
      <DashboardEditor
        definition={draft}
        catalog={catalog}
        onChange={setDraft}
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
