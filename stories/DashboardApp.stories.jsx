import React from 'react';
import InspectrDashboardsApp from '../src/components/dashboards/builder/InspectrDashboardsApp.jsx';
import InspectrContext from '../src/context/InspectrContext.jsx';
import { InspectrTheme } from '../src/components/ui/theme.jsx';
import { createDashboardClient } from './fixtures/dashboardFixtures.js';
import '../src/components/dashboards/builder/dashboard-builder.css';

export default {
  // Explicit id: the default would collide with the Statistics story's legacy id
  // ('apps-dashboard-dashboardapp') that the visual baseline still references.
  id: 'apps-dashboard-dashboardsapp',
  title: 'Apps/Dashboard/DashboardApp',
  component: InspectrDashboardsApp
};

const DashboardStory = ({ route = {}, theme = 'system', ...options }) => {
  const client = React.useMemo(
    () => createDashboardClient(options),
    [options.mode, options.delay, options.snapshotBindings]
  );
  return (
    <InspectrContext.Provider value={{ client }}>
      <InspectrTheme theme={theme} className="min-h-screen bg-background">
        <InspectrDashboardsApp route={route} />
      </InspectrTheme>
    </InspectrContext.Provider>
  );
};

export const List = () => <DashboardStory mode="populated" />;
export const DarkList = () => <DashboardStory mode="populated" theme="dark" />;
export const DarkDetail = () => (
  <DashboardStory mode="populated" theme="dark" snapshotBindings route={{ operationId: 'monthly' }} />
);
export const Empty = () => <DashboardStory mode="empty" />;
export const Error = () => <DashboardStory mode="error" />;
export const Detail = () => (
  <DashboardStory mode="populated" snapshotBindings route={{ operationId: 'monthly' }} />
);
export const DetailLoading = () => (
  <DashboardStory mode="populated" delay={30000} route={{ operationId: 'monthly' }} />
);
