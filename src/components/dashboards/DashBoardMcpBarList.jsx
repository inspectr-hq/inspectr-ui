import React from 'react';
import { BarList } from '../ui/bar-list';
import StatisticsPanel from './StatisticsPanel.jsx';
import { formatMetric } from './StatisticsMetrics.jsx';

export default function DashBoardMcpBarList({ title, items }) {
  const data = (Array.isArray(items) ? items : []).map((item) => ({
    name: item.name,
    description: item.totalTokens != null ? `${formatMetric(item.totalTokens)} tokens` : undefined,
    value: item.count
  }));
  return (
    <StatisticsPanel title={title} controls={<span className="statistics-caption">Requests</span>}>
      {data.length ? (
        <BarList data={data} valueFormatter={formatMetric} />
      ) : (
        <p className="statistics-state">No MCP operations in this group</p>
      )}
    </StatisticsPanel>
  );
}
