// src/components/rules/RuleApplyHistoryDialog.jsx
import React, { useEffect, useMemo, useState } from 'react';
import RuleDialog from './RuleDialog.jsx';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Field, FieldLabel } from '../ui/field';
import { MethodLabel, StatusBadge } from '../ui/operation-labels';
import OperationFilterValues from '../operations/OperationFilterValues.jsx';
import { HTTP_METHOD_OPTIONS, STATUS_CODE_OPTIONS } from '../../utils/operationFilterOptions.js';

export default function RuleApplyHistoryDialog({
  open,
  rule,
  onClose,
  onPreview,
  onApply,
  loading,
  applying,
  error,
  preview,
  previewType = 'preview',
  tagOptions = []
}) {
  const id = React.useId();
  const busy = loading || applying;
  const resultRef = React.useRef(null);
  const errorRef = React.useRef(null);
  useEffect(() => {
    if (!open || busy) return;
    if (error) errorRef.current?.focus();
    else if (preview) resultRef.current?.focus();
  }, [open, busy, error, preview]);
  const createDefaultFilters = () => ({
    since: '',
    until: '',
    methods: [],
    path: '',
    host: '',
    tagsAll: [],
    tagsAny: [],
    statuses: []
  });

  const [filters, setFilters] = useState(createDefaultFilters);
  const [areFiltersVisible, setAreFiltersVisible] = useState(false);

  const selectableTags = useMemo(() => {
    if (!Array.isArray(tagOptions)) return [];
    const unique = Array.from(new Set(tagOptions.filter((tag) => typeof tag === 'string')));
    unique.sort((a, b) => a.localeCompare(b));
    return unique;
  }, [tagOptions]);

  useEffect(() => {
    if (!open) return;
    // reset filters and preview when opening
    setFilters(createDefaultFilters());
    setAreFiltersVisible(false);
  }, [open, rule?.id]);

  const normalizeList = (values) =>
    Array.isArray(values) ? values.map((value) => value.trim()).filter(Boolean) : [];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleMethodsChange = (values) => {
    const normalized = normalizeList(values).slice(0, 1);
    setFilters((prev) => ({ ...prev, methods: normalized }));
  };

  const handleStatusesChange = (values) => {
    setFilters((prev) => ({ ...prev, statuses: normalizeList(values) }));
  };

  const handleTagsAllChange = (values) => {
    setFilters((prev) => ({ ...prev, tagsAll: normalizeList(values) }));
  };

  const handleTagsAnyChange = (values) => {
    setFilters((prev) => ({ ...prev, tagsAny: normalizeList(values) }));
  };

  const resetFilters = () => {
    setFilters(createDefaultFilters());
    setAreFiltersVisible(false);
  };

  const activeFilters = useMemo(() => {
    const list = [];
    if (filters.since) list.push('Since');
    if (filters.until) list.push('Until');
    if (filters.methods?.length) list.push('Method');
    if (filters.statuses?.length) list.push('Status codes');
    if (filters.path?.trim()) list.push('Path');
    if (filters.host?.trim()) list.push('Host');
    if (filters.tagsAll?.length) list.push('Tags (all)');
    if (filters.tagsAny?.length) list.push('Tags (any)');
    return list;
  }, [filters]);

  useEffect(() => {
    if (activeFilters.length > 0) {
      setAreFiltersVisible(true);
    }
  }, [activeFilters.length]);

  const buildPayload = () => {
    const toDate = (value) => {
      if (!value) return undefined;
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? undefined : date;
    };

    const statuses = (Array.isArray(filters.statuses) ? filters.statuses : [])
      .map((code) => Number(code))
      .filter((code) => Number.isFinite(code));

    const methods = normalizeList(filters.methods).map((method) => method.toUpperCase());
    const tagsAll = normalizeList(filters.tagsAll);
    const tagsAny = normalizeList(filters.tagsAny);

    const method = methods[0];

    return {
      since: toDate(filters.since),
      until: toDate(filters.until),
      method,
      path: filters.path?.trim() || undefined,
      host: filters.host?.trim() || undefined,
      tagsAll: tagsAll.length ? tagsAll : undefined,
      tagsAny: tagsAny.length ? tagsAny : undefined,
      statuses: statuses.length ? statuses : undefined
    };
  };

  const previewList = useMemo(() => {
    if (!preview) return [];
    const candidates =
      preview.matches ||
      preview.operations ||
      preview.items ||
      preview.sample ||
      preview.sampled ||
      preview.preview ||
      [];
    return Array.isArray(candidates) ? candidates : [];
  }, [preview]);

  const previewStats = useMemo(() => {
    if (!preview || typeof preview !== 'object') return [];
    const stats = [
      {
        key: 'processed',
        label: 'Processed',
        value: preview.processed ?? preview.processed_operations
      },
      { key: 'matched', label: 'Matched', value: preview.matched ?? preview.matched_operations },
      { key: 'updated', label: 'Updated', value: preview.updated ?? preview.updated_operations },
      { key: 'duration_ms', label: 'Duration (ms)', value: preview.duration_ms }
    ];
    return stats.filter((item) => item.value !== undefined && item.value !== null);
  }, [preview]);

  const isApplyResult = previewType === 'apply';

  const hasMatches = useMemo(() => {
    if (!preview) return false;
    const matched = preview?.matched ?? preview?.matched_operations;
    if (typeof matched === 'number') return matched > 0;
    return previewList.length > 0;
  }, [preview, previewList]);

  const statsTitle = isApplyResult ? 'Apply results' : 'Preview summary';
  const listTitle = isApplyResult ? 'Affected operations' : 'Preview matches';

  const multi = (name, label, options, selected, onChange) => (
    <OperationFilterValues
      name={name}
      label={label}
      options={options}
      selected={selected}
      onChange={onChange}
    />
  );
  return (
    <RuleDialog
      open={open}
      title={`Apply “${rule?.name || 'Rule'}” to history`}
      description="Filter stored operations, preview matches, then apply your rule."
      onClose={onClose}
      size="wide"
      busy={busy}
      footer={
        <>
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onPreview(buildPayload())}
            disabled={busy}
          >
            {loading ? 'Previewing…' : 'Preview matches'}
          </Button>
          <Button type="button" size="sm" onClick={() => onApply(buildPayload())} disabled={busy}>
            {applying ? 'Applying…' : 'Apply now'}
          </Button>
        </>
      }
    >
      <section className="rule-history-filters" aria-label="History filters">
        <header>
          <div>
            <h3>
              Filters <span className="rule-optional">(optional)</span>
            </h3>
            <p>
              {activeFilters.length
                ? `Active filters: ${activeFilters.join(', ')}`
                : 'No filters applied. Inspectr will search across all stored operations.'}
            </p>
          </div>
          <div className="rules-toolbar">
            {activeFilters.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                disabled={busy}
              >
                Clear filters
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-expanded={areFiltersVisible}
              aria-controls={`${id}-filters`}
              disabled={busy}
              onClick={() => setAreFiltersVisible((value) => !value)}
            >
              {areFiltersVisible ? 'Hide filters' : 'Show filters'}
            </Button>
          </div>
        </header>
        {areFiltersVisible && (
          <fieldset className="rule-history-fields" id={`${id}-filters`} disabled={busy}>
            <legend className="sr-only">Operation filters</legend>
            {['since', 'until'].map((name) => (
              <Field key={name}>
                <FieldLabel htmlFor={`${id}-${name}`}>
                  {name === 'since' ? 'Since' : 'Until'}
                </FieldLabel>
                <Input
                  id={`${id}-${name}`}
                  type="datetime-local"
                  name={name}
                  value={filters[name]}
                  onChange={handleChange}
                />
              </Field>
            ))}
            <Field>
              <FieldLabel htmlFor={`${id}-method`}>Method</FieldLabel>
              <select
                id={`${id}-method`}
                value={filters.methods[0] || ''}
                onChange={(event) =>
                  handleMethodsChange(event.target.value ? [event.target.value] : [])
                }
              >
                <option value="">All methods</option>
                {HTTP_METHOD_OPTIONS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </Field>
            {multi(
              'status',
              'Status codes',
              STATUS_CODE_OPTIONS,
              filters.statuses,
              handleStatusesChange
            )}
            <Field>
              <FieldLabel htmlFor={`${id}-path`}>Path contains</FieldLabel>
              <Input
                id={`${id}-path`}
                name="path"
                value={filters.path}
                onChange={handleChange}
                placeholder="/api/users"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${id}-host`}>Host</FieldLabel>
              <Input
                id={`${id}-host`}
                name="host"
                value={filters.host}
                onChange={handleChange}
                placeholder="api.example.com"
              />
            </Field>
            {multi('tagsAll', 'Tags (all)', selectableTags, filters.tagsAll, handleTagsAllChange)}
            {multi('tagsAny', 'Tags (any)', selectableTags, filters.tagsAny, handleTagsAnyChange)}
          </fieldset>
        )}
      </section>
      {error && (
        <p ref={errorRef} role="alert" className="rules-validation" tabIndex={-1}>
          {error}
        </p>
      )}
      {isApplyResult && !busy && !error && (
        <p className="rule-history-success" role="status">
          Rule applied to historical operations. Review the results below.
        </p>
      )}
      {previewStats.length > 0 && (
        <section
          ref={resultRef}
          tabIndex={-1}
          className="rule-history-summary"
          role="region"
          aria-label={statsTitle}
        >
          <header>
            <h3>{statsTitle}</h3>
            <p>Results from the last run.</p>
          </header>
          <dl>
            {previewStats.map((stat) => (
              <div key={stat.key}>
                <dt>{stat.label}</dt>
                <dd>{stat.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {previewList.length > 0 && (
        <section className="rule-history-matches" aria-label={listTitle}>
          <h3>{listTitle}</h3>
          <ul>
            {previewList.map((item, index) => {
              const method = item.method || item.req_method || item.http_method;
              const path = item.path || item.req_path || item.url || item.request_path;
              const status = item.status ?? item.res_status ?? item.http_status;
              const at = item.time || item.ts || item.timestamp || item.at;
              return (
                <li key={item.id || index}>
                  <div className="rule-history-operation">
                    {method && <MethodLabel method={method} />}
                    {path && <span className="rule-history-path">{path}</span>}
                    {status != null && <StatusBadge status={status} />}
                  </div>
                  {at && <time>{String(at)}</time>}
                  {!method && !path && status == null && <pre>{JSON.stringify(item, null, 2)}</pre>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {!busy && preview && !hasMatches && (
        <p className="rule-dialog-state">No matching operations found for the selected filters.</p>
      )}
    </RuleDialog>
  );
}
