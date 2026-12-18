import React, { useState } from 'react';
import { Button } from '../../ui/button.jsx';
import { moveItem, newId } from './model.js';
import FilterControls from './FilterControls.jsx';

const sourceDefaults = (type) =>
  type === 'statistics.buckets'
    ? { interval: 'day' }
    : type === 'statistics.aggregate'
      ? { dimension: 'path', limit: 20 }
      : {};

function availableFields(dataset, catalog) {
  const source = dataset?.source;
  const fields = catalog.providers[source?.type]?.fields || [];
  if (source?.type !== 'statistics.aggregate') return fields;
  const dimension = source.parameters?.dimension || 'path';
  return fields.filter((field) => !['path', 'method'].includes(field) || field === dimension);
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
  const preferred =
    type === 'metric' || type === 'metric_group'
      ? 'statistics.overview'
      : ['line', 'percentile', 'bar'].includes(type)
        ? 'statistics.buckets'
        : ['donut', 'bar_list'].includes(type)
          ? 'statistics.aggregate'
          : null;
  const entry = entries.find(([, dataset]) => dataset.source.type === preferred) || entries[0];
  const tile = { id: newId(), type, title: type.replaceAll('_', ' ') };
  if (type === 'text') return { ...tile, text: '' };
  if (!entry) return { ...tile, dataset: '', bindings: {} };
  return { ...tile, dataset: entry[0], bindings: defaultBindings(type, entry[1], catalog) };
}

function defaultBindings(type, dataset, catalog) {
  const fields = availableFields(dataset, catalog);
  const bindings = {};
  for (const [key, kind] of Object.entries(catalog.tiles[type] || {})) {
    const plural = kind.endsWith('s');
    const expected = plural ? kind.slice(0, -1) : kind;
    const choices = fields.filter((field) => matchesTile(field, expected, type, catalog));
    bindings[key] = plural ? choices.slice(0, 3) : choices[0] || '';
  }
  return bindings;
}

function BindingControls({ tile, dataset, catalog, onChange }) {
  const fields = availableFields(dataset, catalog);
  return Object.entries(catalog.tiles[tile.type] || {}).map(([key, kind]) => {
    const plural = kind.endsWith('s');
    const choices = fields.filter((field) =>
      matchesTile(field, plural ? kind.slice(0, -1) : kind, tile.type, catalog)
    );
    const value = tile.bindings?.[key];
    return (
      <label key={key}>
        {key}
        <select
          multiple={plural}
          value={plural ? value || [] : value || ''}
          onChange={(event) => {
            const next = plural
              ? [...event.target.selectedOptions].map((option) => option.value)
              : event.target.value;
            onChange({ ...tile.bindings, [key]: next });
          }}
        >
          {!plural && <option value="">Select field</option>}
          {choices.map((field) => (
            <option key={field} value={field}>
              {field}
            </option>
          ))}
        </select>
      </label>
    );
  });
}

