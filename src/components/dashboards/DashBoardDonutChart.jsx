import React from 'react';
import { DonutChart } from '../ui/donut-chart';
import { chartColor } from '../ui/chart-adapters';
import StatisticsPanel from './StatisticsPanel.jsx';
import { formatMetric } from './StatisticsMetrics.jsx';

export default function DashBoardDonutChart({
  title = 'Distribution',
  description = '',
  data,
  valueFormatter = formatMetric,
  colors = ['blue', 'violet', 'fuchsia', 'emerald', 'sky']
}) {
  const rows = Array.isArray(data)
    ? data
    : Object.entries(data || {}).map(([name, amount]) => ({ name, amount }));
  const total = rows.reduce((sum, row) => sum + Number(row.amount || 0), 0);
  return (
    <StatisticsPanel title={title} description={description}>
      <div className="statistics-distribution">
        <DonutChart
          data={rows}
          category="amount"
          index="name"
          valueFormatter={valueFormatter}
          className="statistics-donut"
          colors={colors}
        />
        <ul className="statistics-distribution-legend">
          {rows.map((row, index) => (
            <li key={row.name}>
              <i
                aria-hidden="true"
                style={{ background: chartColor(colors[index % colors.length], index) }}
              />
              <span>{row.name}</span>
              <strong>{valueFormatter(row.amount)}</strong>
              <small>{total > 0 ? ((Number(row.amount) / total) * 100).toFixed(1) : '0.0'}%</small>
            </li>
          ))}
        </ul>
      </div>
    </StatisticsPanel>
  );
}
