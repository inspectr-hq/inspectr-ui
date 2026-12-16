import React from 'react';
import DashBoardLineChart from '../src/components/dashboards/DashBoardLineChart.jsx';
import { InspectrTheme } from '../src/components/ui/theme.jsx';
import { StatisticsSection } from '../src/components/dashboards/StatisticsPanel.jsx';

export default {
  title: 'Components/Dashboard/DashBoardLineChart',
  component: DashBoardLineChart
};

const data = [
  { date: 'Jan', min_response_time: 100, average_response_time: 150, max_response_time: 200 },
  { date: 'Feb', min_response_time: 90, average_response_time: 140, max_response_time: 220 },
  { date: 'Mar', min_response_time: 110, average_response_time: 160, max_response_time: 240 }
];

const Template = (args) => <DashBoardLineChart {...args} />;

export const Default = Template.bind({});
Default.args = {
  title: 'Response Times',
  data,
  metricKey: ['min_response_time', 'average_response_time', 'max_response_time'],
  metricUnit: 'ms',
  highlightValue: 150,
  highlightLabel: 'Average Response Time'
};

const McpSummaries = ({ theme }) => (
  <InspectrTheme theme={theme} className="bg-background p-4">
    <StatisticsSection title="MCP activity" columns={3}>
      {[
        ['Tools over time', 'Top tool', 'lookup_inventory', 392],
        ['Resources over time', 'Top resource', 'catalog://products', 114],
        ['Prompts over time', 'Top prompt', 'summarize_order', 72]
      ].map(([title, label, name, count]) => (
        <DashBoardLineChart
          key={title}
          title={title}
          data={[
            { date: '12:00', [name]: 4 },
            { date: '13:00', [name]: 8 },
            { date: '14:00', [name]: 6 }
          ]}
          metricKey={[name]}
          highlightVariant="summary"
          highlightLabel={label}
          highlightValue={name}
          highlightCount={count}
        />
      ))}
    </StatisticsSection>
  </InspectrTheme>
);

export const McpSummariesLight = () => <McpSummaries theme="light" />;
export const McpSummariesDark = () => <McpSummaries theme="dark" />;
export const LongTopName = () => (
  <InspectrTheme theme="light" style={{ width: 340, padding: 16 }}>
    <DashBoardLineChart
      title="Resources over time"
      data={[
        { date: '12:00', requests: 4 },
        { date: '13:00', requests: 8 }
      ]}
      metricKey={['requests']}
      highlightVariant="summary"
      highlightLabel="Top resource"
      highlightValue="catalog://organizations/acme/projects/checkout/environments/staging/products"
      highlightCount={1234}
    />
  </InspectrTheme>
);
