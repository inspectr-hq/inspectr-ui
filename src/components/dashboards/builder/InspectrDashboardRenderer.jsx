import React, { useState } from 'react';
import { RiArrowRightUpLine, RiArrowDownSLine, RiCheckLine, RiFilter3Line } from '@remixicon/react';
import { Button } from '../../ui/button.jsx';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem
} from '../../ui/dropdown-menu.jsx';
import { AreaChart, BarChart, ComboChart, LineChart } from '../../ui/cartesian-chart.jsx';
import { ScatterChart } from '../../ui/scatter-chart.jsx';
import { DonutChart } from '../../ui/donut-chart.jsx';
import { chartColors, createChartConfig } from '../../ui/chart-adapters.jsx';
import { BarList } from '../../ui/bar-list.jsx';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../ui/table.jsx';
import StatisticsPanel from '../StatisticsPanel.jsx';
import {
  formatField,
  fieldLabel,
  timeAxisFormatter,
  needsSecondaryAxis,
  observedComparisonDelta,
  resolvedWindows,
  tileSpan
} from './model.js';
import { getSparklineResult, getTileResult } from './useDashboardData.js';
import HtmlReportTile from './HtmlReportTile.jsx';
import MarkdownReportTile from './MarkdownReportTile.jsx';
import SnapshotBindingBadge from './SnapshotBindingBadge.jsx';
import AdvancedTileContent from './AdvancedTileContent.jsx';
import './dashboard-builder.css';

// The headline stays useful without its trend, so a failed trend never replaces it.
function Sparkline({ sparkline, result }) {
  if (!result || result.loading) return <div className="dashboard-sparkline" aria-hidden="true" />;
  const rows = (result.rows || []).filter((row) => row[sparkline.value] != null);
  if (result.error || !rows.length)
    return <small>{result.error ? 'Trend unavailable' : 'No trend data'}</small>;
  return (
    <AreaChart
      className="dashboard-sparkline"
      aria-label={`${fieldLabel(sparkline.value)} trend`}
      data={rows}
      index={sparkline.x}
      categories={[sparkline.value]}
      showXAxis={false}
      showYAxis={false}
      showGridLines={false}
      showLegend={false}
      showTooltip={false}
    />
  );
}

function Metric({ field, result, display = {}, children }) {
  if ((result.rows?.length || 0) > 1) {
    return (
      <p role="status">
        This metric needs a single result row. Aggregate the source or use a chart.
      </p>
    );
  }
  const value = result.rows?.[0]?.[field];
  const metadata = result.columns?.[field];
  const delta = observedComparisonDelta(
    value,
    result.baseline_rows?.[0]?.[field],
    metadata,
    result.coverage,
    result.baseline_coverage
  );
  return (
    <div className="dashboard-metric">
      <span>{fieldLabel(field)}</span>
      <strong>
        {formatField(value, metadata, display.compact_numbers, display.decimal_places)}
      </strong>
      {display.show_trend !== false && delta && (
        <small>
          {delta.label}
          {delta.available ? ' · Observed change' : ''}
        </small>
      )}
      {children}
    </div>
  );
}

