import React, { useState } from 'react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent
} from '../src/components/ui/card';
import { Badge } from '../src/components/ui/badge';
import { Button } from '../src/components/ui/button';
import { Input } from '../src/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../src/components/ui/tabs';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem
} from '../src/components/ui/select';
import { Progress } from '../src/components/ui/progress';
import { AreaChart, BarChart, LineChart } from '../src/components/ui/cartesian-chart';
import { DonutChart } from '../src/components/ui/donut-chart';
import { BarList } from '../src/components/ui/bar-list';

export default { title: 'Foundation/Owned UI', parameters: { layout: 'padded' } };

export const SurfacesAndTones = {
  render: () => (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>Production foundation</CardTitle>
        <CardDescription>
          Existing production values, ready for the later design-system phase.
        </CardDescription>
      </CardHeader>
      <CardContent className="mt-6 flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {['blue', 'emerald', 'amber', 'rose', 'violet', 'cyan', 'slate'].map((tone) => (
            <Badge key={tone} tone={tone}>
              {tone}
            </Badge>
          ))}
        </div>
        <div className="flex gap-2">
          <Button>Primary action</Button>
          <Button variant="outline">Secondary action</Button>
          <Button disabled>Unavailable</Button>
        </div>
        <Progress aria-label="Quota used" value={35} tone="indigo" />
      </CardContent>
    </Card>
  )
};

function ControlledExample() {
  const [tab, setTab] = useState('request');
  const [interval, setInterval] = useState('day');
  const [endpoint, setEndpoint] = useState('https://api.example.test');
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <label className="flex flex-col gap-2 text-sm">
        API endpoint
        <Input value={endpoint} onChange={(event) => setEndpoint(event.target.value)} />
      </label>
      <div className="max-w-xs">
        <Select value={interval} onValueChange={setInterval}>
          <SelectTrigger aria-label="Statistics interval">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="day">Daily</SelectItem>
              <SelectItem value="week">Weekly</SelectItem>
              <SelectItem value="month">Monthly</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList aria-label="Payload">
          <TabsTrigger value="request">Request</TabsTrigger>
          <TabsTrigger value="response">Response</TabsTrigger>
        </TabsList>
        <TabsContent value="request">
          <Input aria-label="Request note" placeholder="Retained when switching tabs" />
        </TabsContent>
        <TabsContent value="response">Response payload</TabsContent>
      </Tabs>
      <output aria-label="Selected interval">{interval}</output>
    </div>
  );
}
export const Controls = { render: () => <ControlledExample /> };

const traffic = [
  { day: 'Jan 12', '2xx': 20, '4xx': 3, startMs: 1768176000000, endMs: 1768262399999 },
  { day: 'Jan 13', '2xx': 30, '4xx': 5, startMs: 1768262400000, endMs: 1768348799999 },
  { day: 'Jan 14', '2xx': 25, '4xx': 1, startMs: 1768348800000, endMs: 1768435199999 }
];
function ChartExamples() {
  const [selected, setSelected] = useState(null);
  const common = {
    data: traffic,
    index: 'day',
    categories: ['2xx', '4xx'],
    colors: ['blue', 'red'],
    yAxisWidth: 96,
    valueFormatter: (value) => `${value} requests`
  };
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Traffic by status</CardTitle>
        </CardHeader>
        <CardContent>
          <BarChart {...common} stack onValueChange={setSelected} />
          <output role="status" aria-label="Chart selection">
            {JSON.stringify(selected)}
          </output>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Traffic trend</CardTitle>
        </CardHeader>
        <CardContent>
          <AreaChart {...common} showGradient={false} />
        </CardContent>
      </Card>
      <Card>
        <LineChart {...common} showLegend={false} />
      </Card>
      <Card>
        <DonutChart
          data={[
            { name: 'Success', amount: 75 },
            { name: 'Error', amount: 9 }
          ]}
          category="amount"
          colors={['blue', 'red']}
        />
      </Card>
      <Card>
        <BarList
          data={[
            { name: '/api/checkout', value: 75 },
            { name: '/api/inventory', value: 9 }
          ]}
        />
      </Card>
    </div>
  );
}
export const Charts = { render: () => <ChartExamples /> };
export const EmptyCharts = {
  render: () => (
    <div className="grid gap-6 sm:grid-cols-2">
      <Card>
        <AreaChart data={[]} categories={['Requests']} index="date" />
      </Card>
      <Card>
        <DonutChart data={[]} />
      </Card>
    </div>
  )
};
