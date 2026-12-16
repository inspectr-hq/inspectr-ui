import React from 'react';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from '../ui/sheet.jsx';
import { RiCloseLine, RiRestartLine } from '@remixicon/react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import OperationFilterValues from '../operations/OperationFilterValues.jsx';
import { countTraceFilters, hasTraceFilterValue } from '../../utils/traceFilters.js';
import '../../styles/trace-overview.css';

const mcpKeys = [
  'mcpTool',
  'mcpResource',
  'mcpPrompt',
  'mcpMethod',
  'mcpCategory',
  'tokenMin',
  'tokenMax'
];
function Section({ title, reset, active, children }) {
  return (
    <section className="trace-filter-section" aria-label={title}>
      <div className="operation-filter-section-heading">
        <h3>{title}</h3>
        <div className="flex shrink-0 items-center gap-2">
          {active && (
            <span
              className="inline-flex h-5 items-center rounded-full bg-primary/10 px-2 text-[11px] font-medium text-primary"
              aria-live="polite"
            >
              Active
            </span>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="filter-section-reset"
            aria-label={`Reset ${title} filters`}
            disabled={!active}
            onClick={reset}
          >
            <RiRestartLine />
            Reset
          </Button>
        </div>
      </div>
      <div className="operation-filter-fields">{children}</div>
    </section>
  );
}
export default function TraceTimelineFilterPanel({
  isOpen,
  onClose,
  filters = {},
  setFilters,
  statusOptions = [],
  methodOptions = [],
  tagOptions = [],
  mcpToolOptions = [],
  mcpResourceOptions = [],
  mcpPromptOptions = [],
  mcpCategoryOptions = [],
  mcpMethodOptions = [],
  hostOptions = [],
  hasMcpOperations = false,
  persistFilters = false,
  onPersistFiltersChange = () => {},
  totalCount
}) {
  const update = (key, value) => setFilters((previous) => ({ ...previous, [key]: value }));
  const reset = (keys) =>
    setFilters((previous) =>
      Object.fromEntries(Object.entries(previous).filter(([key]) => !keys.includes(key)))
    );
  const multi = (key, label, options) => (
    <OperationFilterValues
      key={key}
      name={key}
      label={label}
      options={options}
      selected={filters[key] || []}
      onChange={(values) => update(key, values)}
    />
  );
  const mcpFields = [
    ['mcpTool', 'MCP tool', mcpToolOptions],
    ['mcpResource', 'MCP resource', mcpResourceOptions],
    ['mcpPrompt', 'MCP prompt', mcpPromptOptions],
    ['mcpMethod', 'MCP method', mcpMethodOptions],
    ['mcpCategory', 'MCP category', mcpCategoryOptions]
  ].filter(([key, , options]) => options.length || filters[key]?.length);
  const showMcp =
    hasMcpOperations ||
    mcpFields.length > 0 ||
    mcpKeys.some(
      (key) => filters[key] != null && filters[key] !== '' && !Array.isArray(filters[key])
    );
  const range = (title, minKey, maxKey) => (
    <fieldset className="operation-filter-field">
      <legend>{title}</legend>
      <div className="operation-filter-columns">
        {[
          [minKey, 'minimum', 'Min'],
          [maxKey, 'maximum', 'Max']
        ].map(([key, bound, placeholder]) => (
          <Input
            key={key}
            type="number"
            min="0"
            aria-label={`${title} ${bound}`}
            placeholder={placeholder}
            value={filters[key] ?? ''}
            onChange={(event) => update(key, event.target.value)}
          />
        ))}
      </div>
    </fieldset>
  );
  const active = countTraceFilters(filters);
  const sectionActive = (keys) => keys.some((key) => hasTraceFilterValue(filters[key]));
  return (
    <Sheet
      open={isOpen}
      onOpenChange={(next) => {
        if (!next) onClose?.();
      }}
    >
      <SheetContent showCloseButton={false} className="operation-filter-sheet trace-filter-sheet">
        <header className="operation-filter-header">
          <SheetTitle className="text-base font-medium">Trace filters</SheetTitle>
          <SheetDescription className="mt-1 text-ui text-muted-foreground">
            Filter operations within this trace.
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
            <RiCloseLine />
          </Button>
        </header>
        <div className="trace-filter-content">
          <div className="trace-filter-preferences">
            <label className="trace-filter-keep">
              Keep trace filters on reload
              <button
                type="button"
                role="switch"
                aria-label="Keep trace filters on reload"
                aria-checked={persistFilters}
                className="filter-keep-switch"
                onClick={() => onPersistFiltersChange(!persistFilters)}
              >
                <span />
              </button>
            </label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!active}
              onClick={() => setFilters({})}
            >
              Reset all filters
            </Button>
          </div>
          {showMcp && (
            <Section title="MCP" active={sectionActive(mcpKeys)} reset={() => reset(mcpKeys)}>
              {mcpFields.map(([key, label, options]) => multi(key, label, options))}
              {range('Total tokens', 'tokenMin', 'tokenMax')}
            </Section>
          )}
          <Section
            title="HTTP"
            active={sectionActive(['status', 'method', 'path'])}
            reset={() => reset(['status', 'method', 'path'])}
          >
            {multi('status', 'HTTP status', statusOptions)}
            {multi('method', 'HTTP method', methodOptions)}
            <div className="operation-filter-field">
              <label htmlFor="trace-filter-path">Trace path</label>
              <Input
                id="trace-filter-path"
                placeholder="e.g. /mcp"
                value={filters.path ?? ''}
                onChange={(event) => update('path', event.target.value)}
              />
            </div>
          </Section>
          <Section title="Tags" active={sectionActive(['tags'])} reset={() => reset(['tags'])}>
            {multi('tags', 'Trace tag', tagOptions)}
          </Section>
          <Section
            title="Timing & Host"
            active={sectionActive(['durationMin', 'durationMax', 'host'])}
            reset={() => reset(['durationMin', 'durationMax', 'host'])}
          >
            {range('Duration (ms)', 'durationMin', 'durationMax')}
            {multi('host', 'Host', hostOptions)}
          </Section>
        </div>
        <footer className="operation-filter-footer" aria-live="polite">
          {totalCount != null && (
            <span>
              <strong>{totalCount}</strong> matching operations
            </span>
          )}
          <span>
            {active} active {active === 1 ? 'filter' : 'filters'}
          </span>
        </footer>
      </SheetContent>
    </Sheet>
  );
}
