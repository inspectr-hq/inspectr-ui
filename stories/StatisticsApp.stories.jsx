import React from 'react';
import StatisticsApp from '../src/components/StatisticsApp';
import InspectrContext from '../src/context/InspectrContext.jsx';
import { createStatisticsClient } from './fixtures/statisticsFixtures.js';
import { createDashboardClient } from './fixtures/inspectrFixtures.js';

export default {
  id: 'apps-dashboard-dashboardapp',
  title: 'Apps/Statistics/StatisticsApp',
  component: StatisticsApp
};

const DashboardStory = ({ mode, delay = 0, view = 'overview', frozenData = false }) => {
  const client = React.useMemo(
    () => (frozenData ? createDashboardClient : createStatisticsClient)({ mode, delay }),
    [mode, delay, frozenData]
  );
  const route = React.useMemo(() => ({ params: { view } }), [view]);
  return (
    <InspectrContext.Provider value={{ client }}>
      <div className="min-h-screen bg-background">
        <StatisticsApp route={route} />
      </div>
    </InspectrContext.Provider>
  );
};

export const Populated = () => <DashboardStory mode="populated" />;
export const Empty = () => <DashboardStory mode="empty" />;
export const Loading = () => <DashboardStory mode="populated" delay={30000} />;
export const Error = () => <DashboardStory mode="error" />;

export const Compare = () => <DashboardStory mode="populated" view="compare" />;
export const ZeroMetrics = () => <DashboardStory mode="zero" />;
export const MissingMetrics = () => <DashboardStory mode="missing-metrics" />;
export const RecoverableError = () => <DashboardStory mode="recoverable-error" />;
export const McpError = () => <DashboardStory mode="mcp-error" />;
export const ComparisonError = () => <DashboardStory mode="comparison-error" view="compare" />;
export const ClearError = () => <DashboardStory mode="clear-error" />;
export const FrozenDataComparison = () => <DashboardStory mode="populated" frozenData />;
