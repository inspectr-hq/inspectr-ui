import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RiArrowDownSLine, RiDatabase2Line, RiEyeLine, RiSearchLine } from '@remixicon/react';
import { Button } from '../ui/button.jsx';
import { Input } from '../ui/input.jsx';
import ConfigurationDialog from '../ui/configuration-dialog.jsx';
import './dataset-picker.css';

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
const displayValue = (value) =>
  value == null ? 'NULL' : typeof value === 'object' ? JSON.stringify(value) : String(value);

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

function DatasetDetails({ option, onPreview, previewHint, previewKey }) {
  const [preview, setPreview] = useState({ status: 'idle' });
  const request = useRef(null);
  const previewInputs = useRef({ option, onPreview });
  previewInputs.current = { option, onPreview };
  const canPreview = Boolean(onPreview);

  const runPreview = useCallback(async () => {
    const { option: currentOption, onPreview: currentPreview } = previewInputs.current;
    if (!currentPreview) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setPreview({ status: 'loading' });
    try {
      const result = await currentPreview(currentOption, controller.signal);
      if (!controller.signal.aborted) setPreview({ status: 'ready', result });
    } catch {
      if (!controller.signal.aborted) setPreview({ status: 'unavailable' });
    }
  }, []);

  useEffect(() => {
    if (canPreview) void runPreview();
    else setPreview({ status: 'unavailable' });
    return () => request.current?.abort();
  }, [canPreview, previewKey, runPreview]);

  const rows = preview.result?.rows || [];
  const columns = option.fields.length
    ? option.fields
    : preview.result?.fields ||
      Object.entries(preview.result?.columns || {}).map(([name, field]) => ({ name, ...field }));
  const sampleNames = Array.isArray(rows[0])
    ? (preview.result?.fields || columns).map((field) => field.name)
    : Object.keys(rows[0] || {});
  return (
    <div className="dataset-picker-detail">
      <div>
        <p className="dataset-picker-eyebrow">{sourceLabels[option.source.type] || 'Dataset'}</p>
        <h3>{option.label}</h3>
        <p>
          {option.description ||
            sourceDescriptions[option.source.type] ||
            'Data available for this selection.'}
        </p>
        {sourceSettings(option.source) && <p>{sourceSettings(option.source)}</p>}
      </div>
      <section>
        <h4>Available fields</h4>
        {columns.length ? (
          <div className="dataset-picker-field-list">
            {columns.map((field) => (
              <div key={field.name}>
                <span>{field.name}</span>
                <span className="dataset-picker-type">
                  {field.type || 'unknown'}
                  {field.unit ? ` · ${field.unit}` : ''}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p>No field information available.</p>
        )}
      </section>
      <section>
        <div className="dataset-picker-preview-heading">
          <h4>Data preview</h4>
          {['ready', 'unavailable'].includes(preview.status) && canPreview && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={runPreview}
              disabled={!onPreview || preview.status === 'loading'}
            >
              <RiEyeLine /> Refresh preview
            </Button>
          )}
        </div>
        {previewHint && <p>{previewHint}</p>}
        {preview.status === 'loading' && <p role="status">Loading preview…</p>}
        {preview.status === 'unavailable' && <p>Preview unavailable.</p>}
        {preview.status === 'ready' &&
          (rows.length ? (
            <div className="dataset-picker-sample">
              <table>
                <thead>
                  <tr>
                    {sampleNames.map((name) => (
                      <th key={name}>{name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 5).map((row, index) => (
                    <tr key={index}>
                      {sampleNames.map((name, columnIndex) => (
                        <td key={name}>
                          {displayValue(Array.isArray(row) ? row[columnIndex] : row[name])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>
                Showing {Math.min(rows.length, 5)} sample {rows.length === 1 ? 'row' : 'rows'}.
              </p>
            </div>
          ) : (
            <p>No sample rows available.</p>
          ))}
      </section>
    </div>
  );
}

export default function DatasetPicker({
  options,
  value,
  onChange,
  onPreview,
  previewKey,
  description = 'Inspect fields and preview data before linking a dataset to this tile.',
  previewHint = 'Preview sample rows using the current tile filters.'
}) {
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
    <div className="dataset-picker-picker">
      <Button
        type="button"
        variant="outline"
        className="dataset-picker-trigger"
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
        description={description}
        headerIcon={<RiDatabase2Line />}
        size="wide"
        contentClassName="dataset-picker-browser"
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
        <div className="dataset-picker-list">
          <div className="dataset-picker-search">
            <RiSearchLine />
            <Input
              aria-label="Search datasets"
              placeholder="Search datasets or fields"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="dataset-picker-options">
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
          <DatasetDetails
            key={active.key}
            option={active}
            onPreview={onPreview}
            previewHint={previewHint}
            previewKey={previewKey}
          />
        ) : (
          <p>Select a dataset to inspect it.</p>
        )}
      </ConfigurationDialog>
    </div>
  );
}
