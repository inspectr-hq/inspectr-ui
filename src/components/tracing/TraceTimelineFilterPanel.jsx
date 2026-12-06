import React from 'react';
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle, Description } from '@headlessui/react';
import { RiCloseLine, RiRestartLine } from '@remixicon/react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import {
  InspectrTheme,
  useInspectrColorScheme,
  useInspectrThemeStyle,
  buildFoundationThemeStyle
} from '../ui/theme';
import { useInspectr } from '../../context/InspectrContext.jsx';
import OperationFilterValues from '../operations/OperationFilterValues.jsx';
import { countTraceFilters } from '../../utils/traceFilters.js';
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
function Section({ title, reset, children }) {
  return (
    <section className="trace-filter-section" aria-label={title}>
      <div className="operation-filter-section-heading">
        <h3>{title}</h3>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="filter-section-reset"
          aria-label={`Reset ${title} filters`}
          onClick={reset}
        >
          <RiRestartLine />
          Reset
        </Button>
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
  const theme = useInspectrColorScheme();
  const { themeConfig } = useInspectr();
  const ownerStyle = useInspectrThemeStyle();
  const portalStyle = ownerStyle ?? buildFoundationThemeStyle(themeConfig);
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
  return (
    <Dialog open={isOpen} onClose={onClose} className="relative z-[9999]">
      <InspectrTheme theme={theme} style={portalStyle}>
        <DialogBackdrop className="fixed inset-0 bg-black/10 backdrop-blur-sm" />
        <DialogPanel className="operation-filter-sheet trace-filter-sheet fixed inset-y-0 left-0 flex max-w-full flex-col border-r border-border bg-background text-foreground shadow-xl">
          <header className="operation-filter-header">
            <DialogTitle className="text-base font-medium">Trace filters</DialogTitle>
            <Description className="mt-1 text-ui text-muted-foreground">
              Filter operations within this trace.
            </Description>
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
              <Button type="button" variant="ghost" size="sm" onClick={() => setFilters({})}>
                Reset all filters
              </Button>
            </div>
            {showMcp && (
              <Section title="MCP" reset={() => reset(mcpKeys)}>
                {mcpFields.map(([key, label, options]) => multi(key, label, options))}
                {range('Total tokens', 'tokenMin', 'tokenMax')}
              </Section>
            )}
            <Section title="HTTP" reset={() => reset(['status', 'method', 'path'])}>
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
            <Section title="Tags" reset={() => reset(['tags'])}>
              {multi('tags', 'Trace tag', tagOptions)}
            </Section>
            <Section
              title="Timing & Host"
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
        </DialogPanel>
      </InspectrTheme>
    </Dialog>
  );
}
