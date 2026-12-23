import React, { useState } from 'react';
import {
  RiAddLine,
  RiAreaChartLine,
  RiFundsLine,
  RiBarChartLine,
  RiBarChartGroupedLine,
  RiGridLine,
  RiDonutChartLine,
  RiBubbleChartLine,
  RiCodeSSlashLine,
  RiMarkdownLine,
  RiLineChartLine,
  RiListCheck,
  RiNumbersLine,
  RiListUnordered,
  RiSearchLine,
  RiTableLine,
  RiText
} from '@remixicon/react';
import { Button } from '../../ui/button.jsx';
import { Input } from '../../ui/input.jsx';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger
} from '../../ui/dialog.jsx';

const icons = {
  metric: RiNumbersLine,
  metric_group: RiNumbersLine,
  line: RiLineChartLine,
  percentile: RiLineChartLine,
  area: RiAreaChartLine,
  combo: RiFundsLine,
  scatter: RiBubbleChartLine,
  bar: RiBarChartLine,
  stacked_bar: RiBarChartGroupedLine,
  heatmap: RiGridLine,
  bar_list: RiListCheck,
  donut: RiDonutChartLine,
  table: RiTableLine,
  operation_list: RiListUnordered,
  html: RiCodeSSlashLine,
  markdown: RiMarkdownLine,
  text: RiText
};

// Keep unfinished visualizations out of the editor even with an older catalog.
const deferredTypes = new Set(['histogram', 'timeline', 'matrix']);
export const isAvailableTileType = (type) => !deferredTypes.has(type);

const presets = [
  {
    title: 'Requests',
    description: 'Total request volume',
    type: 'metric',
    source: 'statistics.overview',
    bindings: { value: 'total_requests' }
  },
  {
    title: 'Error rate',
    description: 'Share of requests that failed',
    type: 'metric',
    source: 'statistics.overview',
    bindings: { value: 'error_rate' }
  },
  {
    title: 'Average latency',
    description: 'Mean response time',
    type: 'metric',
    source: 'statistics.overview',
    bindings: { value: 'average_response_time' }
  },
  {
    title: 'Request volume with trend',
    description: 'Total request volume with a small trend chart',
    type: 'metric',
    source: 'statistics.overview',
    bindings: { value: 'total_requests' },
    sparkline: true
  },
  {
    title: 'Error rate with trend',
    description: 'Share of failed requests with a small trend chart',
    type: 'metric',
    source: 'statistics.overview',
    bindings: { value: 'error_rate' },
    sparkline: true
  },
  {
    title: 'Traffic over time',
    description: 'Request volume across the selected range',
    type: 'line',
    source: 'statistics.buckets',
    bindings: { x: 'timestamp', series: ['requests'] }
  },
  {
    title: 'Traffic by outcome',
    description: 'Request volume split into successful and failed requests',
    type: 'area',
    source: 'statistics.buckets',
    bindings: { x: 'timestamp', series: ['success', 'errors'] },
    display: { stacked: true }
  },
  {
    title: 'Traffic and latency',
    description: 'Compare request volume with p95 latency',
    type: 'combo',
    source: 'statistics.buckets',
    bindings: { x: 'timestamp', bars: ['requests'], lines: ['p95_ms'] }
  },
  {
    title: 'Response outcomes',
    description: 'Successful and failed requests over time',
    type: 'bar',
    source: 'statistics.buckets',
    bindings: { x: 'timestamp', series: ['success', 'errors'] }
  },
  {
    title: 'Response outcomes stacked',
    description: 'Compare successful and failed requests within each time bucket',
    type: 'stacked_bar',
    source: 'statistics.buckets',
    bindings: { x: 'timestamp', series: ['success', 'errors'] }
  },
  {
    title: 'Latency percentiles',
    description: 'Track p50, p95 and p99 latency',
    type: 'percentile',
    source: 'statistics.buckets',
    bindings: { x: 'timestamp', series: ['p50_ms', 'p95_ms', 'p99_ms'] }
  },
  {
    title: 'Top endpoints',
    description: 'Rank endpoints by request volume',
    type: 'bar_list',
    source: 'statistics.aggregate',
    bindings: { category: 'path', value: 'count' }
  },
  {
    title: 'Slow, busy endpoints',
    description: 'Compare request volume with p95 latency per endpoint',
    type: 'scatter',
    source: 'statistics.aggregate',
    bindings: { x: 'count', y: 'p95_ms', label: 'path' },
    display: { x_scale: 'log' }
  },
  {
    title: 'Busiest hours',
    description: 'Average requests by weekday and hour in UTC',
    type: 'heatmap',
    source: 'statistics.weekly_pattern',
    bindings: { x: 'hour', y: 'weekday', value: 'avg_requests' },
    layout: { width: 'full' }
  },
  {
    title: 'Error hours',
    description: 'Failed requests by weekday and hour in UTC',
    type: 'heatmap',
    source: 'statistics.weekly_pattern',
    bindings: { x: 'hour', y: 'weekday', value: 'errors' },
    layout: { width: 'full' }
  },
  {
    title: 'Endpoint performance',
    description: 'Compare volume and response times',
    type: 'table',
    source: 'statistics.aggregate',
    bindings: { columns: ['path', 'count', 'avg_ms'] }
  },
  { title: 'Text insight', description: 'Add a static note to the dashboard', type: 'text' },
  {
    title: 'Recent requests',
    description: 'Open captured requests directly',
    type: 'operation_list'
  },
  {
    title: 'Recent errors',
    description: 'Inspect recent HTTP failures',
    type: 'operation_list',
    operationMode: 'errors'
  },
  { title: 'HTML report', description: 'Render a static report with inline CSS', type: 'html' },
  { title: 'Markdown report', description: 'Render a formatted Markdown report', type: 'markdown' }
];

