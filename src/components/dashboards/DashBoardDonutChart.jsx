import React from 'react';
import { DonutChart } from '../ui/donut-chart';
import { chartColor } from '../ui/chart-adapters';
import StatisticsPanel from './StatisticsPanel.jsx';
import { formatMetric } from './StatisticsMetrics.jsx';
import { getStatusVariant } from '../../utils/getStatusClass.js';
import { methodStyles } from '../../utils/getMethodClass.js';

const statusColors = {
  success: 'emerald',
  destructive: 'red',
  warning: 'amber',
  'status-info': 'cyan',
  'status-redirect': 'var(--ui-status-redirect-foreground)',
  secondary: 'var(--ui-muted-foreground)'
};

export default function DashBoardDonutChart({
  title = 'Distribution',
  description = '',
  data,
  colorBy,
  valueFormatter = formatMetric,
  colors = ['blue', 'violet', 'fuchsia', 'emerald', 'sky']
}) {
  const rows = Array.isArray(data)
    ? data
    : Object.entries(data || {}).map(([name, amount]) => ({ name, amount }));
  const total = rows.reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const seriesColors = rows.map((row, index) => {
    if (colorBy === 'status') return statusColors[getStatusVariant(row.name)];
    if (colorBy === 'method') {
      return methodStyles[String(row.name).trim().toUpperCase()]?.color || 'var(--ui-muted-foreground)';
    }
    return colors[index % colors.length];
  });
  return (
    <StatisticsPanel title={title} description={description}>
      <div className="statistics-distribution">
        <DonutChart
          data={rows}
          category="amount"
          index="name"
          valueFormatter={valueFormatter}
          className="statistics-donut"
          colors={seriesColors}
        />
        <ul className="statistics-distribution-legend">
          {rows.map((row, index) => (
            <li key={row.name}>
              <i
                aria-hidden="true"
                style={{ background: chartColor(seriesColors[index], index) }}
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
