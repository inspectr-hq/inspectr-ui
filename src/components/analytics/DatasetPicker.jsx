import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  RiArrowDownSLine,
  RiDatabase2Line,
  RiExpandLeftRightLine,
  RiEyeLine,
  RiExternalLinkLine,
  RiStackLine,
  RiSearchLine
} from '@remixicon/react';
import { Button } from '../ui/button.jsx';
import { Input } from '../ui/input.jsx';
import ConfigurationDialog from '../ui/configuration-dialog.jsx';
import './dataset-picker.css';

const sourceLabels = {
  'statistics.overview': 'Request overview',
  'statistics.buckets': 'Requests over time',
  'statistics.aggregate': 'Ranked requests',
  'statistics.weekly_pattern': 'Requests by weekday and hour',
  dataset: 'Saved dataset',
  snapshot: 'Snapshot'
};

const sourceDescriptions = {
  'statistics.overview': 'Request totals, rates and average response time for the selected period.',
  'statistics.buckets': 'Request and latency measurements grouped into time intervals.',
  'statistics.aggregate': 'Request metrics grouped by endpoint or HTTP method.',
  'statistics.weekly_pattern': 'Request metrics for each weekday and hour, in UTC.',
  dataset: 'Live results from a saved dataset query.',
  snapshot: 'Fixed rows captured when the snapshot was created.'
};

const sourceGroups = [
  { id: 'telemetry', label: 'Live Telemetry' },
  { id: 'datasets', label: 'Saved Datasets' },
  { id: 'snapshots', label: 'Historical Snapshots' },
  { id: 'other', label: 'Other sources' }
];

function sourceGroup(source) {
  if (source?.type?.startsWith('statistics.')) return 'telemetry';
  if (source?.type === 'dataset') return 'datasets';
  if (source?.type === 'snapshot') return 'snapshots';
  return 'other';
}

function optionSummary(option) {
  if (option.detailLabel) return option.detailLabel;
  const { type, parameters = {} } = option.source;
  if (type === 'statistics.buckets') return `Interval: ${parameters.interval || 'day'}`;
  if (type === 'statistics.aggregate') return `Grouped by ${parameters.dimension || 'path'}`;
  return fieldCount(option.fields.length);
}

const fieldCount = (count) => `${count} ${count === 1 ? 'field' : 'fields'}`;
const displayValue = (value) =>
  value == null ? 'NULL' : typeof value === 'object' ? JSON.stringify(value) : String(value);

function SampleTable({ rows, names }) {
  const scroller = useRef(null);
  const [overflow, setOverflow] = useState(false);
  useEffect(() => {
    const element = scroller.current;
    if (!element) return undefined;
    const measure = () => setOverflow(element.scrollWidth > element.clientWidth + 1);
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(element);
    if (element.firstElementChild) observer?.observe(element.firstElementChild);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);
  return (
    <div className="dataset-picker-sample">
      <div
        ref={scroller}
        className="dataset-picker-table-scroll"
        role="region"
        aria-label="Sample data"
        tabIndex={0}
      >
        <table>
          <thead>
            <tr>
              {names.map((name) => (
                <th key={name}>{name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 5).map((row, index) => (
              <tr key={index}>
                {names.map((name, columnIndex) => (
                  <td key={name}>
                    {displayValue(Array.isArray(row) ? row[columnIndex] : row[name])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Showing {Math.min(rows.length, 5)} sample {rows.length === 1 ? 'row' : 'rows'}.
        {overflow && ' Scroll horizontally to see more columns.'}
      </p>
    </div>
  );
}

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

function sourceLink(source) {
  const { type, parameters = {} } = source;
  const id =
    type === 'dataset'
      ? parameters.dataset_id
      : type === 'snapshot'
        ? parameters.snapshot_id
        : null;
  if (!id) return null;
  return {
    href: `#analytics/${type === 'dataset' ? 'datasets' : 'snapshots'}/${encodeURIComponent(id)}`,
    label: type === 'dataset' ? 'Open dataset' : 'Open snapshot',
    Icon: type === 'dataset' ? RiDatabase2Line : RiStackLine
  };
}

function DatasetDetails({ option, onPreview, previewHint, previewKey }) {
  const [preview, setPreview] = useState({ status: 'idle' });
  const [expanded, setExpanded] = useState(false);
  const request = useRef(null);
  const previewInputs = useRef({ option, onPreview });
  previewInputs.current = { option, onPreview };
  const canPreview = Boolean(onPreview);
  const link = sourceLink(option.source);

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
    <div className="dataset-picker-detail" data-expanded={expanded || undefined}>
      <div className="dataset-picker-source-heading">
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
        {link && (
          <Button asChild variant="outline" size="sm">
            <a href={link.href} target="_blank" rel="noopener noreferrer" title="Open in a new tab">
              <link.Icon aria-hidden="true" /> {link.label}{' '}
              <RiExternalLinkLine aria-hidden="true" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </Button>
        )}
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
          <div className="dataset-picker-preview-actions">
            {(rows.length > 0 || expanded) && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setExpanded(!expanded)}
                aria-pressed={expanded}
              >
                <RiExpandLeftRightLine /> {expanded ? 'Restore view' : 'Expand preview'}
              </Button>
            )}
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
        </div>
        {option.source.type === 'snapshot' ? (
          <p>Snapshot rows are fixed and ignore dashboard filters.</p>
        ) : (
          previewHint && <p>{previewHint}</p>
        )}
        {preview.status === 'loading' && <p role="status">Loading preview…</p>}
        {preview.status === 'unavailable' && <p>Preview unavailable.</p>}
        {preview.status === 'ready' &&
          (rows.length ? (
            <SampleTable rows={rows} names={sampleNames} />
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
    [
      option.label,
      sourceLabels[option.source.type],
      optionSummary(option),
      sourceGroups.find((group) => group.id === sourceGroup(option.source))?.label,
      ...option.fields.map((field) => field.name)
    ]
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
            {sourceGroups.map((group) => {
              const items = matches.filter((option) => sourceGroup(option.source) === group.id);
              if (!items.length) return null;
              return (
                <section key={group.id} aria-label={group.label}>
                  <h3>{group.label}</h3>
                  {items.map((option) => (
                    <button
                      type="button"
                      key={option.key}
                      aria-pressed={candidate === option.key}
                      onClick={() => setCandidate(option.key)}
                    >
                      <RiDatabase2Line />
                      <span>
                        <strong>{option.label}</strong>
                        <small>{optionSummary(option)}</small>
                      </span>
                    </button>
                  ))}
                </section>
              );
            })}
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
