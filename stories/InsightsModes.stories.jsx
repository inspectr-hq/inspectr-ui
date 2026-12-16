import React from 'react';
import EndpointMode from '../src/components/insights/EndpointMode.jsx';
import EmptyState from '../src/components/insights/EmptyState.jsx';
import ListMode from '../src/components/insights/ListMode.jsx';
import OperationCard from '../src/components/insights/OperationCard.jsx';
import TimelineMode from '../src/components/insights/TimelineMode.jsx';
import { analyticsSummary, analyticsSeries } from './fixtures/inspectrFixtures.js';
import { createInsightsFixture } from './fixtures/insightsFixtures.js';
import { endpointKey, normalizeOperation } from '../src/components/insights/insightsUtils.js';

const operations = createInsightsFixture()
  .operations.slice(0, 8)
  .map((op) => normalizeOperation({ id: op.id, time: op.request.timestamp, raw: { data: op } }));
const endpoints = analyticsSummary.summaries.map((endpoint) => ({
  ...endpoint,
  key: endpointKey(endpoint.method, endpoint.path),
  chartData: analyticsSeries.series.map((point) => ({
    time: point.ts,
    duration: point.duration,
    baseline: endpoint.averageDuration
  })),
  seriesLoading: false,
  seriesError: null
}));

export default {
  title: 'Components/Insights',
  parameters: { layout: 'padded' }
};

export const EndpointOverview = () => (
  <EndpointMode endpoints={endpoints} loading={false} error={null} />
);
export const EndpointLoading = () => <EndpointMode endpoints={[]} loading={true} error={null} />;
export const EndpointError = () => (
  <EndpointMode
    endpoints={[]}
    loading={false}
    error={new Error('Statistics service unavailable')}
  />
);
export const EndpointEmpty = () => <EndpointMode endpoints={[]} loading={false} error={null} />;
export const OperationCards = () => <ListMode operations={operations} />;
export const OperationCardsEmpty = () => <ListMode operations={[]} />;
export const OperationCardDetail = () => <OperationCard operation={operations[0]} />;
export const Timeline = () => <TimelineMode operations={operations} />;
export const SharedEmptyState = () => (
  <EmptyState message="No operations match the current filters." />
);

export const ZeroMetrics = () => (
  <EndpointMode
    endpoints={[
      {
        ...endpoints[0],
        count: 0,
        successRate: null,
        averageDuration: 0,
        p95Duration: 0,
        chartData: []
      }
    ]}
  />
);
export const MissingMetrics = () => (
  <EndpointMode
    endpoints={[
      {
        ...endpoints[0],
        count: null,
        successRate: null,
        averageDuration: null,
        p95Duration: null,
        chartData: []
      }
    ]}
  />
);
export const SeriesRefreshError = () => (
  <EndpointMode endpoints={[{ ...endpoints[0], seriesError: new Error('Refresh unavailable') }]} />
);
