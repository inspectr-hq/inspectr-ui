import React from 'react';
import DashBoardKpi from './DashBoardKpi.jsx';
import DashBoardBarChart from './DashBoardBarChart.jsx';
import DashBoardLineChart from './DashBoardLineChart.jsx';
import DashBoardPercentileChart from './DashBoardPercentileChart.jsx';
import DashBoardBarList from './DashBoardBarList.jsx';
import DashBoardDonutChart from './DashBoardDonutChart.jsx';
import { StatisticsSection } from './StatisticsPanel.jsx';

export default function StatisticsContent({ stats, intervalData }) {
  return (
    <div className="statistics-content">
      <DashBoardKpi overall={stats?.overall} />
      <StatisticsSection title="Traffic" description="Request volume and outcomes over time.">
        <DashBoardBarChart title="Traffic volume" data={intervalData} />
        <DashBoardLineChart
          title="Request outcomes"
          data={intervalData}
          metricKey={['success', 'errors']}
          highlightValue={stats?.overall?.average_errors}
          highlightLabel="Average errors"
        />
      </StatisticsSection>
      <StatisticsSection
        title="Response time"
        description="Latency in milliseconds across the selected interval."
      >
        <DashBoardLineChart
          title="Response times"
          data={intervalData}
          metricKey={['min_response_time', 'average_response_time', 'max_response_time']}
          metricUnit="ms"
          highlightValue={stats?.overall?.average_response_time}
          highlightLabel="Average response time"
        />
        <DashBoardPercentileChart title="Latency percentiles" data={intervalData} />
      </StatisticsSection>
      <StatisticsSection
        title="Endpoint performance"
        description="Most requested, failed, and fastest or slowest endpoints."
      >
        <DashBoardBarList
          title="Top endpoints"
          data={stats?.top_endpoints?.all}
          toggleable={false}
        />
        <DashBoardBarList
          title="Failed endpoints"
          data={stats?.top_endpoints?.error}
          toggleable={false}
        />
        <DashBoardBarList
          title="Fastest endpoints (P95)"
          data={stats?.top_endpoints?.fastest}
          metric="p95"
          toggleable={false}
        />
        <DashBoardBarList
          title="Slowest endpoints (P95)"
          data={stats?.top_endpoints?.slowest}
          metric="p95"
          toggleable={false}
        />
      </StatisticsSection>
      <StatisticsSection
        title="Request distribution"
        description="Shares of the captured HTTP traffic."
        columns={3}
      >
        <DashBoardDonutChart title="Methods" data={stats?.totals?.method} colorBy="method" />
        <DashBoardDonutChart title="Protocols" data={stats?.totals?.protocol} />
        <DashBoardDonutChart title="Status codes" data={stats?.totals?.status} colorBy="status" />
      </StatisticsSection>
    </div>
  );
}
