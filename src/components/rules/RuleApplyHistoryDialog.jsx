// src/components/rules/RuleApplyHistoryDialog.jsx
import React, { useEffect, useMemo, useState } from 'react';
import TagsInput from '../TagsInput.jsx';
import { getMethodTagClass } from '../../utils/getMethodClass.js';
import { getStatusClass } from '../../utils/getStatusClass.js';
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
      { key: 'processed', label: 'Processed', value: preview.processed },
      { key: 'matched', label: 'Matched', value: preview.matched },
      { key: 'updated', label: 'Updated', value: preview.updated },
      { key: 'duration_ms', label: 'Duration (ms)', value: preview.duration_ms }
    ];
    return stats.filter((item) => item.value !== undefined && item.value !== null);
  }, [preview]);

  const isApplyResult = previewType === 'apply';

  const hasMatches = useMemo(() => {
    if (!preview) return false;
    if (typeof preview?.matched === 'number') return preview.matched > 0;
    return previewList.length > 0;
  }, [preview, previewList]);

  const statsTitle = isApplyResult ? 'Apply results' : 'Preview summary';
  const listTitle = isApplyResult ? 'Affected operations' : 'Preview matches';

  const renderItem = (item, idx) => {
    const method = item.method || item.req_method || item.http_method;
    const path = item.path || item.req_path || item.url || item.request_path;
    const status = item.status || item.res_status || item.http_status;
    const at = item.time || item.ts || item.timestamp || item.at;
    return (
      <li
        key={idx}
        className="rounded-sm border border-gray-200 bg-white p-3 text-xs dark:border-gray-800 dark:bg-gray-900"
      >
        <div className="flex flex-wrap items-center gap-2">
          {method && (
            <span className="inline-flex items-center rounded-sm bg-gray-100 px-2 py-0.5 font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
              {method}
            </span>
          )}
          {path && <span className="truncate text-gray-800 dark:text-gray-200">{path}</span>}
          {status != null && (
            <span className="ml-auto inline-flex items-center rounded-sm bg-gray-100 px-2 py-0.5 font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
              {String(status)}
            </span>
          )}
        </div>
        {at && <div className="mt-1 text-gray-500 dark:text-gray-400">{String(at)}</div>}
        {!method && !path && !status && (
          <pre className="mt-2 overflow-auto text-[10px] leading-tight text-gray-600 dark:text-gray-400">
            {JSON.stringify(item, null, 2)}
          </pre>
        )}
      </li>
    );
  };

  return !open ? null : (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 !mt-0">
      <div className="w-full max-w-3xl overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xl dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-start justify-between gap-4 border-b border-gray-200 px-4 py-4 dark:border-gray-800 sm:px-6">
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-50">
              Apply “{rule?.name}” to history
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Optionally set filters, review the results, then apply.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center rounded-md border border-gray-300 p-2 text-gray-500 transition hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            aria-label="Close"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4"
            >
              <line x1="18" x2="6" y1="6" y2="18" />
              <line x1="6" x2="18" y1="6" y2="18" />
            </svg>
          </button>
        </div>
        <div className="max-h-[80vh] overflow-auto p-4 sm:p-6">
          <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  Filters (optional)
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {activeFilters.length === 0
                    ? 'No filters applied. Inspectr will search across all stored operations.'
                    : `Active filters: ${activeFilters.join(', ')}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {activeFilters.length > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="rounded-sm border border-gray-300 px-2 py-1 text-xs font-medium text-gray-600 transition hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    Clear filters
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setAreFiltersVisible((prev) => !prev)}
                  className="rounded-sm border border-transparent bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700 transition hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  {areFiltersVisible ? 'Hide filters' : 'Show filters'}
                </button>
              </div>
            </div>

            {areFiltersVisible && (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="text-xs text-gray-700 dark:text-gray-300">
                  Since
                  <input
                    type="datetime-local"
                    name="since"
                    value={filters.since}
                    onChange={handleChange}
                    className="mt-1 w-full rounded-sm border border-gray-300 bg-white p-2 text-sm dark:border-gray-700 dark:bg-gray-900"
                  />
                </label>
                <label className="text-xs text-gray-700 dark:text-gray-300">
                  Until
                  <input
                    type="datetime-local"
                    name="until"
                    value={filters.until}
                    onChange={handleChange}
                    className="mt-1 w-full rounded-sm border border-gray-300 bg-white p-2 text-sm dark:border-gray-700 dark:bg-gray-900"
                  />
                </label>
                <div className="text-xs text-gray-700 dark:text-gray-300">
                  <span>Method</span>
                  <div className="mt-1">
                    <TagsInput
                      options={HTTP_METHOD_OPTIONS}
                      selected={filters.methods}
                      onChange={handleMethodsChange}
                      placeholder="Select method"
                      colorFn={getMethodTagClass}
                    />
                  </div>
                </div>
                <div className="text-xs text-gray-700 dark:text-gray-300">
                  <span>Status codes</span>
                  <div className="mt-1">
                    <TagsInput
                      options={STATUS_CODE_OPTIONS}
                      selected={filters.statuses}
                      onChange={handleStatusesChange}
                      placeholder="Add status code..."
                      colorFn={getStatusClass}
                    />
                  </div>
                </div>
                <label className="text-xs text-gray-700 dark:text-gray-300">
                  Path contains
                  <input
                    type="text"
                    name="path"
                    placeholder="/api/users"
                    value={filters.path}
                    onChange={handleChange}
                    className="mt-1 w-full rounded-sm border border-gray-300 bg-white p-2 text-sm dark:border-gray-700 dark:bg-gray-900"
                  />
                </label>
                <label className="text-xs text-gray-700 dark:text-gray-300">
                  Host
                  <input
                    type="text"
                    name="host"
                    placeholder="api.example.com"
                    value={filters.host}
                    onChange={handleChange}
                    className="mt-1 w-full rounded-sm border border-gray-300 bg-white p-2 text-sm dark:border-gray-700 dark:bg-gray-900"
                  />
                </label>
                <div className="text-xs text-gray-700 dark:text-gray-300">
                  <span>Tags (all)</span>
                  <div className="mt-1">
                    <TagsInput
                      options={selectableTags}
                      selected={filters.tagsAll}
                      onChange={handleTagsAllChange}
                      placeholder="Add tag..."
                    />
                  </div>
                </div>
                <div className="text-xs text-gray-700 dark:text-gray-300">
                  <span>Tags (any)</span>
                  <div className="mt-1">
                    <TagsInput
                      options={selectableTags}
                      selected={filters.tagsAny}
                      onChange={handleTagsAnyChange}
                      placeholder="Add tag..."
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {isApplyResult && !applying && !error && (
            <div className="mt-3 rounded-sm border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300">
              Rule applied to historical operations. Review the results below.
            </div>
          )}

          {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}

          <div className="mt-4 flex w-full items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => onPreview(buildPayload())}
              disabled={loading}
              className="inline-flex items-center rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-900 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-70 dark:border-gray-700 dark:text-gray-50 dark:hover:bg-gray-800"
            >
              {loading ? 'Previewing…' : 'Preview matches'}
            </button>
            <button
              type="button"
              onClick={() => onApply(buildPayload())}
              disabled={applying}
              className="inline-flex items-center rounded-md border border-transparent bg-blue-500 px-3 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-70 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              {applying ? 'Applying…' : 'Apply now'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              Cancel
            </button>
          </div>

          {previewStats.length > 0 && (
            <div className="mt-6 space-y-2">
              <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-50">
                {statsTitle}
              </h4>
              <div className="grid gap-3 sm:grid-cols-2">
                {previewStats.map((stat) => (
                  <div
                    key={stat.key}
                    className="flex items-center justify-between rounded-sm border border-gray-200 bg-gray-50 px-4 py-3 dark:border-gray-800 dark:bg-gray-900"
                  >
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                      {stat.label}
                    </span>
                    <span className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                      {stat.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {previewList.length > 0 && (
            <div className="mt-6">
              <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-50">{listTitle}</h4>
              <ul className="mt-2 space-y-2">{previewList.map(renderItem)}</ul>
            </div>
          )}

          {!loading && preview && !hasMatches && (
            <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
              No matching operations found for the selected filters.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
