import React from 'react';
import { AreaChart } from '../ui/cartesian-chart';
import StatisticsPanel from './StatisticsPanel.jsx';
import { formatMetric } from './StatisticsMetrics.jsx';
import { chartColor } from '../ui/chart-adapters';

const names = {
  min_response_time: 'Minimum',
  average_response_time: 'Average',
  max_response_time: 'Maximum',
  success: 'Success',
  errors: 'Errors',
  mcp_count: 'Requests',
  mcp_request_tokens: 'Request tokens',
  mcp_response_tokens: 'Response tokens',
  mcp_total_tokens: 'Total tokens'
};
export default function DashBoardLineChart({
  title = 'Response times',
  data,
  metricKey = [],
  metricUnit = '',
  highlightValue,
  highlightLabel = '',
  highlightCount,
  highlightVariant = 'metric'
}) {
  const keys = Array.isArray(metricKey) ? metricKey : [metricKey];
  const categories = keys.map((key) => names[key] || key);
  const rows = (Array.isArray(data) ? data : []).map((row) =>
    Object.fromEntries([
      ...Object.entries(row),
      ...keys.map((key, index) => [categories[index], row[key] ?? null])
    ])
  );
  return (
    <StatisticsPanel title={title}>
      {highlightLabel && (
        <p className="statistics-highlight" data-variant={highlightVariant}>
          <span>{highlightLabel}</span>
          <strong title={highlightVariant === 'summary' ? String(highlightValue || '') : undefined}>
            {typeof highlightValue === 'string' && !Number.isFinite(Number(highlightValue))
              ? highlightValue
              : formatMetric(highlightValue, { maximumFractionDigits: 1 })}
          </strong>
          {highlightCount != null && (
            <span className="statistics-highlight-count">({formatMetric(highlightCount)})</span>
          )}
          {metricUnit && highlightValue != null && <span>{metricUnit}</span>}
        </p>
      )}
      {keys.every((key) => key === 'success' || key === 'errors') && (
        <ul className="statistics-series-summary" aria-label="Request outcome totals">
          {categories.map((category, index) => (
            <li key={category}>
              <span>
                <i
                  aria-hidden="true"
                  style={{
                    background: chartColor(keys[index] === 'success' ? 'emerald' : 'red', index)
                  }}
                />
                {category}
              </span>
              <strong>
                {formatMetric(rows.reduce((total, row) => total + Number(row[category] || 0), 0))}
              </strong>
            </li>
          ))}
        </ul>
      )}
      <AreaChart
        className="statistics-chart"
        showLegend={!keys.every((key) => key === 'success' || key === 'errors')}
        data={rows}
        index="date"
        categories={categories}
        colors={
          keys.every((key) => key === 'success' || key === 'errors')
            ? keys.map((key) => (key === 'success' ? 'emerald' : 'red'))
            : undefined
        }
        showGradient={false}
        valueFormatter={(value) =>
          `${formatMetric(value, { maximumFractionDigits: metricUnit === 'ms' ? 1 : 0 })}${metricUnit ? ` ${metricUnit}` : ''}`
        }
      />
    </StatisticsPanel>
  );
}
