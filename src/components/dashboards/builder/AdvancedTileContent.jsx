import React from 'react';
import { BarChart } from '../../ui/cartesian-chart.jsx';
import { fieldLabel, formatField } from './model.js';

export function histogramBins(values, binCount = 10) {
  const numbers = values
    .filter((value) => value != null && value !== '' && Number.isFinite(Number(value)))
    .map(Number);
  if (!numbers.length) return [];
  const min = numbers.reduce((a, b) => Math.min(a, b), Infinity);
  const max = numbers.reduce((a, b) => Math.max(a, b), -Infinity);
  if (min === max) return [{ range: String(min), count: numbers.length }];
  const width = (max - min) / binCount;
  const bins = Array.from({ length: binCount }, (_, index) => {
    const start = min + index * width;
    const end = index === binCount - 1 ? max : start + width;
    const label = (n) =>
      Number(n.toPrecision(4)).toLocaleString('en-US', { maximumFractionDigits: 4 });
    return { range: `${label(start)}–${label(end)}`, count: 0 };
  });
  for (const value of numbers) {
    bins[Math.min(binCount - 1, Math.floor((value - min) / width))].count++;
  }
  return bins;
}

export function categoricalGrid(rows, xField, yField, valueField) {
  const x = [];
  const y = [];
  const seenX = new Set();
  const seenY = new Set();
  const cells = new Map();
  for (const row of rows) {
    if (row[xField] == null || row[yField] == null) continue;
    const column = String(row[xField]);
    const line = String(row[yField]);
    if (!seenX.has(column)) {
      seenX.add(column);
      x.push(column);
    }
    if (!seenY.has(line)) {
      seenY.add(line);
      y.push(line);
    }
    // An empty cell still keeps its place on both axes.
    const value = Number(row[valueField]);
    if (row[valueField] == null || !Number.isFinite(value)) continue;
    const key = JSON.stringify([column, line]);
    cells.set(key, (cells.get(key) || 0) + value);
  }
  return { x, y, cells };
}

export default function AdvancedTileContent({ tile, result, compact }) {
  const { bindings = {}, display = {} } = tile;
  const rows = result.rows || [];
  const format = (value) =>
    formatField(
      value,
      result.columns?.[bindings.value],
      display.compact_numbers,
      display.decimal_places
    );
  if (tile.type === 'histogram') {
    const bins = histogramBins(rows.map((row) => row[bindings.value]));
    if (!bins.length) return <p>No numeric observations available.</p>;
    return (
      <BarChart
        className={compact ? 'dashboard-chart dashboard-preview-chart' : 'dashboard-chart'}
        data={bins}
        index="range"
        categories={['count']}
        colors={display.series_color ? [display.series_color] : undefined}
        showLegend={false}
        showGradient={false}
        showTooltip={!compact}
      />
    );
  }
  if (tile.type === 'timeline') {
    const events = rows
      .map((row, index) => ({ row, index, time: Date.parse(row[bindings.time]) }))
      .filter((event) => Number.isFinite(event.time))
      .sort((a, b) => a.time - b.time);
    if (!events.length) return <p>No timestamped events available.</p>;
    return (
      <ol className="dashboard-event-timeline">
        {events.slice(0, 200).map(({ row, index, time }) => (
          <li key={index}>
            <time dateTime={new Date(time).toISOString()}>
              {new Date(time).toISOString().replace('T', ' ').replace('.000Z', ' UTC')}
            </time>
            <span>{String(row[bindings.label] ?? 'Event')}</span>
          </li>
        ))}
        {events.length > 200 && <li>Showing the first 200 events.</li>}
      </ol>
    );
  }
  const { x, y, cells } = categoricalGrid(rows, bindings.x, bindings.y, bindings.value);
  if (!cells.size) return <p>No matching cells available.</p>;
  const columns = x.slice(0, 30);
  const lines = y.slice(0, 30);
  const max = [...cells.values()].reduce((a, b) => Math.max(a, Math.abs(b)), 0);
  const heatmap = tile.type === 'heatmap';
  const showValues = !heatmap || display.show_values !== false;
  const xUnit = result.columns?.[bindings.x]?.unit;
  return (
    <div className="dashboard-visual-grid" data-values={showValues}>
      <table>
        <caption className="sr-only">{heatmap ? 'Heatmap' : 'Matrix'} values</caption>
        <thead>
          {xUnit && (
            <tr>
              <td />
              <th scope="colgroup" colSpan={columns.length}>
                {fieldLabel(bindings.x)} ({xUnit})
              </th>
            </tr>
          )}
          <tr>
            <th scope="col">{fieldLabel(bindings.y)}</th>
            {columns.map((column) => (
              <th scope="col" key={column}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <tr key={line}>
              <th scope="row">{line}</th>
              {columns.map((column) => {
                const value = cells.get(JSON.stringify([column, line]));
                const intensity = max && value != null ? Math.abs(value) / max : 0;
                return (
                  <td
                    key={column}
                    title={
                      showValues
                        ? undefined
                        : `${line}, ${column}: ${value == null ? 'no data' : format(value)}`
                    }
                    style={
                      heatmap && value != null
                        ? {
                            backgroundColor: `color-mix(in srgb, var(--ui-primary, #3868ff) ${Math.round(intensity * 65)}%, var(--ui-background, white))`
                          }
                        : undefined
                    }
                  >
                    <span className={showValues ? undefined : 'sr-only'}>
                      {value == null ? 'N/A' : format(value)}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {!showValues && (
        <div className="dashboard-heatmap-scale">
          <span>{fieldLabel(bindings.value)}</span>
          <span>{format(0)}</span>
          <i aria-hidden="true" />
          <span>{format(max)}</span>
        </div>
      )}
      {(x.length > 30 || y.length > 30) && (
        <small>Showing the first 30 categories on each axis.</small>
      )}
    </div>
  );
}
