import React, { useMemo, useState } from 'react';
import { AreaChart } from '../ui/cartesian-chart';
import { Button } from '../ui/button';
import StatisticsPanel from './StatisticsPanel.jsx';
import { formatMetric } from './StatisticsMetrics.jsx';

const keys = ['p50', 'p90', 'p95', 'p99'];
const colors = { p50: 'blue', p90: 'violet', p95: 'cyan', p99: 'rose' };
export default function DashBoardPercentileChart({ title = 'Latency percentiles', data = [] }) {
  const [selected, setSelected] = useState(new Set(keys));
  const available = useMemo(
    () =>
      keys.filter(
        (key) => Array.isArray(data) && data.some((row) => typeof row?.[key] === 'number')
      ),
    [data]
  );
  const categories = available.filter((key) => selected.has(key));
  const toggle = (key) =>
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  return (
    <StatisticsPanel
      title={title}
      caption="Values in milliseconds"
      controls={
        <div
          className="statistics-percentile-controls"
          role="group"
          aria-label="Visible percentiles"
        >
          {keys.map((key) => (
            <Button
              key={key}
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={selected.has(key)}
              disabled={!available.includes(key)}
              onClick={() => toggle(key)}
            >
              {key.toUpperCase()}
            </Button>
          ))}
        </div>
      }
    >
      {!available.length ? (
        <p className="statistics-state">No percentile data in this range</p>
      ) : !categories.length ? (
        <p className="statistics-state">
          No percentile selected. Toggle one or more options above.
        </p>
      ) : (
        <AreaChart
          className="statistics-chart"
          data={data}
          index="date"
          categories={categories}
          colors={categories.map((key) => colors[key])}
          showGradient={false}
          valueFormatter={(value) => `${formatMetric(value, { maximumFractionDigits: 1 })} ms`}
        />
      )}
    </StatisticsPanel>
  );
}
