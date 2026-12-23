import React from 'react';
import { RiDeleteBinLine, RiFileCopyLine } from '@remixicon/react';
import { Button } from '../../ui/button.jsx';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../ui/tabs.jsx';
import { isAvailableTileType, TileTypeIcon } from './DashboardTilePicker.jsx';
import DashboardDatasetPicker from './DashboardDatasetPicker.jsx';
import { ParameterValues } from '../../analytics/AnalyticsWorkspace.jsx';
import SnapshotBindingBadge from './SnapshotBindingBadge.jsx';
import { fieldLabel } from './model.js';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/card.jsx';
import { Switch } from '../../ui/switch.jsx';
import { Field, FieldGroup, FieldLabel } from '../../ui/field.jsx';
import FilterControls from './FilterControls.jsx';
import {
  providerLabels,
  tileName,
  datasetLabel,
  bindingLabel,
  sparklineFields,
  snapshotOptions,
  availableFields,
  scopedCatalog,
  matchesTile,
  defaultBindings
} from './dashboardEditorModel.js';
import { Choice, TextField, SegmentedOptions, DisplayOptions } from './DashboardTileControls.jsx';

function SparklineSettings({ tile, datasets, catalog, onChange, onSelect }) {
  const supports = (dataset) => {
    const { x, measures } = sparklineFields(tile, datasets, dataset, catalog);
    return Boolean(x && measures.length);
  };
  const options = Object.entries(datasets)
    .map(([id, dataset], index) => [id, datasetLabel(dataset, index, catalog), dataset])
    .filter(([, , dataset]) => supports(dataset));
  const buckets = 'statistics.buckets';
  if (
    catalog.providers[buckets] &&
    !Object.values(datasets).some((dataset) => dataset.source?.type === buckets) &&
    supports({ source: { type: buckets, parameters: {} } })
  )
    options.push(['__buckets', providerLabels[buckets]]);
  if (!options.length && !tile.sparkline) return null;
  const selected = tile.sparkline;
  return (
    <>
      <Choice
        label="Sparkline"
        value={selected?.dataset || '__none'}
        options={[['__none', 'None'], ...options.map(([id, label]) => [id, label])]}
        onChange={onSelect}
      />
      {selected && datasets[selected.dataset] && (
        <Choice
          label="Sparkline measure"
          value={selected.value}
          options={sparklineFields(
            tile,
            datasets,
            datasets[selected.dataset],
            catalog
          ).measures.map((field) => [field, fieldLabel(field)])}
          onChange={(value) => onChange({ ...tile, sparkline: { ...selected, value } })}
        />
      )}
    </>
  );
}

export function TileSettings({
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
  onSelectSnapshot,
  onSelectSparkline,
  onDatasetValuesChange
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
                  {datasets[tile.dataset]?.source?.type === 'dataset' &&
                    Object.keys(
                      catalog.savedDatasets?.[datasets[tile.dataset].source.parameters?.dataset_id]
                        ?.parameters || {}
                    ).length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-sm font-semibold">Dataset parameters</h3>
                        <p className="text-xs text-muted-foreground">
                          An omitted month uses the dashboard time range. Other omitted values use
                          the dataset defaults.
                        </p>
                        <ParameterValues
                          mode="form"
                          definitions={
                            catalog.savedDatasets[
                              datasets[tile.dataset].source.parameters.dataset_id
                            ].parameters
                          }
                          value={JSON.stringify(
                            datasets[tile.dataset].source.parameters.values || {}
                          )}
                          onChange={(value) => onDatasetValuesChange(tile, JSON.parse(value))}
                        />
                      </div>
                    )}
                  {Object.entries(catalog.tiles[tile.type] || {}).map(([key, kind]) => {
                    if (tile.type === 'bar_list' && key === 'detail') {
                      return (
                        <Choice
                          key={key}
                          label="Secondary count"
                          value={tile.bindings?.detail || '__none'}
                          options={[
                            ['__none', 'None'],
                            ...fields
                              .filter((field) =>
                                matchesTile(field, 'number', tile.type, bindingCatalog)
                              )
                              .map((field) => [field, fieldLabel(field)])
                          ]}
                          onChange={(field) => {
                            const bindings = { ...tile.bindings };
                            if (field === '__none') delete bindings.detail;
                            else bindings.detail = field;
                            onChange({ ...tile, bindings });
                          }}
                        />
                      );
                    }
                    const plural = kind.endsWith('s');
                    const expected = plural ? kind.slice(0, -1) : kind;
                    const choices = fields.filter(
                      (field) =>
                        matchesTile(field, expected, tile.type, bindingCatalog) &&
                        // A combo field is drawn as a bar or a line, never both.
                        !(
                          tile.type === 'combo' &&
                          plural &&
                          tile.bindings?.[key === 'bars' ? 'lines' : 'bars']?.includes(field)
                        ) &&
                        // Comparing a measure with itself always gives a straight line.
                        !(
                          tile.type === 'scatter' &&
                          expected === 'number' &&
                          tile.bindings?.[key === 'x' ? 'y' : 'x'] === field
                        )
                    );
                    const value = tile.bindings?.[key];
                    return plural ? (
                      <Field key={key}>
                        <FieldLabel htmlFor={'binding-' + key}>
                          {bindingLabel(tile.type, key)}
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
                        label={bindingLabel(tile.type, key)}
                        value={value}
                        options={choices.map((field) => [field, fieldLabel(field)])}
                        onChange={(field) =>
                          onChange({ ...tile, bindings: { ...tile.bindings, [key]: field } })
                        }
                      />
                    );
                  })}
                  {tile.type === 'metric' && (
                    <SparklineSettings
                      tile={tile}
                      datasets={datasets}
                      catalog={catalog}
                      onChange={onChange}
                      onSelect={onSelectSparkline}
                    />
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
              {tile.display?.show_tile_filter &&
                catalog.interactions?.drill_down?.tiles.includes(tile.type) &&
                datasets[tile.dataset]?.source.type === 'statistics.aggregate' && (
                  <Field>
                    <FieldLabel className="flex items-center justify-between gap-3">
                      View matching operations
                      <Switch
                        checked={Boolean(tile.interactions?.drill_down)}
                        onCheckedChange={(enabled) =>
                          onChange({
                            ...tile,
                            interactions: enabled
                              ? {
                                  ...tile.interactions,
                                  drill_down: {
                                    field:
                                      datasets[tile.dataset].source.parameters?.dimension || 'path'
                                  }
                                }
                              : undefined
                          })
                        }
                      />
                    </FieldLabel>
                    <small className="text-muted-foreground">
                      Offer an operations link for the selected tile filter.
                    </small>
                  </Field>
                )}
              <Field>
                <FieldLabel>Visualization</FieldLabel>
                <div className="dashboard-visualization-options">
                  {Object.keys(catalog.tiles)
                    .filter(isAvailableTileType)
                    .map((type) => (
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
