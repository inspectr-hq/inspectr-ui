import React from 'react';
import StatisticsMetrics, { formatMetric } from './StatisticsMetrics.jsx';

export default function DashBoardKpi({ overall }) {
  const percent = (value) =>
    value == null || value === '' || !Number.isFinite(Number(value))
      ? 'N/A'
      : formatMetric(Number(value) * 100, {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1
        }) + '%';
  return (
    <StatisticsMetrics
      label="HTTP summary"
      items={[
        { name: 'Total requests', value: formatMetric(overall?.total_requests) },
        {
          name: 'Avg. response time',
          value: formatMetric(overall?.average_response_time, { maximumFractionDigits: 1 }),
          unit: 'ms'
        },
        { name: 'Success rate', value: percent(overall?.success_rate) },
        { name: 'Error rate', value: percent(overall?.error_rate) }
      ]}
    />
  );
}
