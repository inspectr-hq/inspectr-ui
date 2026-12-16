import React from 'react';
import DashBoardMcpBarList from '../src/components/dashboards/DashBoardMcpBarList.jsx';
import DashBoardBarList from '../src/components/dashboards/DashBoardBarList.jsx';
import { InspectrTheme } from '../src/components/ui/theme.jsx';

export default {
  title: 'Components/Dashboard/Compact breakdowns',
  parameters: { layout: 'fullscreen' }
};

const methods = [
  { name: 'tools/call', count: 532, totalTokens: 310512 },
  { name: 'resources/read', count: 148, totalTokens: 86352 },
  { name: 'prompts/get', count: 88, totalTokens: 51456 }
];

const CompactBreakdowns = ({ theme }) => (
  <InspectrTheme theme={theme} className="min-h-screen bg-background p-4">
    <div className="grid max-w-5xl grid-cols-2 gap-4 max-[700px]:grid-cols-1">
      <DashBoardMcpBarList title="By method" items={methods} />
      <DashBoardBarList
        title="Top endpoints"
        toggleable={false}
        data={[
          { path: '/v1/checkouts', count: 532 },
          { path: '/v1/inventory', count: 148 },
          { path: '/v1/organizations/acme/projects/checkout/deliveries', count: 88 }
        ]}
      />
      <DashBoardMcpBarList
        title="Zero and unavailable tokens"
        items={[
          { name: 'initialize', count: 18, totalTokens: 0 },
          { name: 'notifications/initialized', count: 12 }
        ]}
      />
      <DashBoardMcpBarList title="Empty breakdown" items={[]} />
    </div>
  </InspectrTheme>
);

export const Light = () => <CompactBreakdowns theme="light" />;
export const Dark = () => <CompactBreakdowns theme="dark" />;
