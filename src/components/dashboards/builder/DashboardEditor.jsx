import React, { useEffect, useRef, useState } from 'react';
import {
  RiArrowGoBackLine,
  RiArrowGoForwardLine,
  RiEyeLine,
  RiPencilLine,
  RiSaveLine
} from '@remixicon/react';
import { Button } from '../../ui/button.jsx';
import { useDashboardData } from './useDashboardData.js';
import { useDashboardHistory } from './useDashboardHistory.js';
import { newId } from './model.js';
import FilterControls from './FilterControls.jsx';
import {
  tileName,
  usedDatasets,
  sourceDefaults,
  preferredSource,
  scopedCatalog,
  availableFields,
  matchesTile,
  defaultTile,
  comboLines,
  scatterLimit,
  defaultDisplay,
  defaultSparkline,
  followMetric,
  seriesMeasures,
  tileDatasetIds,
  defaultBindings
} from './dashboardEditorModel.js';
import { TextField } from './DashboardTileControls.jsx';
import { TileSettings } from './DashboardTileSettings.jsx';
import DashboardEditorCanvas from './DashboardEditorCanvas.jsx';
import './dashboard-builder.css';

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
    if (!client?.analytics?.list) return undefined;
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
  const datasets = useDashboardData(client, definition, definition.filters, 0, 350);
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
  const update = (patch) => {
    const next = { ...definition, ...patch };
    if (patch.sections || patch.datasets)
      next.datasets = usedDatasets(next.datasets, next.sections);
    history.change(next);
  };
  const updateDatasetValues = (tile, values) => {
    const dataset = definition.datasets[tile.dataset];
    if (dataset?.source?.type !== 'dataset') return;
    const references = definition.sections
      .flatMap((section) => section.tiles)
      .flatMap(tileDatasetIds)
      .filter((id) => id === tile.dataset).length;
    const id = references > 1 ? newId() : tile.dataset;
    const updated = {
      ...dataset,
      source: {
        ...dataset.source,
        parameters: { ...dataset.source.parameters, values }
      }
    };
    const sections = definition.sections.map((section) => ({
      ...section,
      tiles: section.tiles.map((item) => (item.id === tile.id ? { ...item, dataset: id } : item))
    }));
    update({ datasets: { ...definition.datasets, [id]: updated }, sections });
  };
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
  // Reuses a matching built-in source, or adds one while there is room for it.
  const withSource = (current, source, parameters = {}) => {
    const id = Object.keys(current).find((key) => {
      const candidate = current[key].source;
      if (candidate.type !== source) return false;
      if (source !== 'statistics.aggregate') return true;
      const limit = candidate.parameters?.limit ?? 20;
      return (
        (candidate.parameters?.dimension || 'path') === 'path' &&
        // Keep ranked tiles off the long source that scatter charts use.
        (parameters.limit ? limit >= parameters.limit : limit < scatterLimit)
      );
    });
    if (id) return { id, datasets: current };
    if (Object.keys(current).length >= 16) {
      setNotice('The dashboard has reached the limit of 16 sources in use.');
      return null;
    }
    const added = newId();
    return {
      id: added,
      datasets: {
        ...current,
        [added]: {
          source: { type: source, parameters: { ...sourceDefaults(source), ...parameters } }
        }
      }
    };
  };
  const prepareTile = (preset) => {
    let nextDatasets = usedDatasets(definition.datasets, definition.sections);
    const preferred = preset.source || preferredSource(preset.type);
    const source = catalog.providers[preferred] ? preferred : null;
    let datasetId;
    if (source) {
      const added = withSource(
        nextDatasets,
        source,
        preset.type === 'scatter' ? { limit: scatterLimit } : {}
      );
      if (!added) return null;
      datasetId = added.id;
      nextDatasets = added.datasets;
    }
    const tile = defaultTile(preset.type, { datasets: nextDatasets }, catalog);
    if (datasetId) {
      tile.dataset = datasetId;
      tile.bindings = defaultBindings(preset.type, nextDatasets[datasetId], catalog);
    }
    if (preset.bindings) tile.bindings = preset.bindings;
    const display = preset.display || defaultDisplay(preset.type, nextDatasets[tile.dataset]);
    if (display) tile.display = { ...display };
    if (preset.layout) tile.layout = { ...preset.layout };
    if (preset.sparkline) {
      const added = withSource(nextDatasets, 'statistics.buckets');
      if (!added) return null;
      nextDatasets = added.datasets;
      tile.sparkline = defaultSparkline(tile, nextDatasets, added.id, catalog);
    }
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
  const replaceTile = (next, nextDatasets = definition.datasets) => {
    const tile = followMetric(next, selectedTile, nextDatasets, catalog);
    update({
      datasets: nextDatasets,
      sections: definition.sections.map((section) => ({
        ...section,
        tiles: section.tiles.map((item) => (item.id === tile.id ? tile : item))
      }))
    });
  };
  const changeTile = (next) => replaceTile(next);
  const bindSource = (source) => {
    const id = newId();
    const dataset = { source };
    replaceTile(
      {
        ...selectedTile,
        dataset: id,
        interactions: undefined,
        bindings: defaultBindings(selectedTile.type, dataset, catalog)
      },
      { ...definition.datasets, [id]: dataset }
    );
  };
  const selectSparkline = (key) => {
    const { sparkline, ...tile } = selectedTile;
    if (key === '__none') return replaceTile(tile);
    const added =
      key === '__buckets'
        ? withSource(usedDatasets(definition.datasets, definition.sections), 'statistics.buckets')
        : { id: key, datasets: definition.datasets };
    if (!added) return undefined;
    setNotice('');
    return replaceTile(
      { ...tile, sparkline: defaultSparkline(tile, added.datasets, added.id, catalog) },
      added.datasets
    );
  };
  const changeTileType = (type) => {
    let datasetId = selectedTile.dataset;
    let dataset = definition.datasets[datasetId];
    let chartSource;
    const dataTile = !['text', 'markdown', 'html', 'operation_list'].includes(type);
    // Built-in sources can be replaced when their fields cannot support the
    // visualization. Saved datasets and snapshots retain their binding.
    if (dataTile && dataset?.source?.type?.startsWith('statistics.')) {
      const bindings = defaultBindings(type, dataset, catalog);
      const missing = Object.keys(catalog.tiles[type] || {}).some((key) => {
        if (type === 'bar_list' && key === 'detail') return false;
        const value = bindings[key];
        return Array.isArray(value) ? !value.length : !value;
      });
      // Weekly cells repeat each hour and weekday, which only a grid or table can show.
      const repeats =
        dataset.source.type === 'statistics.weekly_pattern' && !['heatmap', 'table'].includes(type);
      const needsOverview =
        ['metric', 'metric_group'].includes(type) && dataset.source.type === 'statistics.buckets';
      if ((missing || repeats || needsOverview) && catalog.providers[preferredSource(type)]) {
        chartSource = prepareTile({ type });
        if (!chartSource) return;
        datasetId = chartSource.tile.dataset;
        dataset = chartSource.datasets[datasetId];
      }
    }
    const prepared =
      !dataset && !['text', 'markdown', 'html', 'operation_list'].includes(type)
        ? prepareTile({ type })
        : null;
    if (!dataset && !prepared && !['text', 'markdown', 'html', 'operation_list'].includes(type))
      return;
    const tile = prepared?.tile || defaultTile(type, { datasets: {} }, catalog);
    if (dataset && !['text', 'markdown', 'html', 'operation_list'].includes(type)) {
      tile.dataset = datasetId;
      tile.bindings = defaultBindings(type, dataset, catalog);
      const display = defaultDisplay(type, dataset);
      if (display) tile.display = display;
      const available = new Set(availableFields(dataset, catalog));
      if (chartSource) {
        const measure = seriesMeasures[selectedTile.bindings?.value];
        if (measure && tile.bindings.series && available.has(measure))
          tile.bindings.series = [measure];
      }
      const fields = scopedCatalog(dataset, catalog);
      for (const [key, kind] of Object.entries(catalog.tiles[type] || {})) {
        const previous =
          selectedTile.bindings?.[key] ??
          { bars: selectedTile.bindings?.series, series: selectedTile.bindings?.bars }[key];
        const plural = kind.endsWith('s');
        const expected = plural ? kind.slice(0, -1) : kind;
        if (plural && Array.isArray(previous)) {
          let valid = previous.filter(
            (field) => available.has(field) && matchesTile(field, expected, type, fields)
          );
          if (['series', 'bars'].includes(key) && valid.length) {
            const unit = fields.fields[valid[0]]?.unit || '';
            valid = valid.filter((field) => (fields.fields[field]?.unit || '') === unit);
          }
          if (valid.length) tile.bindings[key] = valid;
        } else if (
          typeof previous === 'string' &&
          available.has(previous) &&
          matchesTile(previous, expected, type, fields)
        ) {
          tile.bindings[key] = previous;
        }
      }
      if (chartSource && type === 'metric') {
        const previous = selectedTile.bindings?.value ?? selectedTile.bindings?.series?.[0];
        const overviewField = Object.keys(seriesMeasures).find(
          (field) => seriesMeasures[field] === previous && available.has(field)
        );
        if (overviewField) tile.bindings.value = overviewField;
      }
      // Retained bars may include the default line field, which can only be drawn once.
      if (type === 'combo') {
        const numbers = [...available].filter((field) =>
          matchesTile(field, 'number', type, fields)
        );
        tile.bindings.lines = comboLines(numbers, tile.bindings.bars, fields).slice(0, 1);
        if (!tile.bindings.lines.length && tile.bindings.bars.length > 1)
          tile.bindings.lines = [tile.bindings.bars.pop()];
      }
    }
    const next = {
      ...tile,
      id: selectedTile.id,
      title: selectedTile.title,
      ...(selectedTile.layout && { layout: selectedTile.layout }),
      ...(dataTile && selectedTile.filters && { filters: selectedTile.filters })
    };
    update({
      ...(chartSource && { datasets: chartSource.datasets }),
      ...(prepared && { datasets: prepared.datasets }),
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
            <DashboardEditorCanvas
              definition={definition}
              catalog={catalog}
              tileCount={tileCount}
              dragId={dragId}
              setDragId={setDragId}
              dropTarget={dropTarget}
              setDropTarget={setDropTarget}
              settingsSection={settingsSection}
              setSettingsSection={setSettingsSection}
              update={update}
              updateSection={updateSection}
              insert={insert}
              move={move}
              selectedId={selectedId}
              selectTile={selectTile}
              configureTile={configureTile}
              duplicateTile={duplicateTile}
              removeTile={removeTile}
              datasets={datasets}
              client={client}
            />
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
                  onDatasetValuesChange={updateDatasetValues}
                  onSelectSnapshot={(snapshotId, output) =>
                    bindSource({
                      type: 'snapshot',
                      parameters: { snapshot_id: snapshotId, output }
                    })
                  }
                  onSelectSaved={(savedId) =>
                    bindSource({ type: 'dataset', parameters: { dataset_id: savedId, values: {} } })
                  }
                  onSelectSparkline={selectSparkline}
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
        </>
      )}
    </div>
  );
}
