import React, { useMemo, useState } from 'react';
import InspectrEmbeddedApp from '../src/components/InspectrEmbeddedApp.jsx';
import InspectrContext from '../src/context/InspectrContext.jsx';
import { createAnalyticsStoryClient } from './fixtures/analyticsFixtures.js';

export default { title: 'Apps/Embedded Analytics', parameters: { layout: 'fullscreen' } };

function EmbeddedAnalytics({ initialRoute }) {
  const client = useMemo(() => ({ analytics: createAnalyticsStoryClient() }), []);
  const [route, setRoute] = useState(initialRoute);
  return (
    <InspectrContext.Provider value={{ client }}>
      <InspectrEmbeddedApp
        moduleOrder={['analytics']}
        defaultModule="analytics"
        moduleProps={{ analytics: { route, onRouteChange: setRoute } }}
      />
    </InspectrContext.Provider>
  );
}

export const Datasets = { render: () => <EmbeddedAnalytics initialRoute={{ slug: 'analytics' }} /> };
export const Pipelines = {
  render: () => <EmbeddedAnalytics initialRoute={{ slug: 'analytics', operationId: 'pipelines' }} />
};
export const Snapshot = {
  render: () => (
    <EmbeddedAnalytics
      initialRoute={{ slug: 'analytics', operationId: 'snapshots', subTab: 'monthly-usage' }}
    />
  )
};
