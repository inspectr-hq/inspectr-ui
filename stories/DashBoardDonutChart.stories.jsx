import React from 'react';
import DashBoardDonutChart from '../src/components/dashboards/DashBoardDonutChart.jsx';

export default {
  title: 'Components/Dashboard/DashBoardDonutChart',
  component: DashBoardDonutChart
};

const data = [
  { name: 'A', amount: 50, share: '50%', borderColor: 'bg-blue-500' },
  { name: 'B', amount: 25, share: '25%', borderColor: 'bg-violet-500' },
  { name: 'C', amount: 25, share: '25%', borderColor: 'bg-fuchsia-500' }
];

const Template = (args) => <DashBoardDonutChart {...args} />;

export const Default = Template.bind({});
Default.args = {
  title: 'Method Ratio',
  description: 'Distribution',
  data
};

export const HttpStatuses = Template.bind({});
HttpStatuses.args = {
  title: 'Status codes',
  colorBy: 'status',
  data: { 500: 12, 200: 60, 302: 10, 404: 8, 101: 4, unknown: 6 }
};

export const HttpMethods = Template.bind({});
HttpMethods.args = {
  title: 'Methods',
  colorBy: 'method',
  data: { DELETE: 10, GET: 40, POST: 25, PUT: 10, PATCH: 5, HEAD: 4, OPTIONS: 4, CUSTOM: 2 }
};