export function TileContent({ tile, result, sparklineResult, filters, compact = false }) {
  const display = tile.display || {};
  if (tile.type === 'html') return <HtmlReportTile tile={tile} compact={compact} />;
  if (tile.type === 'markdown') return <MarkdownReportTile tile={tile} />;
  if (tile.type === 'operation_list') {
    if (!result || result.loading) return <p role="status">Loading operations…</p>;
    if (result.error)
      return (
        <p role="alert">
          {result.error} {result.retry && <button onClick={result.retry}>Retry</button>}
        </p>
      );
    if (!result.operations?.length) return <p>No matching captured operations.</p>;
    return (
      <ul className="dashboard-operation-list">
        {result.operations.map((operation) => (
          <li key={operation.operation_id}>
            <a href={`#inspectr/${encodeURIComponent(operation.operation_id)}`}>
              <strong>{operation.method}</strong>
              <span>{operation.path}</span>
              <span>{operation.status ?? operation.status_code}</span>
              <small>{operation.duration} ms</small>
            </a>
          </li>
        ))}
      </ul>
    );
  }
  if (tile.type === 'text') {
    const context = tile.provenance?.context;
    const mismatch = context && (context.tag || '') !== (filters?.tag || '');
    const window = resolvedWindows(filters);
    const dateMismatch =
      context &&
      (context.from || context.to) &&
      (Date.parse(context.from) !== window.from || Date.parse(context.to) !== window.to);
    return (
      <>
        <p className="whitespace-pre-wrap">{tile.text}</p>
        {tile.provenance && (
          <small>
            {tile.provenance.generated_by || 'Insight'} {tile.provenance.generated_at || ''}
            {(mismatch || dateMismatch) && ' · Generated for different filters'}
          </small>
        )}
      </>
    );
  }
  if (!result || result.loading) return <p role="status">Loading dataset…</p>;
  if (result.error)
    return (
      <div role="alert">
        {result.error} {result.retry && <button onClick={result.retry}>Retry</button>}
      </div>
    );
  const rows = result.rows || [];
  if (!rows.length)
    return (
      <p>
        {result.coverage === 'complete'
          ? 'No matching traffic'
          : 'No matching rows · Coverage unknown'}
      </p>
    );
  if (['heatmap', 'histogram', 'timeline', 'matrix'].includes(tile.type))
    return <AdvancedTileContent tile={tile} result={result} compact={compact} />;
  const bindings = tile.bindings || {};
  if (tile.type === 'metric')
    return (
      <Metric field={bindings.value} result={result} display={display}>
        {tile.sparkline && <Sparkline sparkline={tile.sparkline} result={sparklineResult} />}
      </Metric>
    );
  if (tile.type === 'scatter') {
    const { x, y, label } = bindings;
    const formatFor = (field) => (value) =>
      formatField(value, result.columns?.[field], display.compact_numbers, display.decimal_places);
    const hidden =
      display.x_scale === 'log'
        ? rows.filter((row) => row[x] != null && row[y] != null && Number(row[x]) <= 0).length
        : 0;
    return (
      <>
        <ScatterChart
          className={compact ? 'dashboard-chart dashboard-preview-chart' : 'dashboard-chart'}
          data={rows}
          x={x}
          y={y}
          label={label}
          xScale={display.x_scale || 'linear'}
          xFormatter={formatFor(x)}
          yFormatter={formatFor(y)}
          categoryFormatter={fieldLabel}
          colors={display.series_color ? [display.series_color] : undefined}
          showGridLines={display.show_gridlines !== false}
          showTooltip={!compact}
        />
        {(result.truncated || hidden > 0) && (
          <small className="block text-muted-foreground">
            {[
              result.truncated && `Showing the first ${rows.length} rows.`,
              hidden > 0 && `${hidden} without a positive value cannot be shown on a log scale.`
            ]
              .filter(Boolean)
              .join(' ')}
          </small>
        )}
      </>
    );
  }
  if (tile.type === 'metric_group')
    return (
      <div className="dashboard-metrics">
        {bindings.values.map((field) => (
          <Metric key={field} field={field} result={result} display={display} />
        ))}
      </div>
    );
  if (tile.type === 'table')
    return (
      <Table>
        <TableHeader className={display.show_headers === false ? 'sr-only' : undefined}>
          <TableRow>
            {bindings.columns.map((field) => (
              <TableHead key={field}>{fieldLabel(field)}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, index) => (
            <TableRow
              key={index}
              className={display.row_density === 'compact' ? 'dashboard-table-compact' : undefined}
            >
              {bindings.columns.map((field) => (
                <TableCell key={field}>
                  {result.columns?.[field]?.type === 'category' ||
                  result.columns?.[field]?.type === 'time'
                    ? String(row[field] ?? 'N/A')
                    : formatField(
                        row[field],
                        result.columns?.[field],
                        display.compact_numbers,
                        display.decimal_places
                      )}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  if (tile.type === 'bar_list' || tile.type === 'donut') {
    if (!bindings.category)
      return <p className="text-sm text-muted-foreground">Choose a category</p>;
    if (!bindings.value) return <p className="text-sm text-muted-foreground">Choose a value</p>;
    const colors =
      display.series_color && display.series_color !== 'blue'
        ? [display.series_color, ...chartColors]
        : chartColors;
    const data = rows
      .filter((row) => row[bindings.value] != null)
      .map((row) => ({
        name: String(row[bindings.category] ?? 'Uncategorized'),
        value: Number(row[bindings.value]),
        description:
          bindings.detail && row[bindings.detail] != null
            ? formatField(row[bindings.detail], result.columns?.[bindings.detail], false, 0)
            : undefined,
        ...(display.series_color && { color: display.series_color })
      }));
    const format = (value) =>
      formatField(
        value,
        result.columns?.[bindings.value],
        display.compact_numbers,
        display.decimal_places
      );
    const legendConfig =
      tile.type === 'donut'
        ? createChartConfig(
            data.map((entry) => entry.name),
            colors
          )
        : {};
    return tile.type === 'bar_list' ? (
      <BarList
        data={data}
        valueFormatter={format}
        showValues={display.show_values !== false}
        styleVariant={display.bar_list_style || 'inline'}
        showTrack={display.show_track !== false}
        density={display.row_density || 'comfortable'}
      />
    ) : (
      <div className="dashboard-donut">
        <DonutChart
          className={compact ? 'dashboard-chart dashboard-preview-donut' : 'dashboard-chart'}
          data={data}
          index="name"
          category="value"
          colors={colors}
          showTooltip={!compact}
          showTotal={display.show_total !== false}
          valueFormatter={format}
        />
        {display.show_legend !== false && (
          <ul className="dashboard-donut-legend">
            {data.map((item, index) => (
              <li key={index}>
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: legendConfig[item.name].color }}
                />
                {item.name} <strong>{format(item.value)}</strong>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }
  if (['line', 'area', 'bar', 'stacked_bar', 'percentile', 'combo'].includes(tile.type)) {
    const combo = tile.type === 'combo';
    const Chart =
      { area: AreaChart, bar: BarChart, stacked_bar: BarChart, combo: ComboChart }[tile.type] ||
      LineChart;
    const series = (combo ? bindings.bars : bindings.series) || [];
    const lines = (combo && bindings.lines) || [];
    const secondaryAxis = combo && needsSecondaryAxis(series, lines, result.columns);
    const formatFor = (field) => (value) =>
      formatField(value, result.columns?.[field], display.compact_numbers, display.decimal_places);
    return (
      <Chart
        className={compact ? 'dashboard-chart dashboard-preview-chart' : 'dashboard-chart'}
        indexFormatter={
          result.columns?.[bindings.x]?.type === 'time'
            ? timeAxisFormatter(rows.map((row) => row[bindings.x]))
            : undefined
        }
        data={rows}
        index={bindings.x}
        categories={series}
        {...(combo && {
          lineCategories: lines,
          lineValueFormatter: formatFor(lines[0]),
          secondaryAxis
        })}
        categoryFormatter={(field) =>
          secondaryAxis && lines.includes(field)
            ? `${fieldLabel(field)} (right axis)`
            : fieldLabel(field)
        }
        colors={
          display.series_color && display.series_color !== 'blue'
            ? [display.series_color, ...chartColors]
            : chartColors
        }
        valueFormatter={formatFor(series[0])}
        showLegend={display.show_legend !== false}
        showGradient={false}
        showGridLines={display.show_gridlines !== false}
        lineStyle={display.line_style || 'linear'}
        showPoints={Boolean(display.show_points)}
        stack={tile.type === 'stacked_bar' || (tile.type === 'area' && Boolean(display.stacked))}
        barOrientation={display.bar_orientation || 'vertical'}
        showValues={Boolean(display.show_values)}
        showTooltip={!compact}
      />
    );
  }
  return <p>Unsupported tile type</p>;
}

function tileFilterField(tile, result) {
  if (['bar_list', 'donut'].includes(tile.type)) return tile.bindings?.category;
  if (tile.type === 'table') {
    return tile.bindings?.columns?.find((field) =>
      ['category', 'string'].includes(result?.columns?.[field]?.type)
    );
  }
  return undefined;
}

function TileFilter({ tile, result, selected, onChange, onDrillDown }) {
  const field = tileFilterField(tile, result);
  if (!tile.display?.show_tile_filter || !field) return null;
  const values = [
    ...new Set((result?.rows || []).map((row) => String(row[field] ?? '')).filter(Boolean))
  ];
  const label = field.replaceAll('_', ' ');
  const allLabel = `All ${label}${label.endsWith('s') ? '' : 's'}`;
  const canViewOperations =
    selected && tile.interactions?.drill_down?.field === field && onDrillDown && result?.window;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={!values.length}
          aria-label={`Filter ${tile.title} by ${label}`}
        >
          <RiFilter3Line aria-hidden="true" /> {selected || allLabel}{' '}
          <RiArrowDownSLine aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-64 max-w-72 overflow-y-auto">
        <DropdownMenuItem onSelect={() => onChange('')}>
          <span className="min-w-0 flex-1">{allLabel}</span>
          {!selected && <RiCheckLine aria-hidden="true" />}
        </DropdownMenuItem>
        {values.map((value) => (
          <DropdownMenuItem key={value} onSelect={() => onChange(value)}>
            <span className="min-w-0 flex-1 truncate">{value}</span>
            {selected === value && <RiCheckLine aria-hidden="true" />}
          </DropdownMenuItem>
        ))}
        {canViewOperations && (
          <DropdownMenuItem
            onSelect={() => onDrillDown({ field, value: selected, window: result.window })}
          >
            View matching operations <RiArrowRightUpLine aria-hidden="true" />
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function InspectrDashboardRenderer({
  definition,
  datasets = {},
  tileDatasets = {},
  snapshots = {},
  filters,
  onDrillDown
}) {
  const [tileFilters, setTileFilters] = useState({});
  if (definition?.schema_version !== 1) return <p role="alert">Unsupported dashboard version.</p>;
  const unknownCoverage = definition.sections.some((section) =>
    section.tiles.some(
      (tile) => getTileResult(datasets, tile, tileDatasets)?.coverage === 'unknown'
    )
  );
  return (
    <div className="dashboard-renderer">
      {unknownCoverage && (
        <p className="mb-3 text-xs text-muted-foreground" role="note">
          Capture coverage is unknown. Values and trends reflect available captured traffic.
        </p>
      )}
      {definition.sections.map((section) => (
        <section key={section.id}>
          <h2>{section.title}</h2>
          <div className="dashboard-grid" data-columns={section.columns}>
            {section.tiles.map((tile) => {
              const result = getTileResult(datasets, tile, tileDatasets);
              const field = tileFilterField(tile, result);
              const requested = tileFilters[tile.id];
              const selected =
                tile.display?.show_tile_filter &&
                field &&
                requested &&
                result?.rows?.some((row) => String(row[field] ?? '') === requested)
                  ? requested
                  : '';
              const filteredResult = selected
                ? {
                    ...result,
                    rows: result.rows.filter((row) => String(row[field] ?? '') === selected)
                  }
                : result;
              return (
                <div
                  key={tile.id}
                  className="dashboard-rendered-tile"
                  data-height={tile.layout?.height || 'regular'}
                  style={{ '--tile-span': tileSpan(tile, section.columns) }}
                >
                  <StatisticsPanel
                    title={tile.title}
                    controls={
                      <div className="flex flex-wrap items-center gap-2">
                        <SnapshotBindingBadge
                          source={definition.datasets?.[tile.dataset]?.source}
                          snapshots={snapshots}
                        />
                        <TileFilter
                          tile={tile}
                          result={result}
                          selected={selected}
                          onChange={(value) =>
                            setTileFilters((current) => ({ ...current, [tile.id]: value }))
                          }
                          onDrillDown={onDrillDown}
                        />
                      </div>
                    }
                  >
                    <TileContent
                      tile={tile}
                      result={filteredResult}
                      sparklineResult={getSparklineResult(datasets, tile, tileDatasets)}
                      filters={tile.filters || filters || definition.filters}
                    />
                    {['partial', 'unavailable'].includes(result?.coverage) && (
                      <small
                        className="dashboard-tile-coverage"
                        title={
                          ['ranking_metrics_unavailable', 'ranking_metrics_sampled'].includes(
                            result.coverage_details?.reason
                          )
                            ? 'Retained totals do not include all ranking metrics'
                            : result.coverage_details?.reason === 'capture_history_incomplete'
                              ? 'Calculated from the captures still available in this period'
                              : 'Coverage of captured history'
                        }
                      >
                        {
                          {
                            partial:
                              result.coverage_details?.reason === 'ranking_metrics_sampled'
                                ? 'Retained counts · sampled latency'
                                : result.coverage_details?.reason === 'ranking_metrics_unavailable'
                                  ? 'Some ranking metrics unavailable'
                                  : result.coverage_details?.sample_count != null
                                    ? `Partial historical coverage · ${result.coverage_details.sample_count.toLocaleString()} captures`
                                    : 'Partial historical coverage',
                            unavailable: 'Historical data unavailable',
                            unknown: 'Coverage unknown'
                          }[result.coverage]
                        }
                      </small>
                    )}
                    {result?.coverage_details?.reason === 'ranking_metrics_sampled' && (
                      <details className="dashboard-tile-coverage">
                        <summary>Latency from remaining captures</summary>
                        {Object.entries(result.coverage_details.latency_samples || {}).map(
                          ([category, sample]) => (
                            <div key={category}>
                              {category}: {sample.count.toLocaleString()} captures, average{' '}
                              {sample.average_ms.toLocaleString()} ms, P95{' '}
                              {sample.p95_ms.toLocaleString()} ms
                            </div>
                          )
                        )}
                      </details>
                    )}
                  </StatisticsPanel>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