export function suggestedTiles(catalog) {
  return ['Error rate', 'Top endpoints', 'Traffic over time']
    .map((title) => presets.find((preset) => preset.title === title))
    .filter((preset) => catalog.tiles[preset.type] && catalog.providers[preset.source]);
}

export function TileTypeIcon({ type, ...props }) {
  const Icon = icons[type] || RiTableLine;
  return <Icon aria-hidden="true" {...props} />;
}

export default function DashboardTilePicker({ catalog, onInsert, disabled }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState('ready');
  const choices =
    mode === 'ready'
      ? presets.filter(
          (preset) =>
            catalog.tiles[preset.type] &&
            (!preset.source || catalog.providers[preset.source]) &&
            (!preset.sparkline || catalog.providers['statistics.buckets'])
        )
      : Object.keys(catalog.tiles)
          .filter(isAvailableTileType)
          .map((type) => ({
            type,
            title:
              {
                metric: 'Metric',
                metric_group: 'Metric group',
                line: 'Line chart',
                percentile: 'Percentile chart',
                area: 'Area chart',
                combo: 'Combo chart',
                scatter: 'Scatter chart',
                bar: 'Bar chart',
                stacked_bar: 'Stacked bar',
                heatmap: 'Heatmap',
                bar_list: 'Ranked list',
                donut: 'Donut chart',
                table: 'Table',
                operation_list: 'Operation list',
                html: 'HTML report',
                markdown: 'Markdown report',
                text: 'Text insight'
              }[type] || type,
            description:
              {
                area: 'Show volume over time, optionally stacked',
                combo: 'Compare bars and lines with different units',
                scatter: 'Compare two measures for each category',
                stacked_bar: 'Compare numeric series as stacked bars',
                heatmap: 'Show values by color across two categories'
              }[type] || 'Configure this visualization'
          }));
  const filtered = choices.filter((item) =>
    (item.title + ' ' + item.description).toLowerCase().includes(search.toLowerCase().trim())
  );
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setSearch('');
          setMode('ready');
        }
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" disabled={disabled}>
          <RiAddLine data-icon="inline-start" /> Insert tile
        </Button>
      </DialogTrigger>
      <DialogContent className="dashboard-picker-dialog">
        <DialogTitle>Add to your dashboard</DialogTitle>
        <DialogDescription>
          Choose a ready-made tile or start with a visualization.
        </DialogDescription>
        <div className="dashboard-picker-search">
          <RiSearchLine aria-hidden="true" />
          <Input
            aria-label="Search tiles"
            placeholder="Search tiles"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="dashboard-actions">
          <Button
            size="sm"
            variant={mode === 'ready' ? 'secondary' : 'ghost'}
            onClick={() => setMode('ready')}
          >
            Ready-made tiles
          </Button>
          <Button
            size="sm"
            variant={mode === 'types' ? 'secondary' : 'ghost'}
            onClick={() => setMode('types')}
          >
            Visualization types
          </Button>
        </div>
        <div className="dashboard-picker-grid">
          {filtered.map((item) => (
            <Button
              key={item.title}
              variant="outline"
              className="dashboard-picker-option"
              onClick={() => {
                onInsert(item);
                setOpen(false);
                setSearch('');
                setMode('ready');
              }}
            >
              <span className="dashboard-picker-icon">
                <TileTypeIcon type={item.type} />
              </span>
              <span className="dashboard-picker-copy">
                <strong>{item.title}</strong>
                <small>{item.description}</small>
              </span>
              <RiAddLine aria-hidden="true" />
            </Button>
          ))}
          {!filtered.length && <p>No tiles match your search.</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
