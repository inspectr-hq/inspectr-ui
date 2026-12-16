import React from 'react';
import { BarChart } from '../ui/cartesian-chart';
import StatisticsPanel from './StatisticsPanel.jsx';
import { chartColor } from '../ui/chart-adapters';
import { formatMetric } from './StatisticsMetrics.jsx';
import { getStatusChartColor } from '../../utils/getStatusClass.js';

const keys = ['2xx', '3xx', '4xx', '5xx'];
const colors = [200, 300, 400, 500].map(getStatusChartColor);
export default function DashBoardBarChart({ title = 'Traffic volume', data, valueFormatter }) {
  const rows = Array.isArray(data) ? data : [];
  const formatter = valueFormatter || formatMetric;
  return (
    <StatisticsPanel title={title}>
      <ul className="statistics-status-totals" aria-label="Requests by status class">
        {keys.map((key, index) => (
          <li key={key}>
            <i aria-hidden="true" style={{ background: chartColor(colors[index], index) }} />
            <span>{key}</span>
            <strong>{formatter(rows.reduce((sum, row) => sum + Number(row[key] || 0), 0))}</strong>
          </li>
        ))}
      </ul>
      <BarChart
        className="statistics-chart"
        data={rows}
        index="date"
        categories={keys}
        colors={colors}
        showLegend={false}
        valueFormatter={formatter}
        yAxisWidth={48}
        stack
      />
    </StatisticsPanel>
  );
}