export default function DashboardEditor({
  definition,
  catalog,
  onChange,
  onSave,
  onCancel,
  error,
  saving,
  preview
}) {
  const [showPreview, setShowPreview] = useState(false);
  const update = (patch) => onChange({ ...definition, ...patch });
  const updateSection = (index, patch) =>
    update({
      sections: definition.sections.map((section, i) =>
        i === index ? { ...section, ...patch } : section
      )
    });
  const updateTile = (sectionIndex, tileIndex, patch, replace = false) => {
    const section = definition.sections[sectionIndex];
    updateSection(sectionIndex, {
      tiles: section.tiles.map((tile, i) =>
        i === tileIndex ? (replace ? patch : { ...tile, ...patch }) : tile
      )
    });
  };
  const updateDataset = (id, source) =>
    update({ datasets: { ...definition.datasets, [id]: { source } } });
  const addDataset = () => {
    const id = newId();
    updateDataset(id, { type: 'statistics.overview', parameters: {} });
  };
  const addSection = () =>
    update({
      sections: [
        ...definition.sections,
        { id: newId(), title: 'New section', columns: 2, tiles: [] }
      ]
    });
  return (
    <div className="dashboard-builder">
      <div className="dashboard-actions">
        <Button onClick={onSave} disabled={saving}>
          Save
        </Button>
        <Button variant="outline" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button variant="outline" onClick={() => setShowPreview(!showPreview)}>
          {showPreview ? 'Edit' : 'Preview'}
        </Button>
      </div>
      {error && <p role="alert">{error}</p>}
      {showPreview ? (
        preview
      ) : (
        <>
          <FilterControls
            filters={definition.filters}
            onChange={(filters) => update({ filters })}
          />
          <label>
            Dashboard name
            <input
              value={definition.name}
              onChange={(event) => update({ name: event.target.value })}
            />
          </label>
          <fieldset>
            <legend>Datasets</legend>
            {Object.entries(definition.datasets).map(([id, dataset]) => (
              <fieldset key={id}>
                <legend>{id}</legend>
                <label>
                  Source
                  <select
                    value={dataset.source.type}
                    onChange={(event) =>
                      updateDataset(id, {
                        type: event.target.value,
                        parameters: sourceDefaults(event.target.value)
                      })
                    }
                  >
                    {Object.keys(catalog.providers).map((type) => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </label>
                {dataset.source.type === 'statistics.buckets' && (
                  <label>
                    Interval
                    <select
                      value={dataset.source.parameters?.interval || 'day'}
                      onChange={(event) =>
                        updateDataset(id, {
                          ...dataset.source,
                          parameters: { interval: event.target.value }
                        })
                      }
                    >
                      {['hour', 'day', 'week', 'month'].map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                  </label>
                )}
                {dataset.source.type === 'statistics.aggregate' && (
                  <>
                    <label>
                      Dimension
                      <select
                        value={dataset.source.parameters?.dimension || 'path'}
                        onChange={(event) =>
                          updateDataset(id, {
                            ...dataset.source,
                            parameters: {
                              ...dataset.source.parameters,
                              dimension: event.target.value
                            }
                          })
                        }
                      >
                        <option>path</option>
                        <option>method</option>
                      </select>
                    </label>
                    <label>
                      Limit
                      <input
                        type="number"
                        min="1"
                        max="200"
                        value={dataset.source.parameters?.limit || 20}
                        onChange={(event) =>
                          updateDataset(id, {
                            ...dataset.source,
                            parameters: {
                              ...dataset.source.parameters,
                              limit: Number(event.target.value)
                            }
                          })
                        }
                      />
                    </label>
                  </>
                )}
                <Button
                  variant="outline"
                  onClick={() => {
                    const datasets = { ...definition.datasets };
                    delete datasets[id];
                    update({ datasets });
                  }}
                  disabled={definition.sections.some((section) =>
                    section.tiles.some((tile) => tile.dataset === id)
                  )}
                >
                  Remove dataset
                </Button>
              </fieldset>
            ))}
            <Button
              variant="outline"
              onClick={addDataset}
              disabled={Object.keys(definition.datasets).length >= 16}
            >
              Add dataset
            </Button>
          </fieldset>
          {definition.sections.map((section, sectionIndex) => (
            <fieldset key={section.id}>
              <legend>Section {sectionIndex + 1}</legend>
              <label>
                Section title
                <input
                  value={section.title}
                  onChange={(event) => updateSection(sectionIndex, { title: event.target.value })}
                />
              </label>
              <label>
                Columns
                <select
                  value={section.columns}
                  onChange={(event) =>
                    updateSection(sectionIndex, { columns: Number(event.target.value) })
                  }
                >
                  {[1, 2, 3].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <div className="dashboard-actions">
                <Button
                  variant="outline"
                  disabled={!sectionIndex}
                  onClick={() =>
                    update({ sections: moveItem(definition.sections, sectionIndex, -1) })
                  }
                >
                  Move section up
                </Button>
                <Button
                  variant="outline"
                  disabled={sectionIndex === definition.sections.length - 1}
                  onClick={() =>
                    update({ sections: moveItem(definition.sections, sectionIndex, 1) })
                  }
                >
                  Move section down
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    update({ sections: definition.sections.filter((_, i) => i !== sectionIndex) })
                  }
                >
                  Remove section
                </Button>
              </div>
              {section.tiles.map((tile, tileIndex) => (
                <fieldset key={tile.id}>
                  <legend>Tile {tileIndex + 1}</legend>
                  <label>
                    Title
                    <input
                      value={tile.title}
                      onChange={(event) =>
                        updateTile(sectionIndex, tileIndex, { title: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    Type
                    <select
                      value={tile.type}
                      onChange={(event) =>
                        updateTile(
                          sectionIndex,
                          tileIndex,
                          {
                            ...defaultTile(event.target.value, definition, catalog),
                            id: tile.id,
                            title: tile.title
                          },
                          true
                        )
                      }
                    >
                      {Object.keys(catalog.tiles).map((type) => (
                        <option key={type}>{type}</option>
                      ))}
                    </select>
                  </label>
                  {tile.type === 'text' ? (
                    <label>
                      Text
                      <textarea
                        value={tile.text || ''}
                        onChange={(event) =>
                          updateTile(sectionIndex, tileIndex, { text: event.target.value })
                        }
                      />
                    </label>
                  ) : (
                    <>
                      <label>
                        Dataset
                        <select
                          value={tile.dataset || ''}
                          onChange={(event) =>
                            updateTile(sectionIndex, tileIndex, {
                              dataset: event.target.value,
                              interactions: undefined,
                              bindings: defaultBindings(
                                tile.type,
                                definition.datasets[event.target.value],
                                catalog
                              )
                            })
                          }
                        >
                          <option value="">Select dataset</option>
                          {Object.keys(definition.datasets).map((id) => (
                            <option key={id}>{id}</option>
                          ))}
                        </select>
                      </label>
                      <BindingControls
                        tile={tile}
                        dataset={definition.datasets[tile.dataset]}
                        catalog={catalog}
                        onChange={(bindings) => updateTile(sectionIndex, tileIndex, { bindings })}
                      />
                      {catalog.interactions?.drill_down?.tiles.includes(tile.type) &&
                        definition.datasets[tile.dataset]?.source.type ===
                          'statistics.aggregate' && (
                          <label>
                            <span>
                              <input
                                type="checkbox"
                                checked={Boolean(tile.interactions?.drill_down)}
                                onChange={(event) =>
                                  updateTile(sectionIndex, tileIndex, {
                                    interactions: event.target.checked
                                      ? {
                                          drill_down: {
                                            field:
                                              definition.datasets[tile.dataset].source.parameters
                                                ?.dimension || 'path'
                                          }
                                        }
                                      : undefined
                                  })
                                }
                              />{' '}
                              Enable operation drill-down
                            </span>
                          </label>
                        )}
                    </>
                  )}
                  {definition.sections.length > 1 && (
                    <label>
                      Move to section
                      <select
                        value={section.id}
                        onChange={(event) => {
                          const destination = event.target.value;
                          update({
                            sections: definition.sections.map((item) =>
                              item.id === section.id
                                ? {
                                    ...item,
                                    tiles: item.tiles.filter((entry) => entry.id !== tile.id)
                                  }
                                : item.id === destination
                                  ? { ...item, tiles: [...item.tiles, tile] }
                                  : item
                            )
                          });
                        }}
                      >
                        {definition.sections.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.title}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <div className="dashboard-actions">
                    <Button
                      variant="outline"
                      disabled={!tileIndex}
                      onClick={() =>
                        updateSection(sectionIndex, {
                          tiles: moveItem(section.tiles, tileIndex, -1)
                        })
                      }
                    >
                      Move tile up
                    </Button>
                    <Button
                      variant="outline"
                      disabled={tileIndex === section.tiles.length - 1}
                      onClick={() =>
                        updateSection(sectionIndex, {
                          tiles: moveItem(section.tiles, tileIndex, 1)
                        })
                      }
                    >
                      Move tile down
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() =>
                        updateSection(sectionIndex, {
                          tiles: section.tiles.filter((_, i) => i !== tileIndex)
                        })
                      }
                    >
                      Remove tile
                    </Button>
                  </div>
                </fieldset>
              ))}
              <Button
                variant="outline"
                onClick={() =>
                  updateSection(sectionIndex, {
                    tiles: [...section.tiles, defaultTile('metric', definition, catalog)]
                  })
                }
                disabled={
                  definition.sections.reduce((sum, item) => sum + item.tiles.length, 0) >= 32
                }
              >
                Add tile
              </Button>
            </fieldset>
          ))}
          <Button
            variant="outline"
            onClick={addSection}
            disabled={definition.sections.length >= 12}
          >
            Add section
          </Button>
        </>
      )}
    </div>
  );
}
