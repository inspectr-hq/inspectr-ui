// "use client";

import { AreaChart } from '../ui/cartesian-chart';
import { Card } from '../ui/card';

const chartdata = [
  {
    date: 'Jan 23',
    'Route Requests': 289,
    'Station Requests': 233
  },
  // ...
  {
    date: 'Oct 23',
    'Route Requests': 283,
    'Station Requests': 247
  }
];

export default function DashBoardChart() {
  return (
    <Card className="max-w-4xl">
      <span className="text-inspectr-default text-inspectr-content dark:text-dark-inspectr-content">
        Total Requests
      </span>
      <p className="text-inspectr-metric font-semibold text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
        6,568
      </p>
      <AreaChart
        className="mt-2 h-80"
        data={chartdata}
        index="date"
        categories={['Route Requests', 'Station Requests']}
        colors={['indigo', 'rose']}
        yAxisWidth={33}
      />
    </Card>
  );
}
