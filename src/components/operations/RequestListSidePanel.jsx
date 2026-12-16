import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useInspectr } from '../../context/InspectrContext.jsx';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from '../ui/sheet.jsx';
import { Button } from '../ui/button.jsx';
import { Input } from '../ui/input.jsx';
import { HTTP_METHOD_OPTIONS, STATUS_CODE_OPTIONS } from '@/utils/operationFilterOptions.js';
import OperationFilterValues from './OperationFilterValues.jsx';
import TraceFilterPicker from './TraceFilterPicker.jsx';

function Reset({ onClick, label, disabled = false }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="filter-section-reset"
      aria-label={`Reset ${label}`}
      disabled={disabled}
      onClick={onClick}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
      >
        <path d="M3 11a9 9 0 1 1 2.6 7M3 4v7h7" />
      </svg>
      Reset
    </Button>
  );
}

function Heading({
  title,
  reset,
  primary = false,
  children,
  status,
  isActive = false,
  resetDisabled = false
}) {
  return (
    <div className={`operation-filter-section-heading ${primary ? 'filter-primary-band' : ''}`}>
      <h3>{title}</h3>
      {children}
      <div className="flex shrink-0 items-center gap-2">
        {status && (
          <span
            className={`inline-flex h-5 items-center rounded-full px-2 text-[11px] font-medium ${isActive ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}
            aria-live="polite"
          >
            {status}
          </span>
        )}
        <Reset
          onClick={reset}
          disabled={resetDisabled}
          label={title === 'Filters' ? 'all filters' : title === 'Sorting' ? 'sorting' : title}
        />
      </div>
    </div>
  );
}

function Section({ title, reset, active = false, children }) {
  return (
    <section className="operation-filter-section" aria-label={title}>
      <Heading
        title={title}
        reset={reset}
        isActive={active}
        status={active ? 'Active' : undefined}
        resetDisabled={!active}
      />
      <div className="operation-filter-fields">{children}</div>
    </section>
  );
}

const hasValue = (value) => {
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'string') return value.trim().length > 0;
  return value != null && value !== false;
};

function KeepOnReload({ label, checked, onChange }) {
  return (
    <label className="filter-keep-setting" title={label}>
      Persist
      <button
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={checked}
        className="filter-keep-switch"
        onClick={() => onChange?.(checked ? 'false' : 'true')}
      >
        <span />
      </button>
    </label>
  );
}

const RequestListSidePanel = ({
  isOpen,
  onClose,
  sortField,
  sortDirection,
  filters = {},
  setSortField,
  setSortDirection,
  setFilters,
  tagOptions = [],
  mcpToolOptions = [],
  mcpResourceOptions = [],
  mcpPromptOptions = [],
  mcpCategoryOptions = [],
  mcpMethodOptions = [],
  traceOptions,
  persistFilters = false,
  onPersistFiltersChange,
  persistSort = false,
  onPersistSortChange,
  totalCount,
  activeFiltersCount = 0
}) => {
  const { eventDB } = useInspectr();
  const capturedTraces = useLiveQuery(
    () => (isOpen && !traceOptions ? (eventDB?.getTraceOptions?.() ?? []) : []),
    [eventDB, isOpen, traceOptions],
    []
  );
  // Reset sort options
  const handleResetSort = () => {
    setSortField('time');
    setSortDirection('desc');
  };

  // Reset filters
  const handleResetFilters = () => {
    setFilters({});
  };
  const handleResetTimeFilters = () => {
    setFilters((prev) => ({
      ...prev,
      timestampRange: undefined,
      customStart: undefined,
      customEnd: undefined
    }));
  };
  const handleResetHttpFilters = () => {
    setFilters((prev) => ({
      ...prev,
      status: [],
      method: [],
      path: ''
    }));
  };
  const handleResetTagFilters = () => {
    setFilters((prev) => ({
      ...prev,
      tags: []
    }));
  };
  const handleResetTraceFilter = () => {
    setFilters((prev) => ({ ...prev, traceId: '' }));
  };
  const handleResetMcpFilters = () => {
    setFilters((prev) => ({
      ...prev,
      mcpTool: [],
      mcpResource: [],
      mcpPrompt: [],
      mcpCategory: [],
      mcpMethod: []
    }));
  };
  const handleResetTimingFilters = () => {
    setFilters((prev) => ({
      ...prev,
      durationMin: '',
      durationMax: '',
      host: ''
    }));
  };

  // Handle preset time range change
  const handlePresetTimeRangeChange = (e) => {
    const value = e.target.value;
    // When a preset is selected, update timestampRange as string and clear any custom range values.
    setFilters((prev) => ({
      ...prev,
      timestampRange: value,
      customStart: undefined,
      customEnd: undefined
    }));
  };

  // Handle custom range change - update the timestampRange as an object.
  const handleCustomRangeChange = (field, value) => {
    setFilters((prev) => ({
      ...prev,
      // clear the preset if any custom value is provided
      timestampRange: {
        ...((typeof prev.timestampRange === 'object' && prev.timestampRange) || {}),
        [field]: value
      }
    }));
  };

  const update = (key, value) => setFilters((current) => ({ ...current, [key]: value }));
  const multi = (name, label, options) => (
    <OperationFilterValues
      key={name}
      name={name}
      label={label}
      options={options}
      selected={filters[name] || []}
      onChange={(value) => update(name, value)}
    />
  );
  const text = (name, label, placeholder) => (
    <div className="operation-filter-field">
      <label htmlFor={`operation-filter-${name}`}>{label}</label>
      <Input
        id={`operation-filter-${name}`}
        placeholder={placeholder}
        value={filters[name] || ''}
        onChange={(event) => update(name, event.target.value)}
      />
    </div>
  );
  const mcpFields = [
    ['mcpTool', 'MCP tool', mcpToolOptions],
    ['mcpResource', 'MCP resource', mcpResourceOptions],
    ['mcpPrompt', 'MCP prompt', mcpPromptOptions],
    ['mcpMethod', 'MCP method', mcpMethodOptions],
    ['mcpCategory', 'MCP category', mcpCategoryOptions]
  ].filter(([key, , options]) => options.length || filters[key]?.length);
  const range = typeof filters.timestampRange === 'object' ? filters.timestampRange : {};
  const hasCustomTimeRange = Boolean(
    range?.start || range?.end || filters.customStart || filters.customEnd
  );
  const timeFilterActive = Boolean(
    hasCustomTimeRange || (typeof filters.timestampRange === 'string' && filters.timestampRange)
  );
  const httpFilterActive = ['status', 'method', 'path'].some((key) => hasValue(filters[key]));
  const tagsFilterActive = hasValue(filters.tags);
  const mcpFilterActive = mcpFields.some(([key]) => hasValue(filters[key]));
  const timingFilterActive = ['durationMin', 'durationMax', 'host'].some((key) =>
    hasValue(filters[key])
  );
  const sortingIsDefault = sortField === 'time' && sortDirection === 'desc';
  return (
    <Sheet
      open={isOpen}
      onOpenChange={(next) => {
        if (!next) onClose?.();
      }}
    >
      <SheetContent showCloseButton={false} className="operation-filter-sheet">
        <header className="operation-filter-header">
          <SheetTitle className="text-base font-medium">Filter & Sort</SheetTitle>
          <SheetDescription className="mt-1 text-[13px] text-muted-foreground">
            Changes apply immediately to request history.
          </SheetDescription>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-2 top-2"
            aria-label="Close"
            autoFocus
            onClick={onClose}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <path d="m6 6 12 12M6 18 18 6" />
            </svg>
          </Button>
        </header>
        <div className="operation-filter-scroll">
          <section className="operation-filter-sorting" aria-label="Sorting">
            <Heading
              title="Sorting"
              reset={handleResetSort}
              primary
              status={sortingIsDefault ? 'Default' : 'Custom'}
              isActive={!sortingIsDefault}
              resetDisabled={sortingIsDefault}
            >
              <KeepOnReload
                label="Keep sorting on reload"
                checked={persistSort}
                onChange={onPersistSortChange}
              />
            </Heading>
            <div className="operation-filter-columns">
              {[
                [
                  'By field',
                  'sortField',
                  sortField,
                  setSortField,
                  [
                    ['time', 'Timestamp'],
                    ['status_code', 'Status'],
                    ['method', 'Method']
                  ]
                ],
                [
                  'Direction',
                  'sortDirection',
                  sortDirection,
                  setSortDirection,
                  [
                    ['asc', 'Ascending'],
                    ['desc', 'Descending']
                  ]
                ]
              ].map(([legend, name, selected, change, options]) => (
                <fieldset key={name} className="filter-sort-options">
                  <legend>{legend}</legend>
                  <div>
                    {options.map(([value, label]) => (
                      <label key={value}>
                        <input
                          type="radio"
                          name={name}
                          value={value}
                          checked={selected === value}
                          onChange={() => change(value)}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          </section>
          <div className="filter-main-heading">
            <Heading
              title="Filters"
              reset={handleResetFilters}
              primary
              status={`${activeFiltersCount} active`}
              isActive={activeFiltersCount > 0}
              resetDisabled={activeFiltersCount === 0}
            >
              <KeepOnReload
                label="Keep filters on reload"
                checked={persistFilters}
                onChange={onPersistFiltersChange}
              />
            </Heading>
          </div>
          <Section title="Time" reset={handleResetTimeFilters} active={timeFilterActive}>
            <div className="operation-filter-field">
              <label htmlFor="operation-time-range">Quick time range</label>
              <select
                id="operation-time-range"
                value={typeof filters.timestampRange === 'string' ? filters.timestampRange : ''}
                onChange={handlePresetTimeRangeChange}
              >
                <option value="">Any</option>
                {[
                  ['5M', 'Last 5 minutes'],
                  ['15M', 'Last 15 minutes'],
                  ['30M', 'Last 30 minutes'],
                  ['1H', 'Last 1 hour'],
                  ['3H', 'Last 3 hours'],
                  ['6H', 'Last 6 hours'],
                  ['12H', 'Last 12 hours'],
                  ['24H', 'Last 24 hours'],
                  ['48H', 'Last 48 hours'],
                  ['week', 'Last Week'],
                  ['month', 'Last Month']
                ].map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <fieldset className="operation-filter-field">
              <legend>Specific time range</legend>
              <div className="operation-filter-columns">
                {[
                  ['start', 'From'],
                  ['end', 'To']
                ].map(([key, label]) => (
                  <div key={key} className="operation-filter-field">
                    <label htmlFor={`operation-date-${key}`}>{label}</label>
                    <Input
                      id={`operation-date-${key}`}
                      type="datetime-local"
                      value={range?.[key] || ''}
                      onChange={(event) => handleCustomRangeChange(key, event.target.value)}
                    />
                  </div>
                ))}
              </div>
            </fieldset>
          </Section>
          <Section title="HTTP" reset={handleResetHttpFilters} active={httpFilterActive}>
            {multi('status', 'HTTP status', STATUS_CODE_OPTIONS)}
            {multi('method', 'HTTP method', HTTP_METHOD_OPTIONS)}
            {text('path', 'Path', 'e.g. /api/users')}
          </Section>
          <Section title="Tags" reset={handleResetTagFilters} active={tagsFilterActive}>
            {multi('tags', 'Tags', tagOptions)}
          </Section>
          <Section title="Trace" reset={handleResetTraceFilter} active={hasValue(filters.traceId)}>
            <TraceFilterPicker
              options={traceOptions ?? capturedTraces ?? []}
              value={filters.traceId || ''}
              onChange={(value) => update('traceId', value)}
            />
          </Section>
          {mcpFields.length > 0 && (
            <Section title="MCP" reset={handleResetMcpFilters} active={mcpFilterActive}>
              {mcpFields.map(([key, label, options]) => multi(key, label, options))}
            </Section>
          )}
          <Section
            title="Timing & Host"
            reset={handleResetTimingFilters}
            active={timingFilterActive}
          >
            <fieldset className="operation-filter-field">
              <legend>Duration (ms)</legend>
              <div className="operation-filter-columns">
                {[
                  ['durationMin', 'Minimum duration', 'Min'],
                  ['durationMax', 'Maximum duration', 'Max']
                ].map(([key, label, placeholder]) => (
                  <div key={key} className="operation-filter-field">
                    <label htmlFor={`operation-filter-${key}`}>{label}</label>
                    <Input
                      id={`operation-filter-${key}`}
                      type="number"
                      min="0"
                      placeholder={placeholder}
                      value={filters[key] ?? ''}
                      onChange={(event) => update(key, event.target.value)}
                    />
                  </div>
                ))}
              </div>
            </fieldset>
            {text('host', 'Host', 'e.g. localhost')}
          </Section>
        </div>
        <footer className="operation-filter-footer" aria-live="polite">
          {totalCount != null && (
            <>
              <strong>{totalCount}</strong> matching operations
            </>
          )}
          <span>
            {activeFiltersCount} active {activeFiltersCount === 1 ? 'filter' : 'filters'}
          </span>
        </footer>
      </SheetContent>
    </Sheet>
  );
};

export default RequestListSidePanel;
