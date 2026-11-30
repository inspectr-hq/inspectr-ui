import React from 'react';
import StatisticsMetrics, { formatMetric } from './StatisticsMetrics.jsx';

export default function DashBoardMcpSummary({ total }) {
  return (
    <StatisticsMetrics
      label="MCP summary"
      items={[
        { name: 'MCP requests', value: formatMetric(total?.count) },
        { name: 'Request tokens', value: formatMetric(total?.request_tokens) },
        { name: 'Response tokens', value: formatMetric(total?.response_tokens) },
        { name: 'Total tokens', value: formatMetric(total?.total_tokens) }
      ]}
    />
  );
}
