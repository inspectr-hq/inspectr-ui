import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription
} from '@/components/ui/sheet';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Field, FieldGroup, FieldSet, FieldLegend, FieldLabel } from '@/components/ui/field';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { defaultSort, timeRanges } from '@/operationFilters';
import { mcpBadgeVariant } from '@/mcpCategory';
import { FilterReset as Reset } from './FilterReset';

function FilterValues({ name, label, options, selected = [], onChange }) {
  const id = useId();
  const input = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const choices = [...new Set([...options, ...selected])].filter(
    (value) => !selected.includes(value) && value.toLowerCase().includes(query.toLowerCase())
  );
  useEffect(() => {
    if (open)
      document.getElementById(id + '-option-' + active)?.scrollIntoView({ block: 'nearest' });
  }, [open, id, active, query]);
  const remove = (value) => onChange(selected.filter((entry) => entry !== value));
  const add = (value) => {
    onChange([...selected, value]);
    setQuery('');
    setActive(0);
    input.current?.focus();
  };
  const variant =
    name === 'mcpTool'
      ? 'mcp-tool'
      : name === 'mcpResource'
        ? 'mcp-resource'
        : name === 'mcpPrompt'
          ? 'mcp-prompt'
          : 'secondary';
  const placeholder =
    name === 'status'
      ? 'status code'
      : name === 'method'
        ? 'method'
        : name.startsWith('mcp')
          ? label
          : label.toLowerCase();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {selected.length > 0 && (
        <div className="filter-selected-values">
          {selected.map((value) => (
            <Badge
              variant={
                name === 'status'
                  ? Number(value) >= 400
                    ? 'destructive'
                    : 'success'
                  : name === 'mcpMethod' || name === 'mcpCategory'
                    ? mcpBadgeVariant(value, value)
                    : variant
              }
              key={value}
            >
              <span
                className={name === 'method' ? 'http-method' : undefined}
                data-method={name === 'method' ? value : undefined}
              >
                {value}
              </span>
              <button
                type="button"
                aria-label={'Remove ' + label + ' ' + value}
                onClick={() => remove(value)}
              >
                <X aria-hidden="true" />
              </button>
            </Badge>
          ))}
        </div>
      )}
      <Popover
        open={open}
        onOpenChange={(value) => {
          setOpen(value);
          setQuery('');
          setActive(0);
        }}
      >
        <PopoverTrigger asChild>
          <Button
            id={id}
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-controls={id + '-options'}
            aria-label={'Add ' + label}
            className="filter-value-trigger"
          >
            <span>Add {placeholder}...</span>
            <ChevronDown data-icon="inline-end" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="filter-values-popover"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            input.current?.focus();
          }}
        >
          <Input
            ref={input}
            aria-label={label + ' search'}
            placeholder={'Search ' + label.toLowerCase() + '...'}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls={id + '-options'}
            aria-activedescendant={choices[active] ? id + '-option-' + active : undefined}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setActive((index) => Math.min(index + 1, choices.length - 1));
              }
              if (event.key === 'ArrowUp') {
                event.preventDefault();
                setActive((index) => Math.max(0, index - 1));
              }
              if (event.key === 'Enter' && choices[active]) {
                event.preventDefault();
                add(choices[active]);
              }
              if (event.key === 'Backspace' && !query && selected.length) remove(selected.at(-1));
            }}
          />
          <div
            role="listbox"
            id={id + '-options'}
            aria-label={label + ' options'}
            className="filter-value-options"
          >
            {choices.map((value, index) => (
              <button
                type="button"
                role="option"
                id={id + '-option-' + index}
                aria-selected={active === index}
                key={value}
                onMouseEnter={() => setActive(index)}
                onClick={() => add(value)}
              >
                {value}
              </button>
            ))}
          </div>
          {!choices.length && (
            <p className="filter-no-options" role="status">
              No additional matches
            </p>
          )}
        </PopoverContent>
      </Popover>
    </Field>
  );
}
function FilterSection({ title, reset, children }) {
  return (
    <section aria-label={title} className="operation-filter-section">
      <div className="operation-filter-section-heading">
        <h3>{title}</h3>
        <Reset label={title} onClick={reset} />
      </div>
      <FieldGroup>{children}</FieldGroup>
    </section>
  );
}
export function OperationFilters({ model: m, trigger }) {
  const f = m.filters;
  const update = (key, value) => m.updateFilters({ ...f, [key]: value });
  const reset = (keys) =>
    m.updateFilters(Object.fromEntries(Object.entries(f).filter(([key]) => !keys.includes(key))));
  const multi = (name, label) => (
    <FilterValues
      key={name}
      name={name}
      label={label}
      options={m.filterOptions[name]}
      selected={f[name]}
      onChange={(value) => update(name, value)}
    />
  );
  const text = (key, label, placeholder) => (
    <Field>
      <FieldLabel htmlFor={'operation-filter-' + key}>{label}</FieldLabel>
      <Input
        id={'operation-filter-' + key}
        placeholder={placeholder}
        value={f[key] || ''}
        onChange={(event) => update(key, event.target.value)}
      />
    </Field>
  );
  const mcpFields = [
    ['mcpTool', 'MCP tool'],
    ['mcpResource', 'MCP resource'],
    ['mcpPrompt', 'MCP prompt'],
    ['mcpMethod', 'MCP method'],
    ['mcpCategory', 'MCP category']
  ];
  const range = typeof f.timestampRange === 'object' ? f.timestampRange : {};
  return (
    <Sheet>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent side="left" className="operation-filter-sheet">
        <SheetHeader>
          <SheetTitle>Filter & Sort</SheetTitle>
          <SheetDescription>Changes apply immediately to request history.</SheetDescription>
        </SheetHeader>
        <div className="operation-filter-scroll">
          <section aria-label="Sorting" className="operation-filter-sorting">
            <div className="operation-filter-section-heading filter-primary-band">
              <h3>Sorting</h3>
              <Field orientation="horizontal">
                <FieldLabel htmlFor="keep-operation-sort">Keep on reload</FieldLabel>
                <Switch
                  id="keep-operation-sort"
                  aria-label="Keep sorting on reload"
                  checked={m.keepSort}
                  onCheckedChange={m.setKeepSort}
                />
              </Field>
              <Reset label="sorting" onClick={() => m.updateSort({ ...defaultSort })} />
            </div>
            <div className="operation-filter-columns">
              <FieldSet>
                <FieldLegend>By field</FieldLegend>
                <FieldGroup>
                  {[
                    ['time', 'Timestamp'],
                    ['status_code', 'Status'],
                    ['method', 'Method']
                  ].map(([value, label]) => (
                    <Field orientation="horizontal" key={value}>
                      <input
                        type="radio"
                        id={'sort-' + value}
                        name="operation-sort-field"
                        checked={m.sort.field === value}
                        onChange={() => m.updateSort({ ...m.sort, field: value })}
                      />
                      <FieldLabel htmlFor={'sort-' + value}>{label}</FieldLabel>
                    </Field>
                  ))}
                </FieldGroup>
              </FieldSet>
              <FieldSet>
                <FieldLegend>Direction</FieldLegend>
                <FieldGroup>
                  {[
                    ['asc', 'Ascending'],
                    ['desc', 'Descending']
                  ].map(([value, label]) => (
                    <Field orientation="horizontal" key={value}>
                      <input
                        type="radio"
                        id={'sort-' + value}
                        name="operation-sort-direction"
                        checked={m.sort.direction === value}
                        onChange={() => m.updateSort({ ...m.sort, direction: value })}
                      />
                      <FieldLabel htmlFor={'sort-' + value}>{label}</FieldLabel>
                    </Field>
                  ))}
                </FieldGroup>
              </FieldSet>
            </div>
          </section>
          <div className="operation-filter-section-heading filter-main-heading filter-primary-band">
            <h3>Filters</h3>
            <Field orientation="horizontal">
              <FieldLabel htmlFor="keep-operation-filters">Keep on reload</FieldLabel>
              <Switch
                id="keep-operation-filters"
                aria-label="Keep filters on reload"
                checked={m.keepFilters}
                onCheckedChange={m.setKeepFilters}
              />
            </Field>
            <Reset label="all filters" onClick={() => m.updateFilters({})} />
          </div>
          <FilterSection title="Time" reset={() => reset(['timestampRange'])}>
            <Field>
              <FieldLabel htmlFor="operation-time-range">Quick time range</FieldLabel>
              <select
                id="operation-time-range"
                value={typeof f.timestampRange === 'string' ? f.timestampRange : ''}
                onChange={(event) => update('timestampRange', event.target.value)}
              >
                <option value="">Any</option>
                {timeRanges.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <FieldSet>
              <FieldLegend>Specific time range</FieldLegend>
              <div className="operation-filter-columns">
                {[
                  ['start', 'From'],
                  ['end', 'To']
                ].map(([key, label]) => (
                  <Field key={key}>
                    <FieldLabel htmlFor={'operation-date-' + key}>{label}</FieldLabel>
                    <Input
                      id={'operation-date-' + key}
                      type="datetime-local"
                      value={range?.[key] || ''}
                      onChange={(event) =>
                        update('timestampRange', { ...range, [key]: event.target.value })
                      }
                    />
                  </Field>
                ))}
              </div>
            </FieldSet>
          </FilterSection>
          <FilterSection title="HTTP" reset={() => reset(['status', 'method', 'path'])}>
            {multi('status', 'HTTP status')}
            {multi('method', 'HTTP method')}
            {text('path', 'Path', 'e.g. /api/users')}
          </FilterSection>
          <FilterSection title="Tags" reset={() => reset(['tags'])}>
            {multi('tags', 'Tags')}
          </FilterSection>
          {mcpFields.some(([key]) => m.filterOptions[key].length || f[key]?.length) && (
            <FilterSection title="MCP" reset={() => reset(mcpFields.map(([key]) => key))}>
              {mcpFields
                .filter(([key]) => m.filterOptions[key].length || f[key]?.length)
                .map(([key, label]) => multi(key, label))}
            </FilterSection>
          )}
          <FilterSection
            title="Timing & Host"
            reset={() => reset(['durationMin', 'durationMax', 'host'])}
          >
            <FieldSet>
              <FieldLegend>Duration (ms)</FieldLegend>
              <div className="operation-filter-columns">
                {[
                  ['durationMin', 'Minimum duration'],
                  ['durationMax', 'Maximum duration']
                ].map(([key, label]) => (
                  <Field key={key}>
                    <FieldLabel htmlFor={'operation-filter-' + key}>{label}</FieldLabel>
                    <Input
                      id={'operation-filter-' + key}
                      type="number"
                      min="0"
                      placeholder={key === 'durationMin' ? 'Min' : 'Max'}
                      value={f[key] ?? ''}
                      onChange={(event) => update(key, event.target.value)}
                    />
                  </Field>
                ))}
              </div>
            </FieldSet>
            {text('host', 'Host', 'e.g. localhost')}
          </FilterSection>
        </div>
        <footer className="operation-filter-footer" aria-live="polite">
          <strong>{m.filtered.length}</strong> matching operations
          <span>
            {m.activeFilters} active {m.activeFilters === 1 ? 'filter' : 'filters'}
          </span>
        </footer>
      </SheetContent>
    </Sheet>
  );
}
