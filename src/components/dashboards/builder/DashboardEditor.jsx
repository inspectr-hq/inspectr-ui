import React, { useEffect, useId, useRef, useState } from 'react';
import {
  RiAddLine,
  RiArrowDownLine,
  RiArrowGoBackLine,
  RiArrowGoForwardLine,
  RiArrowUpLine,
  RiDeleteBinLine,
  RiDraggable,
  RiEqualizerLine,
  RiEyeLine,
  RiFileCopyLine,
  RiLayoutGridLine,
  RiMoreFill,
  RiPencilLine,
  RiSaveLine
} from '@remixicon/react';
import { Button } from '../../ui/button.jsx';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../ui/tabs.jsx';
import DashboardTilePicker, { suggestedTiles, TileTypeIcon } from './DashboardTilePicker.jsx';
import DashboardDatasetPicker from './DashboardDatasetPicker.jsx';
import SnapshotBindingBadge from './SnapshotBindingBadge.jsx';
import { TileContent } from './InspectrDashboardRenderer.jsx';
import { getTileResult, useDashboardData } from './useDashboardData.js';
import { useDashboardHistory } from './useDashboardHistory.js';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/card.jsx';
import { Badge } from '../../ui/badge.jsx';
import { Input } from '../../ui/input.jsx';
import { Switch } from '../../ui/switch.jsx';
import { Field, FieldGroup, FieldLabel } from '../../ui/field.jsx';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem
} from '../../ui/select.jsx';
import { Popover, PopoverTrigger, PopoverContent } from '../../ui/popover.jsx';
import { moveItem, newId, tileSpan } from './model.js';
import FilterControls from './FilterControls.jsx';
import './dashboard-builder.css';

const providerLabels = {
  'statistics.overview': 'Request overview',
  'statistics.buckets': 'Requests over time',
  'statistics.aggregate': 'Ranked requests'
};
const tileLabels = {
  metric: 'Metric',
  metric_group: 'Metric group',
  line: 'Line chart',
  percentile: 'Percentile chart',
  bar: 'Bar chart',
  bar_list: 'Ranked list',
  donut: 'Donut chart',
  table: 'Table',
  operation_list: 'Operation list',
  html: 'HTML report',
  markdown: 'Markdown report',
  text: 'Text insight'
};
const tileName = (type) => tileLabels[type] || type.replaceAll('_', ' ');
const sourceDefaults = (type) =>
  type === 'statistics.buckets'
    ? { interval: 'day' }
    : type === 'statistics.aggregate'
      ? { dimension: 'path', limit: 20 }
      : {};
const datasetLabel = (dataset, index, catalog) =>
  (dataset?.source?.type === 'snapshot' &&
    catalog?.savedSnapshots?.[dataset.source.parameters?.snapshot_id]?.name) ||
  catalog?.savedDatasets?.[dataset?.source?.parameters?.dataset_id]?.name ||
  (providerLabels[dataset?.source?.type] || 'Dataset') + ' ' + (index + 1);
const preferredSource = (type) =>
  ['metric', 'metric_group'].includes(type)
    ? 'statistics.overview'
    : ['line', 'percentile', 'bar'].includes(type)
      ? 'statistics.buckets'
      : ['donut', 'bar_list', 'table'].includes(type)
        ? 'statistics.aggregate'
        : null;
const bindingLabels = {
  value: 'Measure',
  values: 'Measures',
  x: 'Horizontal axis',
  series: 'Series',
  category: 'Category',
  columns: 'Columns'
};
const fieldLabel = (field) =>
  ({
    total_requests: 'Total requests',
    average_response_time: 'Average response time',
    avg_ms: 'Average latency',
    p50_ms: 'p50 latency',
    p90_ms: 'p90 latency',
    p95_ms: 'p95 latency',
    p99_ms: 'p99 latency'
  })[field] || field.replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase());

const snapshotOption = (id, output) => `snapshot:${id}:${encodeURIComponent(output)}`;

function snapshotOptions(catalog) {
  return Object.values(catalog.savedSnapshots || {}).flatMap((snapshot) =>
    Object.keys(snapshot.tables || {}).map((output) => ({
      id: snapshot.id,
      output,
      key: snapshotOption(snapshot.id, output),
      label: `${snapshot.name} / ${output}`
    }))
  );
}

function availableFields(dataset, catalog) {
  const source = dataset?.source;
  if (source?.type === 'snapshot') {
    return (
      catalog.savedSnapshots?.[source.parameters?.snapshot_id]?.tables?.[
        source.parameters?.output
      ]?.fields?.map((field) => field.name) || []
    );
  }
  if (source?.type === 'dataset') {
    return (
      catalog.savedDatasets?.[source.parameters?.dataset_id]?.fields?.map((field) => field.name) ||
      []
    );
  }
  const fields = catalog.providers[source?.type]?.fields || [];
  if (source?.type !== 'statistics.aggregate') return fields;
  const dimension = source.parameters?.dimension || 'path';
  return fields.filter((field) => !['path', 'method'].includes(field) || field === dimension);
}

function scopedCatalog(dataset, catalog) {
  const source = dataset?.source;
  const saved =
    source?.type === 'snapshot'
      ? catalog.savedSnapshots?.[source.parameters?.snapshot_id]?.tables?.[
          source.parameters?.output
        ]
      : catalog.savedDatasets?.[source?.parameters?.dataset_id];
  if (!saved) return catalog;
  return {
    ...catalog,
    fields: Object.fromEntries(
      saved.fields.map((field) => [
        field.name,
        { ...field, type: field.type === 'string' ? 'category' : field.type }
      ])
    )
  };
}

function matches(field, kind, catalog) {
  const type = catalog.fields[field]?.type;
  return (
    kind === 'field' ||
    type === kind ||
    (kind === 'category_or_time' && ['category', 'time'].includes(type))
  );
}

function matchesTile(field, kind, type, catalog) {
  if (type === 'percentile' && kind === 'number')
    return ['p50_ms', 'p90_ms', 'p95_ms', 'p99_ms'].includes(field);
  return matches(field, kind, catalog);
}

