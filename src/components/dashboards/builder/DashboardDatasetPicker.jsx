import React, { useEffect, useRef, useState } from 'react';
import { RiArrowDownSLine, RiDatabase2Line, RiEyeLine, RiSearchLine } from '@remixicon/react';
import { Button } from '../../ui/button.jsx';
import { Input } from '../../ui/input.jsx';
import ConfigurationDialog from '../../ui/configuration-dialog.jsx';

const sourceLabels = {
  'statistics.overview': 'Request overview',
  'statistics.buckets': 'Requests over time',
  'statistics.aggregate': 'Ranked requests',
  dataset: 'Saved dataset',
  snapshot: 'Snapshot'
};

const sourceDescriptions = {
  'statistics.overview': 'Request totals, rates and average response time for the selected period.',
  'statistics.buckets': 'Request and latency measurements grouped into time intervals.',
  'statistics.aggregate': 'Request metrics grouped by endpoint or HTTP method.',
  dataset: 'Live results from a saved dataset query.',
  snapshot: 'Fixed rows captured when the snapshot was created.'
};

const fieldCount = (count) => `${count} ${count === 1 ? 'field' : 'fields'}`;

function sourceSettings(source) {
  const parameters = source?.parameters || {};
  if (source?.type === 'statistics.buckets') return `Interval: ${parameters.interval || 'day'}`;
  if (source?.type === 'statistics.aggregate')
    return `Group by: ${parameters.dimension || 'path'} · Limit: ${parameters.limit || 20}`;
  if (source?.type === 'snapshot') return `Output: ${parameters.output}`;
  if (source?.type === 'dataset' && Object.keys(parameters.values || {}).length)
    return 'Uses configured parameter values';
  return null;
}

function DatasetDetails({ option, client, filters }) {
  const [preview, setPreview] = useState({ status: 'idle' });
  const request = useRef(null);
  useEffect(() => () => request.current?.abort(), []);

  const runPreview = async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setPreview({ status: 'loading' });
    try {
      const result = await client.dashboards.query(
        option.source,
        filters,
        option.source.type === 'statistics.overview',
        controller.signal,
        new Date().toISOString()
      );
      if (!controller.signal.aborted) setPreview({ status: 'ready', result });
    } catch (error) {
      if (!controller.signal.aborted) setPreview({ status: 'error', message: error.message });
    }
  };

  const rows = preview.result?.rows || [];
  const columns = option.fields.length
    ? option.fields
    : Object.entries(preview.result?.columns || {}).map(([name, field]) => ({ name, ...field }));
  return (
    <div className="dashboard-dataset-detail">
      <div>
        <p className="dashboard-dataset-eyebrow">{sourceLabels[option.source.type] || 'Dataset'}</p>
        <h3>{option.label}</h3>
        <p>{sourceDescriptions[option.source.type] || 'Data available to this tile.'}</p>
        {sourceSettings(option.source) && <p>{sourceSettings(option.source)}</p>}
      </div>
      <section>
        <h4>Available fields</h4>
        {columns.length ? (
          <div className="dashboard-dataset-field-list">
            {columns.map((field) => (
              <div key={field.name}>
                <span>{field.name}</span>
                <span className="dashboard-dataset-type">
                  {field.type || 'unknown'}
                  {field.unit ? ` · ${field.unit}` : ''}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p>Run a preview to inspect the fields.</p>
        )}
      </section>
      <section>
        <div className="dashboard-dataset-preview-heading">
          <h4>Data preview</h4>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={runPreview}
            disabled={!client?.dashboards?.query || !filters || preview.status === 'loading'}
          >
            <RiEyeLine /> {preview.status === 'ready' ? 'Refresh preview' : 'Preview data'}
          </Button>
        </div>
        {preview.status === 'idle' && <p>Preview sample rows using the current tile filters.</p>}
        {preview.status === 'loading' && <p role="status">Loading preview…</p>}
        {preview.status === 'error' && <p role="alert">Preview failed: {preview.message}</p>}
        {preview.status === 'ready' &&
          (rows.length ? (
            <div className="dashboard-dataset-sample">
              <table>
                <thead>
                  <tr>
                    {Object.keys(rows[0]).map((name) => (
                      <th key={name}>{name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 5).map((row, index) => (
                    <tr key={index}>
                      {Object.keys(rows[0]).map((name) => (
                        <td key={name}>
                          {row[name] == null
                            ? 'NULL'
                            : typeof row[name] === 'object'
                              ? JSON.stringify(row[name])
                              : String(row[name])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>Showing {Math.min(rows.length, 5)} sample rows.</p>
            </div>
          ) : (
            <p>No rows match the current filters.</p>
          ))}
      </section>
    </div>
  );
}

export default function DashboardDatasetPicker({ options, value, onChange, client, filters }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [candidate, setCandidate] = useState(value);
  const selected = options.find((option) => option.key === value);
  const active = options.find((option) => option.key === candidate);
  const matches = options.filter((option) =>
    [option.label, sourceLabels[option.source.type], ...option.fields.map((field) => field.name)]
      .join(' ')
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );
  const show = () => {
    setCandidate(value || options[0]?.key);
    setSearch('');
    setOpen(true);
  };
  return (
    <div className="dashboard-dataset-picker">
      <Button
        type="button"
        variant="outline"
        className="dashboard-dataset-trigger"
        aria-label="Dataset"
        aria-haspopup="dialog"
        onClick={show}
      >
        <RiDatabase2Line />
        <span>
          <strong>{selected?.label || 'Choose a dataset'}</strong>
          {selected && (
            <small>
              {sourceLabels[selected.source.type] || 'Dataset'} ·{' '}
              {fieldCount(selected.fields.length)}
            </small>
          )}
        </span>
        <RiArrowDownSLine />
      </Button>
      <ConfigurationDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Choose a dataset"
        description="Inspect fields and preview data before linking a dataset to this tile."
        headerIcon={<RiDatabase2Line />}
        size="wide"
        contentClassName="dashboard-dataset-browser"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!active}
              onClick={() => {
                if (active && active.key !== value) onChange(active.key);
                setOpen(false);
              }}
            >
              Use dataset
            </Button>
          </>
        }
      >
        <div className="dashboard-dataset-list">
          <div className="dashboard-dataset-search">
            <RiSearchLine />
            <Input
              aria-label="Search datasets"
              placeholder="Search datasets or fields"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="dashboard-dataset-options">
            {matches.map((option) => (
              <button
                type="button"
                key={option.key}
                aria-pressed={candidate === option.key}
                onClick={() => setCandidate(option.key)}
              >
                <RiDatabase2Line />
                <span>
                  <strong>{option.label}</strong>
                  <small>
                    {sourceLabels[option.source.type] || 'Dataset'} ·{' '}
                    {fieldCount(option.fields.length)}
                  </small>
                </span>
              </button>
            ))}
            {!matches.length && <p>No matching datasets.</p>}
          </div>
        </div>
        {active ? (
          <DatasetDetails key={active.key} option={active} client={client} filters={filters} />
        ) : (
          <p>Select a dataset to inspect it.</p>
        )}
      </ConfigurationDialog>
    </div>
  );
}
