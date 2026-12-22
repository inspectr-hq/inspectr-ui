import React from 'react';
import AnalyticsWorkflowGuide from '../src/components/analytics/AnalyticsWorkflowGuide.jsx';

export default { title: 'Analytics/Workflow guide', component: AnalyticsWorkflowGuide };

export const MonthlyApiUsage = {
  args: {
    onNavigate: () => {},
    client: {
      analytics: {
        create: async () => ({ id: 'example-dataset' }),
        createPipeline: async () => ({ id: 'example-pipeline' }),
        runPipeline: async () => ({ id: 'example-run', status: 'succeeded', snapshot_id: 'example-snapshot' })
      },
      dashboards: { create: async () => ({ id: 'example-dashboard' }) }
    }
  }
};