function defaultTile(type, definition, catalog) {
  const entries = Object.entries(definition.datasets);
  const preferred = preferredSource(type);
  const entry = entries.find(([, dataset]) => dataset.source.type === preferred) || entries[0];
  const tile = { id: newId(), type, title: tileName(type) };
  if (type === 'text') return { ...tile, text: '' };
  if (type === 'markdown') return { ...tile, markdown: '## API report\n\nWrite your report here.' };
  if (type === 'html')
    return { ...tile, html: '<h2>API report</h2><p>Write your report here.</p>' };
  if (type === 'operation_list') return tile;
  if (!entry) return { ...tile, dataset: '', bindings: {} };
  return { ...tile, dataset: entry[0], bindings: defaultBindings(type, entry[1], catalog) };
}

function defaultBindings(type, dataset, catalog) {
  const fields = availableFields(dataset, catalog);
  catalog = scopedCatalog(dataset, catalog);
  const bindings = {};
  for (const [key, kind] of Object.entries(catalog.tiles[type] || {})) {
    const plural = kind.endsWith('s');
    const expected = plural ? kind.slice(0, -1) : kind;
    const choices = fields.filter((field) => matchesTile(field, expected, type, catalog));
    bindings[key] = plural ? choices.slice(0, 3) : choices[0] || '';
  }
  return bindings;
}

function Choice({ label, value, options, onChange }) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value || undefined} onValueChange={onChange}>
        <SelectTrigger id={id} aria-label={label}>
          <SelectValue placeholder="Select an option" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map(([key, name]) => (
              <SelectItem key={key} value={key}>
                {name}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  );
}

function TextField({ label, value, onChange, ...props }) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        value={value || ''}
        onChange={(event) => onChange(event.target.value)}
        {...props}
      />
    </Field>
  );
}

function SegmentedOptions({
  label,
  groupLabel = label,
  value,
  options,
  onChange,
  description,
  disabledOption
}) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <div className="dashboard-segmented-options" role="group" aria-label={groupLabel}>
        {options.map(([option, text]) => (
          <Button
            key={option}
            size="sm"
            variant={value === option ? 'secondary' : 'ghost'}
            aria-pressed={value === option}
            disabled={disabledOption?.(option)}
            onClick={() => onChange(option)}
          >
            {text}
          </Button>
        ))}
      </div>
      {description && <small>{description}</small>}
    </Field>
  );
}

