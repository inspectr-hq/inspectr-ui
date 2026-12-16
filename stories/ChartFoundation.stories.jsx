import React, { useState } from 'react';
import { Bar, BarChart as RechartsBarChart, CartesianGrid, XAxis } from 'recharts';
import { InspectrTheme } from '../src/components/ui/theme';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent
} from '../src/components/ui/chart';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent
} from '../src/components/ui/card';
import { AreaChart, BarChart, LineChart } from '../src/components/ui/cartesian-chart';
import { DonutChart } from '../src/components/ui/donut-chart';
import './chart-foundation.css';

export default {
  title: 'Foundation/Charts',
  parameters: { layout: 'fullscreen' },
  argTypes: { theme: { control: 'select', options: ['light', 'dark', 'system'] } }
};
const traffic = [
  {
    time: '10:00',
    Requests: 120,
    Errors: 3,
    'Response time (p95)': 184,
    startMs: 1768471200000,
    endMs: 1768471499999
  },
  {
    time: '10:05',
    Requests: 184,
    Errors: 5,
    'Response time (p95)': 212,
    startMs: 1768471500000,
    endMs: 1768471799999
  },
  {
    time: '10:10',
    Requests: 142,
    Errors: 2,
    'Response time (p95)': 165,
    startMs: 1768471800000,
    endMs: 1768472099999
  },
  {
    time: '10:15',
    Requests: 216,
    Errors: 8,
    'Response time (p95)': 238,
    startMs: 1768472100000,
    endMs: 1768472399999
  }
];
const status = [
  { name: 'Success', value: 662 },
  { name: 'Client error', value: 12 },
  { name: 'Server error', value: 6 }
];
const requestFormatter = (value) => `${value} requests`;
function PlotCard({ title, description, children }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="chart-specimen-content">{children}</CardContent>
    </Card>
  );
}
function ChartExamples({ theme = 'light' }) {
  const [bar, setBar] = useState(null),
    [line, setLine] = useState(null),
    [slice, setSlice] = useState(null);
  return (
    <InspectrTheme theme={theme} className="chart-review">
      <header>
        <h1>Inspectr charts</h1>
        <p>Official shadcn Chart primitives, with Inspectr's data and interaction adapters.</p>
      </header>
      <div className="chart-specimen-grid">
        <PlotCard
          title="Requests by interval"
          description="Stacked totals. Select a bar to retain its exact time range."
        >
          <BarChart
            aria-label="Request volume"
            data={traffic}
            index="time"
            categories={['Requests', 'Errors']}
            stack
            valueFormatter={requestFormatter}
            yAxisWidth={100}
            onValueChange={setBar}
            className="chart-size"
          />
          <output aria-label="Bar selection">{JSON.stringify(bar)}</output>
        </PlotCard>
        <PlotCard
          title="Response time"
          description="Milliseconds, with metric names containing spaces and punctuation."
        >
          <AreaChart
            aria-label="Response duration"
            data={traffic}
            index="time"
            categories={['Response time (p95)']}
            valueFormatter={(v) => `${v} ms`}
            showGradient={false}
            className="chart-size"
          />
        </PlotCard>
        <PlotCard
          title="Request trend"
          description="Keyboard: arrows inspect, Enter selects, Escape clears."
        >
          <LineChart
            aria-label="Request trend"
            data={traffic}
            index="time"
            categories={['Requests', 'Errors']}
            valueFormatter={requestFormatter}
            yAxisWidth={100}
            onValueChange={setLine}
            className="chart-size"
          />
          <output aria-label="Point selection">{JSON.stringify(line)}</output>
        </PlotCard>
        <PlotCard
          title="Status distribution"
          description="Slice selection remains visible after the pointer leaves the chart."
        >
          <DonutChart
            aria-label="Status distribution"
            data={status}
            onValueChange={setSlice}
            valueFormatter={requestFormatter}
            className="chart-size"
          />
          <output aria-label="Slice selection">{JSON.stringify(slice)}</output>
        </PlotCard>
      </div>
    </InspectrTheme>
  );
}
export const Light = { args: { theme: 'light' }, render: (args) => <ChartExamples {...args} /> };
export const DarkCompatibility = {
  args: { theme: 'dark' },
  render: (args) => <ChartExamples {...args} />
};
export const EmptyAndSparse = {
  render: () => (
    <InspectrTheme theme="light" className="chart-review">
      <header>
        <h1>Empty and sparse data</h1>
        <p>Missing buckets remain gaps. Single observations stay visible.</p>
      </header>
      <div className="chart-specimen-grid">
        <PlotCard title="No observations">
          <AreaChart
            data={[]}
            categories={['Requests']}
            index="time"
            noDataText="No requests in this interval"
            className="chart-size"
          />
        </PlotCard>
        <PlotCard title="Single observation">
          <LineChart
            aria-label="Single observation"
            data={[traffic[0]]}
            index="time"
            categories={['Requests']}
            valueFormatter={requestFormatter}
            yAxisWidth={100}
            className="chart-size"
          />
        </PlotCard>
        <PlotCard title="Missing buckets">
          <LineChart
            aria-label="Missing buckets"
            data={[
              traffic[0],
              { ...traffic[1], Requests: null },
              { ...traffic[2], Requests: null },
              traffic[3]
            ]}
            index="time"
            categories={['Requests']}
            className="chart-size"
          />
        </PlotCard>
        <PlotCard title="Zero totals">
          <DonutChart
            aria-label="Zero distribution"
            data={[
              { name: 'Success', value: 0 },
              { name: 'Error', value: 0 }
            ]}
            className="chart-size"
          />
        </PlotCard>
        <PlotCard title="No distribution">
          <DonutChart data={[]} className="chart-size" />
        </PlotCard>
      </div>
    </InspectrTheme>
  )
};
const customConfig = {
  Requests: { label: 'Requests', theme: { light: '#2563eb', dark: '#93b4ff' } }
};
function ScopedChart({ theme, title }) {
  return (
    <InspectrTheme theme={theme} className="chart-embedded">
      <PlotCard
        title={title}
        description="The same series key is scoped independently for this instance."
      >
        <ChartContainer config={customConfig} className="chart-size">
          <RechartsBarChart accessibilityLayer aria-label={`${title} requests`} data={traffic}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="time"
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--ui-muted-foreground)' }}
            />
            <ChartTooltip content={<ChartTooltipContent valueFormatter={requestFormatter} />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar dataKey="Requests" fill="var(--color-Requests)" isAnimationActive={false} />
          </RechartsBarChart>
        </ChartContainer>
      </PlotCard>
    </InspectrTheme>
  );
}
export const EmbeddedThemes = {
  render: () => (
    <div className="chart-review chart-host">
      <header>
        <h1>Scoped chart themes</h1>
        <p>Light and dark instances share config without sharing generated colors.</p>
      </header>
      <div className="chart-specimen-grid">
        <ScopedChart theme="light" title="Customer workspace" />
        <ScopedChart theme="dark" title="Operations workspace" />
      </div>
    </div>
  )
};
