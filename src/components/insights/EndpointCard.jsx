import React from 'react';
import { LineChart } from '../ui/cartesian-chart';
import { Badge } from '../ui/badge';
import MethodBadge from './MethodBadge.jsx';
import StatusBadge from './StatusBadge.jsx';
import '../../styles/insights.css';

const duration = (value) => (value == null ? 'Unavailable' : `${value} ms`);
const healthMeta = (rate) =>
  rate == null
    ? null
    : rate >= 95
      ? { label: 'Healthy', variant: 'success' }
      : rate >= 80
        ? { label: 'Warning', variant: 'warning' }
        : { label: 'Critical', variant: 'destructive' };

export default function EndpointCard({ endpoint }) {
  const {
    method,
    path,
    host,
    count,
    successRate,
    averageDuration,
    p95Duration,
    chartData = [],
    latestStatus,
    seriesLoading,
    seriesError
  } = endpoint;
  const health = healthMeta(successRate);
  return (
    <section className="insights-endpoint" aria-label={`${method} ${path}`}>
      <header className="insights-endpoint-header">
        <div className="insights-endpoint-identity">
          <MethodBadge method={method} />
          <h2>{path}</h2>
          {host && <span className="insights-host">{host}</span>}
        </div>
        <div className="insights-endpoint-count">
          <span>{count == null ? 'Unavailable' : count.toLocaleString()} requests</span>
          <StatusBadge status={latestStatus} />
        </div>
      </header>
      <div className="insights-endpoint-body">
        <div className="insights-endpoint-chart">
          <div className="insights-chart-key">
            <span>Response time</span>
            <span>Baseline</span>
            {seriesLoading && chartData.length > 0 && <span>Updating…</span>}
          </div>
          {seriesError && (
            <p className="insights-inline-error" role="status">
              Could not refresh series{chartData.length ? '; showing the previous data' : ''}
            </p>
          )}
          {chartData.length ? (
            <LineChart
              data={chartData}
              index="time"
              categories={['duration', 'baseline']}
              colors={['var(--ui-chart-1)', 'var(--ui-muted-foreground)']}
              showYAxis={false}
              showLegend={false}
              valueFormatter={(value) => `${value} ms`}
              className="h-32"
            />
          ) : (
            <div className="insights-series-state" role="status">
              {seriesLoading
                ? 'Loading series…'
                : seriesError
                  ? 'Series unavailable'
                  : 'No recent series data'}
            </div>
          )}
        </div>
        <dl className="insights-endpoint-metrics">
          <div>
            <dt>Success rate</dt>
            <dd>
              {successRate == null ? 'Unavailable' : `${successRate}%`}
              {health && <Badge variant={health.variant}>{health.label}</Badge>}
            </dd>
          </div>
          <div>
            <dt>Avg duration</dt>
            <dd>{duration(averageDuration)}</dd>
          </div>
          <div>
            <dt>p95 duration</dt>
            <dd>{duration(p95Duration)}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