function DisplayToggle({ label, description, checked, onChange }) {
  const id = useId();
  return (
    <div className="dashboard-display-toggle">
      <div>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {description && <small>{description}</small>}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

function DisplayOptions({ tile, sourceType, onChange }) {
  const display = tile.display || {};
  const update = (patch) => {
    const next = Object.fromEntries(
      Object.entries({ ...display, ...patch }).filter(([, value]) => value !== undefined)
    );
    onChange({ ...tile, display: next });
  };
  const metric = ['metric', 'metric_group'].includes(tile.type);
  const chart = ['line', 'bar', 'percentile', 'donut'].includes(tile.type);
  if (['text', 'operation_list', 'html', 'markdown'].includes(tile.type)) return null;
  return (
    <div className="dashboard-display-options">
      {metric && sourceType === 'statistics.overview' && (
        <DisplayToggle
          label="Show trend"
          description="Compare with the previous period when coverage is complete."
          checked={display.show_trend !== false}
          onChange={(show_trend) => update({ show_trend })}
        />
      )}
      {chart && (
        <DisplayToggle
          label="Show legend"
          description="Label chart series and groups."
          checked={display.show_legend !== false}
          onChange={(show_legend) => update({ show_legend })}
        />
      )}
      {['line', 'bar', 'percentile'].includes(tile.type) && (
        <DisplayToggle
          label="Show gridlines"
          checked={display.show_gridlines !== false}
          onChange={(value) => update({ show_gridlines: value ? undefined : false })}
        />
      )}
      {['line', 'percentile'].includes(tile.type) && (
        <>
          <Choice
            label="Line style"
            value={display.line_style || 'linear'}
            options={[
              ['linear', 'Linear'],
              ['monotone', 'Smooth'],
              ['step', 'Stepped']
            ]}
            onChange={(value) => update({ line_style: value === 'linear' ? undefined : value })}
          />
          <DisplayToggle
            label="Show data points"
            checked={Boolean(display.show_points)}
            onChange={(value) => update({ show_points: value || undefined })}
          />
        </>
      )}
      {tile.type === 'bar' && (
        <Choice
          label="Bar orientation"
          value={display.bar_orientation || 'vertical'}
          options={[
            ['vertical', 'Vertical'],
            ['horizontal', 'Horizontal']
          ]}
          onChange={(value) =>
            update({ bar_orientation: value === 'vertical' ? undefined : value })
          }
        />
      )}
      {['bar', 'bar_list'].includes(tile.type) && (
        <DisplayToggle
          label="Show values"
          checked={display.show_values ?? tile.type === 'bar_list'}
          onChange={(value) =>
            update({ show_values: value === (tile.type === 'bar_list') ? undefined : value })
          }
        />
      )}
      {tile.type === 'donut' && (
        <DisplayToggle
          label="Show center total"
          checked={display.show_total !== false}
          onChange={(value) => update({ show_total: value ? undefined : false })}
        />
      )}
      <DisplayToggle
        label="Compact numbers"
        description="Display 12.4k instead of 12,400."
        checked={Boolean(display.compact_numbers)}
        onChange={(compact_numbers) => update({ compact_numbers })}
      />
      <Choice
        label="Decimal places"
        value={display.decimal_places == null ? 'auto' : String(display.decimal_places)}
        options={[
          ['auto', 'Automatic'],
          ...Array.from({ length: 7 }, (_, index) => [String(index), String(index)])
        ]}
        onChange={(value) =>
          update({ decimal_places: value === 'auto' ? undefined : Number(value) })
        }
      />
      {(chart || tile.type === 'bar_list') && (
        <Choice
          label="Series color"
          value={display.series_color || 'blue'}
          options={[
            ['blue', 'Inspectr blue'],
            ['teal', 'Teal'],
            ['purple', 'Purple'],
            ['orange', 'Orange']
          ]}
          onChange={(series_color) => update({ series_color })}
        />
      )}
      {tile.type === 'table' && (
        <>
          <DisplayToggle
            label="Show column headers"
            checked={display.show_headers !== false}
            onChange={(show_headers) => update({ show_headers })}
          />
          <Choice
            label="Row density"
            value={display.row_density || 'comfortable'}
            options={[
              ['comfortable', 'Comfortable'],
              ['compact', 'Compact']
            ]}
            onChange={(row_density) => update({ row_density })}
          />
        </>
      )}
    </div>
  );
}

function TileSettings({
  tile,
  section,
  sections,
  datasets,
  catalog,
  onChange,
  onTypeChange,
  onMove,
  onDuplicate,
  canDuplicate,
  dashboardFilters,
  client,
  tags,
  activeTab,
  onTabChange,
  onRemove,
  onSelectSaved,
  onSelectSnapshot
}) {
  const fields = availableFields(datasets[tile.dataset], catalog);
  const bindingCatalog = scopedCatalog(datasets[tile.dataset], catalog);
  const datasetOptions = [
    ...Object.entries(datasets).map(([id, dataset], index) => ({
      key: id,
      label: datasetLabel(dataset, index, catalog),
      source: dataset.source
    })),
    ...Object.values(catalog.savedDatasets || {})
      .filter(
        (saved) =>
          !Object.values(datasets).some(
            (entry) => entry.source?.parameters?.dataset_id === saved.id
          )
      )
      .map((saved) => ({
        key: `saved:${saved.id}`,
        label: saved.name,
        source: { type: 'dataset', parameters: { dataset_id: saved.id, values: {} } }
      })),
    ...snapshotOptions(catalog)
      .filter(
        (option) =>
          !Object.values(datasets).some(
            (entry) =>
              entry.source?.type === 'snapshot' &&
              entry.source.parameters?.snapshot_id === option.id &&
              entry.source.parameters?.output === option.output
          )
      )
      .map((option) => ({
        key: option.key,
        label: option.label,
        source: { type: 'snapshot', parameters: { snapshot_id: option.id, output: option.output } }
      }))
  ]
    .filter((option) => option.source)
    .map((option) => {
      const dataset = { source: option.source };
      const sourceCatalog = scopedCatalog(dataset, catalog);
      const { type, parameters = {} } = option.source;
      const saved = catalog.savedDatasets?.[parameters.dataset_id];
      const snapshot = catalog.savedSnapshots?.[parameters.snapshot_id];
      const created = snapshot?.created_at ? new Date(snapshot.created_at) : null;
      const detailLabel =
        type === 'dataset' && saved?.definition
          ? saved.definition.kind === 'sql'
            ? 'Custom query'
            : 'Built-in statistics'
          : type === 'snapshot' && created && !Number.isNaN(created.getTime())
            ? `Created ${created.toLocaleDateString()}`
            : undefined;
      return {
        ...option,
        label:
          providerLabels[type] ||
          (type === 'snapshot' && snapshot
            ? `${snapshot.name} / ${parameters.output}`
            : option.label),
        detailLabel,
        fields: availableFields(dataset, catalog).map((name) => ({
          ...sourceCatalog.fields[name],
          name
        }))
      };
    });
  const tileIndex = section.tiles.findIndex((entry) => entry.id === tile.id);
  return (
    <Card className="dashboard-inspector">
      <CardHeader>
        <CardDescription>Tile settings</CardDescription>
        <CardTitle>{tile.title || tileName(tile.type)}</CardTitle>
      </CardHeader>
      <Tabs value={activeTab} onValueChange={onTabChange}>
        <TabsList className="dashboard-inspector-tabs">
          <TabsTrigger value="data">Data</TabsTrigger>
          <TabsTrigger value="display">Display</TabsTrigger>
          <TabsTrigger value="layout">Layout</TabsTrigger>
        </TabsList>
        <TabsContent value="data">
          <CardContent>
            <FieldGroup>
              {tile.type === 'text' ? (
                <Field>
                  <FieldLabel htmlFor="dashboard-insight-text">Text</FieldLabel>
                  <textarea
                    id="dashboard-insight-text"
                    className="rounded-md border border-input bg-background p-2 text-ui"
                    value={tile.text || ''}
                    onChange={(event) => onChange({ ...tile, text: event.target.value })}
                  />
                </Field>
              ) : tile.type === 'markdown' ? (
                <Field>
                  <FieldLabel htmlFor="dashboard-markdown-report">Markdown source</FieldLabel>
                  <textarea
                    id="dashboard-markdown-report"
                    className="rounded-md border border-input bg-background p-2 font-mono text-ui"
                    rows={12}
                    maxLength={65536}
                    value={tile.markdown || ''}
                    onChange={(event) => onChange({ ...tile, markdown: event.target.value })}
                  />
                  <small>
                    Headings, tables, lists and code blocks are supported. Embedded HTML is
                    disabled.
                  </small>
                </Field>
              ) : tile.type === 'html' ? (
                <Field>
                  <FieldLabel htmlFor="dashboard-html-report">HTML source</FieldLabel>
                  <textarea
                    id="dashboard-html-report"
                    className="rounded-md border border-input bg-background p-2 font-mono text-ui"
                    rows={12}
                    maxLength={65536}
                    value={tile.html || ''}
                    onChange={(event) => onChange({ ...tile, html: event.target.value })}
                  />
                  <small>
                    Static HTML and inline CSS are supported. Scripts and external resources are
                    blocked.
                  </small>
                </Field>
              ) : tile.type === 'operation_list' ? (
                <>
                  <Choice
                    label="Operations"
                    value={tile.operation_list?.mode || 'recent'}
                    options={[
                      ['recent', 'Recent requests'],
                      ['errors', 'HTTP errors']
                    ]}
                    onChange={(mode) =>
                      onChange({ ...tile, operation_list: { ...tile.operation_list, mode } })
                    }
                  />
                  <Choice
                    label="Maximum rows"
                    value={String(tile.operation_list?.limit || 10)}
                    options={['5', '10', '20', '50'].map((value) => [value, value])}
                    onChange={(limit) =>
                      onChange({
                        ...tile,
                        operation_list: { ...tile.operation_list, limit: Number(limit) }
                      })
                    }
                  />
                </>
              ) : (
                <>
                  <div className="dashboard-dataset-field">
                    <span className="dashboard-dataset-field-label">Dataset</span>
                    <DashboardDatasetPicker
                      value={tile.dataset}
                      options={datasetOptions}
                      client={client}
                      filters={tile.filters || dashboardFilters}
                      onChange={(dataset) => {
                        if (dataset.startsWith('snapshot:')) {
                          const option = snapshotOptions(catalog).find(
                            (item) => item.key === dataset
                          );
                          if (option) onSelectSnapshot(option.id, option.output);
                          return;
                        }
                        if (dataset.startsWith('saved:')) {
                          onSelectSaved(dataset.slice(6));
                          return;
                        }
                        onChange({
                          ...tile,
                          dataset,
                          interactions: undefined,
                          bindings: defaultBindings(tile.type, datasets[dataset], catalog)
                        });
                      }}
                    />
                    <SnapshotBindingBadge
                      source={datasets[tile.dataset]?.source}
                      snapshots={catalog.savedSnapshots}
                      explain
                    />
                  </div>
                  {Object.entries(catalog.tiles[tile.type] || {}).map(([key, kind]) => {
                    const plural = kind.endsWith('s');
                    const expected = plural ? kind.slice(0, -1) : kind;
                    const choices = fields.filter((field) =>
                      matchesTile(field, expected, tile.type, bindingCatalog)
                    );
                    const value = tile.bindings?.[key];
                    return plural ? (
                      <Field key={key}>
                        <FieldLabel htmlFor={'binding-' + key}>
                          {bindingLabels[key] || key}
                        </FieldLabel>
                        <select
                          id={'binding-' + key}
                          multiple
                          value={value || []}
                          className="rounded-md border border-input bg-background p-2 text-ui"
                          onChange={(event) =>
                            onChange({
                              ...tile,
                              bindings: {
                                ...tile.bindings,
                                [key]: [...event.target.selectedOptions].map(
                                  (option) => option.value
                                )
                              }
                            })
                          }
                        >
                          {choices.map((field) => (
                            <option key={field} value={field}>
                              {fieldLabel(field)}
                            </option>
                          ))}
                        </select>
                      </Field>
                    ) : (
                      <Choice
                        key={key}
                        label={bindingLabels[key] || key}
                        value={value}
                        options={choices.map((field) => [field, fieldLabel(field)])}
                        onChange={(field) =>
                          onChange({ ...tile, bindings: { ...tile.bindings, [key]: field } })
                        }
                      />
                    );
                  })}
                  {catalog.interactions?.drill_down?.tiles.includes(tile.type) &&
                    datasets[tile.dataset]?.source.type === 'statistics.aggregate' && (
                      <Field>
                        <FieldLabel className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={Boolean(tile.interactions?.drill_down)}
                            onChange={(event) =>
                              onChange({
                                ...tile,
                                interactions: event.target.checked
                                  ? {
                                      drill_down: {
                                        field:
                                          datasets[tile.dataset].source.parameters?.dimension ||
                                          'path'
                                      }
                                    }
                                  : undefined
                              })
                            }
                          />
                          Enable operation drill-down
                        </FieldLabel>
                      </Field>
                    )}
                </>
              )}
            </FieldGroup>
          </CardContent>
        </TabsContent>
        <TabsContent value="display">
          <CardContent>
            <FieldGroup>
              <TextField
                label="Tile title"
                value={tile.title}
                onChange={(title) => onChange({ ...tile, title })}
              />
              <DisplayOptions
                tile={tile}
                sourceType={datasets[tile.dataset]?.source.type}
                onChange={onChange}
              />
              <Field>
                <FieldLabel>Visualization</FieldLabel>
                <div className="dashboard-visualization-options">
                  {Object.keys(catalog.tiles).map((type) => (
                    <Button
                      key={type}
                      variant={tile.type === type ? 'secondary' : 'outline'}
                      aria-pressed={tile.type === type}
                      onClick={() => type !== tile.type && onTypeChange(type)}
                    >
                      <TileTypeIcon type={type} />
                      {tileName(type)}
                    </Button>
                  ))}
                </div>
              </Field>
            </FieldGroup>
          </CardContent>
        </TabsContent>
        <TabsContent value="layout">
          <CardContent>
            <FieldGroup>
              <SegmentedOptions
                label="Width"
                groupLabel="Tile width"
                value={tile.layout?.width || '1'}
                options={[
                  ['1', '1 col'],
                  ['2', '2 col'],
                  ['full', 'Full']
                ]}
                disabledOption={(width) => width === '2' && section.columns < 2}
                onChange={(width) => onChange({ ...tile, layout: { ...tile.layout, width } })}
                description="Tiles snap to the section grid."
              />
              <Choice
                label="Height"
                value={tile.layout?.height || 'regular'}
                options={[
                  ['compact', 'Compact'],
                  ['regular', 'Regular'],
                  ['tall', 'Tall']
                ]}
                onChange={(height) => onChange({ ...tile, layout: { ...tile.layout, height } })}
              />
              <Choice
                label="Section"
                value={section.id}
                options={sections.map((item) => [item.id, item.title || 'Untitled section'])}
                onChange={(id) => onMove(id)}
              />
              {datasets[tile.dataset]?.source.type === 'snapshot' ? (
                <p className="text-sm text-muted-foreground">
                  Snapshot data is fixed. Dashboard and tile time filters do not change it.
                </p>
              ) : (
                <>
                  <div className="dashboard-override">
                    <div>
                      <FieldLabel htmlFor="tile-filter-override">
                        Override dashboard filters
                      </FieldLabel>
                      <small>Use this tile’s filters instead of the top bar.</small>
                    </div>
                    <Switch
                      id="tile-filter-override"
                      checked={Boolean(tile.filters)}
                      onCheckedChange={(checked) => {
                        if (checked) onChange({ ...tile, filters: { ...dashboardFilters } });
                        else {
                          const { filters, ...rest } = tile;
                          onChange(rest);
                        }
                      }}
                    />
                  </div>
                  {tile.filters && (
                    <FilterControls
                      filters={tile.filters}
                      tags={tags}
                      onChange={(filters) => onChange({ ...tile, filters })}
                    />
                  )}
                </>
              )}
              <div className="dashboard-actions">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!tileIndex}
                  onClick={() => onMove(section.id, -1)}
                >
                  Move up
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={tileIndex === section.tiles.length - 1}
                  onClick={() => onMove(section.id, 1)}
                >
                  Move down
                </Button>
              </div>
              <div className="dashboard-actions">
                <Button size="sm" variant="outline" disabled={!canDuplicate} onClick={onDuplicate}>
                  <RiFileCopyLine /> Duplicate
                </Button>
                <Button size="sm" variant="destructiveOutline" onClick={onRemove}>
                  <RiDeleteBinLine /> Delete
                </Button>
              </div>
            </FieldGroup>
          </CardContent>
        </TabsContent>
      </Tabs>
    </Card>
  );
}

export default function DashboardEditor({
  definition,
  catalog: baseCatalog,
  onChange,
  onSave,
  onCancel,
  error,
  saving,
  preview,
  client
}) {
  const history = useDashboardHistory(definition, onChange);
  const [savedDatasets, setSavedDatasets] = useState([]);
  const [savedSnapshots, setSavedSnapshots] = useState([]);
  const catalog = {
    ...baseCatalog,
    savedDatasets: Object.fromEntries(savedDatasets.map((item) => [item.id, item])),
    savedSnapshots: Object.fromEntries(savedSnapshots.map((item) => [item.id, item]))
  };
  useEffect(() => {
    if (!client?.analytics) return undefined;
    let active = true;
    client.analytics
      .list()
      .then((items) => {
        if (active) setSavedDatasets(items || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [client]);
  useEffect(() => {
    if (!client?.analytics?.listSnapshots) return undefined;
    let active = true;
    client.analytics
      .listSnapshots()
      .then((items) => {
        if (active) setSavedSnapshots(items || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [client]);
  const datasets = useDashboardData(client, definition, definition.filters);
  const [selectedId, setSelectedId] = useState(
    () => definition.sections.flatMap((section) => section.tiles)[0]?.id || null
  );
  const [dragId, setDragId] = useState(null);
  const [dropTarget, setDropTarget] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [settingsSection, setSettingsSection] = useState(null);
  const [notice, setNotice] = useState('');
  const [activeTab, setActiveTab] = useState('data');
  const [focusRequest, setFocusRequest] = useState(0);
  const [tags, setTags] = useState([]);
  const settingsRef = useRef(null);
  useEffect(() => {
    const handleHistoryShortcut = (event) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || saving) return;
      const key = event.key.toLowerCase();
      if (key === 'z' || (key === 'y' && !event.shiftKey)) {
        event.preventDefault();
        if (key === 'y' || event.shiftKey) history.redo();
        else history.undo();
      }
    };
    document.addEventListener('keydown', handleHistoryShortcut);
    return () => document.removeEventListener('keydown', handleHistoryShortcut);
  }, [history, saving]);
  useEffect(() => {
    let active = true;
    const request = client?.operations?.listTags?.();
    if (request) {
      request
        .then((response) => active && setTags(response.tags || []))
        .catch(() => active && setTags([]));
    }
    return () => {
      active = false;
    };
  }, [client]);
  useEffect(() => {
    if (focusRequest)
      settingsRef.current?.querySelector('[role="tab"][data-state="active"]')?.focus();
  }, [focusRequest]);
  const update = (patch) => history.change({ ...definition, ...patch });
  const selectedSection = definition.sections.find((section) =>
    section.tiles.some((tile) => tile.id === selectedId)
  );
  const selectedTile = selectedSection?.tiles.find((tile) => tile.id === selectedId);
  const tileCount = definition.sections.reduce((sum, section) => sum + section.tiles.length, 0);
  const selectTile = (id) => {
    setSelectedId(id);
    setActiveTab('data');
  };
  const configureTile = (id) => {
    selectTile(id);
    setFocusRequest((count) => count + 1);
  };
  const duplicateTile = (section, tile) => {
    if (tileCount >= 32) return;
    const copy = {
      ...structuredClone(tile),
      id: newId(),
      title: `${tile.title || tileName(tile.type)} copy`
    };
    const tiles = [...section.tiles];
    tiles.splice(tiles.findIndex((entry) => entry.id === tile.id) + 1, 0, copy);
    updateSection(section.id, { tiles });
    selectTile(copy.id);
  };
  const removeTile = (section, tile) => {
    updateSection(section.id, { tiles: section.tiles.filter((entry) => entry.id !== tile.id) });
    if (selectedId === tile.id) setSelectedId(null);
  };
  const updateSection = (id, patch) =>
    update({
      sections: definition.sections.map((section) =>
        section.id === id ? { ...section, ...patch } : section
      )
    });
  const prepareTile = (preset) => {
    let nextDatasets = definition.datasets;
    const source = preset.source || preferredSource(preset.type);
    let datasetId = Object.keys(nextDatasets).find((id) => {
      const current = nextDatasets[id].source;
      return (
        current.type === source &&
        (source !== 'statistics.aggregate' || (current.parameters?.dimension || 'path') === 'path')
      );
    });
    if (source && !datasetId) {
      if (Object.keys(nextDatasets).length >= 16) {
        setNotice('The dashboard has reached the dataset limit. Remove an unused dataset first.');
        return null;
      }
      const id = newId();
      datasetId = id;
      nextDatasets = {
        ...nextDatasets,
        [id]: { source: { type: source, parameters: sourceDefaults(source) } }
      };
    }
    const tile = defaultTile(preset.type, { datasets: nextDatasets }, catalog);
    if (datasetId) {
      tile.dataset = datasetId;
      tile.bindings = defaultBindings(preset.type, nextDatasets[datasetId], catalog);
    }
    if (preset.bindings) tile.bindings = preset.bindings;
    if (preset.operationMode) tile.operation_list = { mode: preset.operationMode };
    if (preset.title) tile.title = preset.title;
    setNotice('');
    return { tile, datasets: nextDatasets };
  };
  const insert = (section, preset) => {
    const prepared = prepareTile(preset);
    if (!prepared) return;
    const { tile, datasets: nextDatasets } = prepared;
    update({
      datasets: nextDatasets,
      sections: definition.sections.map((item) =>
        item.id === section.id ? { ...item, tiles: [...item.tiles, tile] } : item
      )
    });
    selectTile(tile.id);
  };
  const changeTile = (next) =>
    updateSection(selectedSection.id, {
      tiles: selectedSection.tiles.map((tile) => (tile.id === next.id ? next : tile))
    });
  const changeTileType = (type) => {
    const prepared = prepareTile({ type });
    if (!prepared) return;
    const next = {
      ...prepared.tile,
      id: selectedTile.id,
      title: selectedTile.title,
      ...(selectedTile.layout && { layout: selectedTile.layout }),
      ...(selectedTile.filters && { filters: selectedTile.filters })
    };
    update({
      datasets: prepared.datasets,
      sections: definition.sections.map((section) =>
        section.id === selectedSection.id
          ? { ...section, tiles: section.tiles.map((tile) => (tile.id === next.id ? next : tile)) }
          : section
      )
    });
  };
  const move = (id, destination, target = null, after = false) => {
    const source = definition.sections.find((section) =>
      section.tiles.some((tile) => tile.id === id)
    );
    const tile = source?.tiles.find((entry) => entry.id === id);
    if (
      !tile ||
      !definition.sections.some((section) => section.id === destination) ||
      target === id
    )
      return;
    const sections = definition.sections.map((section) => {
      const tiles = section.tiles.filter((entry) => entry.id !== id);
      if (section.id === destination) {
        const index = target ? tiles.findIndex((entry) => entry.id === target) : -1;
        tiles.splice(index < 0 ? tiles.length : index + (after ? 1 : 0), 0, tile);
      }
      return { ...section, tiles };
    });
    update({ sections });
    setSelectedId(id);
  };
  const moveSelected = (destination, offset) => {
    if (offset == null) return move(selectedId, destination);
    const index = selectedSection.tiles.findIndex((tile) => tile.id === selectedId);
    const target = selectedSection.tiles[index + offset];
    if (target) move(selectedId, destination, target.id, offset > 0);
  };
  const updateDataset = (id, source) =>
    update({ datasets: { ...definition.datasets, [id]: { source } } });
  const removeDataset = (id) => {
    const datasets = { ...definition.datasets };
    delete datasets[id];
    update({ datasets });
  };
  return (
    <div className="dashboard-editor" onBlurCapture={history.endTyping}>
      <header className="dashboard-editor-header">
        <div>
          <p>Dashboards / Editing</p>
          {editingName ? (
            <TextField
              label="Dashboard name"
              value={definition.name}
              onChange={(name) => update({ name })}
              autoFocus
              onBlur={() => setEditingName(false)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur();
              }}
            />
          ) : (
            <div className="dashboard-actions">
              <h1>{definition.name || 'Untitled dashboard'}</h1>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label="Edit dashboard name"
                onClick={() => setEditingName(true)}
              >
                <RiPencilLine />
              </Button>
            </div>
          )}
        </div>
        <div className="dashboard-actions">
          <div className="dashboard-history-actions" role="group" aria-label="Edit history">
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Undo"
              title="Undo (Ctrl or Cmd+Z)"
              disabled={!history.canUndo || saving}
              onClick={history.undo}
            >
              <RiArrowGoBackLine aria-hidden="true" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Redo"
              title="Redo (Ctrl or Cmd+Shift+Z)"
              disabled={!history.canRedo || saving}
              onClick={history.redo}
            >
              <RiArrowGoForwardLine aria-hidden="true" />
            </Button>
          </div>
          <Button variant="outline" size="sm" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowPreview(!showPreview)}>
            {showPreview ? <RiPencilLine aria-hidden="true" /> : <RiEyeLine aria-hidden="true" />}
            {showPreview ? 'Edit' : 'Preview'}
          </Button>
          <Button size="sm" onClick={onSave} disabled={saving}>
            <RiSaveLine aria-hidden="true" />
            Save dashboard
          </Button>
        </div>
      </header>
      {error && <p role="alert">{error}</p>}
      <section className="dashboard-filter-bar" aria-label="Dashboard filters">
        <FilterControls
          filters={definition.filters}
          tags={tags}
          onChange={(filters) => update({ filters })}
        />
      </section>
      {showPreview ? (
        preview
      ) : (
        <>
          <div className="dashboard-editor-workspace">
            <main className="dashboard-canvas" aria-label="Dashboard canvas">
              <div className="dashboard-actions">
                <h2>Canvas</h2>
                <Badge variant="outline">{tileCount} tiles</Badge>
              </div>
              {definition.sections.map((section, index) => (
                <section
                  key={section.id}
                  className="dashboard-canvas-section"
                  onDragOver={(event) => {
                    if (dragId) event.preventDefault();
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (dragId) move(dragId, section.id);
                    setDragId(null);
                  }}
                >
                  <div className="dashboard-canvas-heading">
                    <div className="dashboard-section-title">
                      <h3>{section.title || 'Untitled section'}</h3>
                      <Badge variant="secondary">{section.tiles.length}</Badge>
                    </div>
                    <div className="dashboard-actions">
                      <DashboardTilePicker
                        disabled={tileCount >= 32}
                        catalog={catalog}
                        onInsert={(preset) => insert(section, preset)}
                      />
                      <Popover
                        open={settingsSection === section.id}
                        onOpenChange={(open) =>
                          setSettingsSection((current) =>
                            open ? section.id : current === section.id ? null : current
                          )
                        }
                      >
                        <PopoverTrigger asChild>
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            aria-label={`Section actions for ${section.title || 'Untitled section'}`}
                          >
                            <RiMoreFill aria-hidden="true" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent
                          align="end"
                          className="dashboard-section-popover"
                          aria-label="Section settings"
                        >
                          <FieldGroup>
                            <h4>Section settings</h4>
                            <TextField
                              label="Section title"
                              value={section.title}
                              onChange={(title) => updateSection(section.id, { title })}
                            />
                            <SegmentedOptions
                              label="Columns"
                              value={String(section.columns)}
                              options={[1, 2, 3].map((n) => [String(n), `${n} col`])}
                              onChange={(columns) =>
                                updateSection(section.id, { columns: Number(columns) })
                              }
                              description="Tiles snap to the section grid."
                            />
                            <div className="dashboard-actions">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={!index}
                                onClick={() =>
                                  update({ sections: moveItem(definition.sections, index, -1) })
                                }
                              >
                                <RiArrowUpLine /> Move section up
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={index === definition.sections.length - 1}
                                onClick={() =>
                                  update({ sections: moveItem(definition.sections, index, 1) })
                                }
                              >
                                <RiArrowDownLine /> Move section down
                              </Button>
                              <Button
                                size="sm"
                                variant="destructiveOutline"
                                onClick={() => {
                                  update({
                                    sections: definition.sections.filter(
                                      (item) => item.id !== section.id
                                    )
                                  });
                                  setSettingsSection(null);
                                }}
                              >
                                <RiDeleteBinLine /> Remove section
                              </Button>
                            </div>
                          </FieldGroup>
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>
                  <div className="dashboard-canvas-grid" style={{ '--columns': section.columns }}>
                    {section.tiles.map((tile) => (
                      <div
                        key={tile.id}
                        className="dashboard-tile-wrap"
                        data-height={tile.layout?.height || 'regular'}
                        style={{ '--tile-span': tileSpan(tile, section.columns) }}
                        draggable
                        onDragStart={(event) => {
                          event.dataTransfer.effectAllowed = 'move';
                          event.dataTransfer.setData('text/plain', tile.id);
                          setDragId(tile.id);
                        }}
                        onDragEnd={() => {
                          setDragId(null);
                          setDropTarget(null);
                        }}
                        onDragOver={(event) => {
                          if (dragId) {
                            event.preventDefault();
                            event.stopPropagation();
                            const bounds = event.currentTarget.getBoundingClientRect();
                            setDropTarget({
                              id: tile.id,
                              after: event.clientX > bounds.left + bounds.width / 2
                            });
                          }
                        }}
                        onDrop={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          const bounds = event.currentTarget.getBoundingClientRect();
                          if (dragId)
                            move(
                              dragId,
                              section.id,
                              tile.id,
                              event.clientX > bounds.left + bounds.width / 2
                            );
                          setDragId(null);
                          setDropTarget(null);
                        }}
                        data-drop={
                          dragId && dropTarget?.id === tile.id && dragId !== tile.id
                            ? dropTarget.after
                              ? 'after'
                              : 'before'
                            : undefined
                        }
                        data-dragging={dragId === tile.id || undefined}
                      >
                        <Card
                          className={
                            'dashboard-tile-card' + (selectedId === tile.id ? ' is-selected' : '')
                          }
                        >
                          <div className="dashboard-tile-header">
                            <button
                              type="button"
                              className="dashboard-tile-select"
                              aria-pressed={selectedId === tile.id}
                              onClick={() => selectTile(tile.id)}
                            >
                              <RiDraggable aria-hidden="true" />
                              <span>{tile.title || tileName(tile.type)}</span>
                            </button>
                            <SnapshotBindingBadge
                              source={definition.datasets[tile.dataset]?.source}
                              snapshots={catalog.savedSnapshots}
                            />
                            <div className="dashboard-tile-toolbar" aria-label="Tile actions">
                              <Button
                                size="icon-sm"
                                variant="ghost"
                                aria-label="Duplicate tile"
                                title="Duplicate"
                                disabled={tileCount >= 32}
                                onClick={() => duplicateTile(section, tile)}
                              >
                                <RiFileCopyLine />
                              </Button>
                              <Button
                                size="icon-sm"
                                variant="ghost"
                                aria-label="Configure tile"
                                title="Configure"
                                onClick={() => configureTile(tile.id)}
                              >
                                <RiEqualizerLine />
                              </Button>
                              <Button
                                size="icon-sm"
                                variant="ghost"
                                aria-label="Delete tile"
                                title="Delete"
                                onClick={() => removeTile(section, tile)}
                              >
                                <RiDeleteBinLine />
                              </Button>
                            </div>
                          </div>
                          <div className="dashboard-tile-visual" inert>
                            {client || ['text', 'html', 'markdown'].includes(tile.type) ? (
                              <TileContent
                                tile={tile}
                                result={getTileResult(datasets, tile)}
                                filters={tile.filters || definition.filters}
                                compact
                              />
                            ) : (
                              <p>Preview unavailable</p>
                            )}
                          </div>
                        </Card>
                      </div>
                    ))}
                  </div>
                  {!section.tiles.length && (
                    <div className="dashboard-canvas-empty">
                      <RiLayoutGridLine aria-hidden="true" />
                      <strong>Start this section with a useful signal</strong>
                      <p>Choose a suggested tile or browse the full library.</p>
                      <div className="dashboard-empty-suggestions">
                        {suggestedTiles(catalog).map((preset) => (
                          <Button
                            key={preset.title}
                            size="sm"
                            variant="outline"
                            disabled={tileCount >= 32}
                            onClick={() => insert(section, preset)}
                          >
                            <RiAddLine data-icon="inline-start" /> {preset.title}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              ))}
              <Button
                variant="outline"
                onClick={() =>
                  update({
                    sections: [
                      ...definition.sections,
                      { id: newId(), title: 'New section', columns: 2, tiles: [] }
                    ]
                  })
                }
                disabled={definition.sections.length >= 12}
              >
                <RiAddLine /> Add section
              </Button>
            </main>
            <aside ref={settingsRef} aria-label="Selected tile settings">
              {selectedTile ? (
                <TileSettings
                  tile={selectedTile}
                  section={selectedSection}
                  sections={definition.sections}
                  datasets={definition.datasets}
                  catalog={catalog}
                  client={client}
                  onChange={changeTile}
                  onSelectSnapshot={(snapshotId, output) => {
                    const id = newId();
                    const dataset = {
                      source: { type: 'snapshot', parameters: { snapshot_id: snapshotId, output } }
                    };
                    const updated = {
                      ...selectedTile,
                      dataset: id,
                      interactions: undefined,
                      bindings: defaultBindings(selectedTile.type, dataset, catalog)
                    };
                    const sections = definition.sections.map((section) => ({
                      ...section,
                      tiles: section.tiles.map((tile) => (tile.id === updated.id ? updated : tile))
                    }));
                    update({ datasets: { ...definition.datasets, [id]: dataset }, sections });
                  }}
                  onSelectSaved={(savedId) => {
                    const id = newId();
                    const dataset = {
                      source: { type: 'dataset', parameters: { dataset_id: savedId, values: {} } }
                    };
                    const updated = {
                      ...selectedTile,
                      dataset: id,
                      interactions: undefined,
                      bindings: defaultBindings(selectedTile.type, dataset, catalog)
                    };
                    const sections = definition.sections.map((section) => ({
                      ...section,
                      tiles: section.tiles.map((tile) => (tile.id === updated.id ? updated : tile))
                    }));
                    update({ datasets: { ...definition.datasets, [id]: dataset }, sections });
                  }}
                  onTypeChange={changeTileType}
                  onMove={moveSelected}
                  onDuplicate={() => duplicateTile(selectedSection, selectedTile)}
                  canDuplicate={tileCount < 32}
                  dashboardFilters={definition.filters}
                  tags={tags}
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                  onRemove={() => removeTile(selectedSection, selectedTile)}
                />
              ) : null}
            </aside>
          </div>
          {notice && <p role="alert">{notice}</p>}
          <details className="dashboard-editor-datasets">
            <summary>Datasets ({Object.keys(definition.datasets).length})</summary>
            <FieldGroup className="dashboard-dataset-fields">
              {Object.entries(definition.datasets).map(([id, dataset], index) => (
                <Card key={id}>
                  <CardHeader>
                    <CardTitle>{datasetLabel(dataset, index, catalog)}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <FieldGroup>
                      <Choice
                        label="Source"
                        value={
                          dataset.source.type === 'dataset'
                            ? `saved:${dataset.source.parameters.dataset_id}`
                            : dataset.source.type === 'snapshot'
                              ? snapshotOption(
                                  dataset.source.parameters.snapshot_id,
                                  dataset.source.parameters.output
                                )
                              : dataset.source.type
                        }
                        options={[
                          ...Object.keys(catalog.providers).map((type) => [
                            type,
                            providerLabels[type] || type
                          ]),
                          ...savedDatasets.map((item) => [`saved:${item.id}`, item.name]),
                          ...snapshotOptions(catalog).map((item) => [item.key, item.label])
                        ]}
                        onChange={(type) => {
                          if (type.startsWith('snapshot:')) {
                            const option = snapshotOptions(catalog).find(
                              (item) => item.key === type
                            );
                            if (option)
                              updateDataset(id, {
                                type: 'snapshot',
                                parameters: { snapshot_id: option.id, output: option.output }
                              });
                          } else if (type.startsWith('saved:')) {
                            updateDataset(id, {
                              type: 'dataset',
                              parameters: { dataset_id: type.slice(6), values: {} }
                            });
                          } else {
                            updateDataset(id, { type, parameters: sourceDefaults(type) });
                          }
                        }}
                      />
                      {dataset.source.type === 'dataset' && (
                        <div className="space-y-2">
                          {Object.entries(
                            catalog.savedDatasets?.[dataset.source.parameters.dataset_id]
                              ?.parameters || {}
                          ).map(([name, parameter]) => (
                            <label key={name} className="grid gap-1 text-sm">
                              {name}
                              {parameter.required ? ' (required)' : ''}
                              <Input
                                type={
                                  parameter.type === 'number'
                                    ? 'number'
                                    : parameter.type === 'month'
                                      ? 'month'
                                      : 'text'
                                }
                                value={String(dataset.source.parameters.values?.[name] ?? '')}
                                onChange={(event) => {
                                  const values = { ...dataset.source.parameters.values };
                                  const value = event.target.value;
                                  if (value === '') delete values[name];
                                  else
                                    values[name] =
                                      parameter.type === 'number'
                                        ? Number(value)
                                        : parameter.type === 'boolean'
                                          ? value === 'true'
                                          : value;
                                  updateDataset(id, {
                                    ...dataset.source,
                                    parameters: { ...dataset.source.parameters, values }
                                  });
                                }}
                              />
                            </label>
                          ))}
                        </div>
                      )}
                      {dataset.source.type === 'statistics.buckets' && (
                        <Choice
                          label="Interval"
                          value={dataset.source.parameters?.interval || 'day'}
                          options={['hour', 'day', 'week', 'month'].map((v) => [v, v])}
                          onChange={(interval) =>
                            updateDataset(id, { ...dataset.source, parameters: { interval } })
                          }
                        />
                      )}
                      {dataset.source.type === 'statistics.aggregate' && (
                        <>
                          <Choice
                            label="Dimension"
                            value={dataset.source.parameters?.dimension || 'path'}
                            options={['path', 'method'].map((v) => [v, v])}
                            onChange={(dimension) =>
                              updateDataset(id, {
                                ...dataset.source,
                                parameters: { ...dataset.source.parameters, dimension }
                              })
                            }
                          />
                          <TextField
                            label="Limit"
                            type="number"
                            min="1"
                            max="200"
                            value={dataset.source.parameters?.limit ?? 20}
                            onChange={(limit) =>
                              updateDataset(id, {
                                ...dataset.source,
                                parameters: { ...dataset.source.parameters, limit: Number(limit) }
                              })
                            }
                          />
                        </>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={definition.sections.some((section) =>
                          section.tiles.some((tile) => tile.dataset === id)
                        )}
                        onClick={() => removeDataset(id)}
                      >
                        Remove dataset
                      </Button>
                    </FieldGroup>
                  </CardContent>
                </Card>
              ))}
              <Button
                variant="outline"
                disabled={Object.keys(definition.datasets).length >= 16}
                onClick={() =>
                  updateDataset(newId(), { type: 'statistics.overview', parameters: {} })
                }
              >
                Add dataset
              </Button>
            </FieldGroup>
          </details>
        </>
      )}
    </div>
  );
}
