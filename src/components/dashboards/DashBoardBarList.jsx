import React, { useState } from 'react';
import { BarList } from '../ui/bar-list';
import { Button } from '../ui/button';
import StatisticsPanel from './StatisticsPanel.jsx';
import { formatMetric } from './StatisticsMetrics.jsx';

export default function DashBoardBarList({ title, data, toggleable = true, metric = 'count' }) {
  const [extended, setExtended] = useState(true);
  const rows = Array.isArray(data) ? data : [];
  const available = rows.filter((item) => metric !== 'p95' || item.p95_response_time != null);
  const shown = toggleable && !extended ? available.slice(0, 5) : available;
  const transformed = shown.map((item) => ({
    name: item.path,
    value: metric === 'p95' ? item.p95_response_time : item.count
  }));
  return (
    <StatisticsPanel
      title={title}
      controls={
        <span className="statistics-caption">{metric === 'p95' ? 'P95 · ms' : 'Requests'}</span>
      }
    >
      {transformed.length ? (
        <BarList
          data={transformed}
          sort={metric !== 'p95'}
          valueFormatter={(value) => `${formatMetric(value)}${metric === 'p95' ? ' ms' : ''}`}
        />
      ) : (
        <p className="statistics-state">
          {rows.length ? 'Latency metrics unavailable' : 'No endpoints in this range'}
        </p>
      )}
      {available.length < rows.length && (
        <p className="statistics-caption">
          {rows.length - available.length} endpoints without latency metrics
        </p>
      )}
      {toggleable && available.length > 5 && (
        <Button type="button" variant="ghost" size="sm" onClick={() => setExtended(!extended)}>
          {extended ? 'Show less' : 'Show more'}
        </Button>
      )}
    </StatisticsPanel>
  );
}
