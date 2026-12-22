import React, { useState } from 'react';
import {
  RiArrowLeftLine,
  RiArrowRightSLine,
  RiSearchLine,
  RiAddLine,
  RiDeleteBinLine
} from '@remixicon/react';
import { Button } from '../ui/button.jsx';
import { Input } from '../ui/input.jsx';
import JsonEditor, { JsonEditorDetails, isParameterDefinitions } from './JsonEditor.jsx';
import FieldTypeBadge from './FieldTypeBadge.jsx';

export const controlClass =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring';

export const analyticsWidthClass = 'mx-auto w-full max-w-[1600px]';
export const analyticsPageClass = `${analyticsWidthClass} space-y-6 p-4 text-foreground sm:p-6 lg:p-8`;

export function ResourceLibrary({
  title,
  description,
  createLabel,
  onCreate,
  items,
  renderIcon,
  getIcon,
  describe,
  onOpen,
  searchLabel,
  error
}) {
  const [search, setSearch] = useState('');
  const filtered = items.filter((item) =>
    item.name.toLowerCase().includes(search.trim().toLowerCase())
  );
  return (
    <main className={analyticsPageClass}>
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-gradient-to-br from-primary/10 via-card to-card p-5 sm:p-7">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Analytics</p>
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="text-sm leading-6 text-muted-foreground">{description}</p>
        </div>
        {onCreate && (
          <Button onClick={onCreate}>
            <RiAddLine aria-hidden="true" />
            {createLabel}
          </Button>
        )}
      </header>
      {error && (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      <section className="space-y-4" aria-label={title}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2">
            <h2 className="font-semibold">{`Saved ${title.toLowerCase()}`}</h2>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              {items.length}
            </span>
          </div>
          <label className="relative w-full sm:w-64">
            <RiSearchLine
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              className="pl-9"
              aria-label={searchLabel}
              placeholder={searchLabel}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>
        {filtered.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => {
              const Icon = getIcon ? getIcon(item) : renderIcon;
              const info = describe(item);
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={item.name}
                  onClick={() => onOpen(item)}
                  className="group flex min-h-40 flex-col rounded-lg border border-border bg-card p-5 text-left text-card-foreground transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="mb-4 flex w-full items-start justify-between gap-3">
                    <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <RiArrowRightSLine
                      className="size-5 text-muted-foreground group-hover:text-primary"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="text-base font-semibold leading-6">{item.name}</span>
                  <span className="mt-1 text-sm text-muted-foreground">{info.description}</span>
                  <span className="mt-auto flex flex-wrap gap-2 pt-4">
                    {info.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-border bg-muted/50 px-2 py-1 text-xs text-muted-foreground"
                      >
                        {tag}
                      </span>
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        ) : error ? null : (
          <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-muted/30 p-6 text-center">
            <h3 className="font-semibold">
              {search ? 'No matching results' : 'Nothing saved yet'}
            </h3>
            <p className="text-sm text-muted-foreground">
              {search
                ? 'Try another search.'
                : onCreate
                  ? 'Create your first resource to get started.'
                  : 'Save a snapshot from a dataset, pipeline or dashboard to see it here.'}
            </p>
            {!search && onCreate && (
              <Button variant="outline" onClick={onCreate}>
                <RiAddLine aria-hidden="true" />
                {title === 'Datasets' ? 'Create first dataset' : 'Create first pipeline'}
              </Button>
            )}
          </div>
        )}
      </section>
    </main>
  );
}

export function WorkspaceHeader({ backLabel, onBack, title, description, icon: Icon, children }) {
  return (
    <header className="space-y-4">
      <Button variant="ghost" size="sm" className="-ml-2" onClick={onBack}>
        <RiArrowLeftLine aria-hidden="true" />
        {backLabel}
      </Button>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-gradient-to-br from-primary/10 via-card to-card p-5 sm:p-6">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
            <Icon className="size-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="break-words text-3xl font-semibold tracking-tight">{title}</h1>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">{children}</div>
      </div>
    </header>
  );
}

export function SectionHeading({ title, description, children }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  );
}

export function ParameterValues({ definitions = {}, value, onChange, label = 'Parameters', mode }) {
  let values = {};
  try {
    values = JSON.parse(value || '{}') || {};
  } catch {
    /* Advanced JSON can be incomplete while editing. */
  }
  const update = (name, next) => {
    const updated = { ...values };
    if (next === '') delete updated[name];
    else updated[name] = next;
    onChange(JSON.stringify(updated, null, 2));
  };
  if (mode === 'json') {
    return <JsonEditor label={label + ' (JSON)'} value={value} onChange={onChange} requireObject />;
  }
  return (
    <div className="space-y-3">
      {Object.entries(definitions).length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {Object.entries(definitions).map(([name, definition]) => (
            <label key={name} className="grid gap-1.5 text-sm font-medium">
              <span>
                {name}
                {definition.required ? ' *' : ''}
              </span>
              {definition.type === 'boolean' ? (
                <select
                  className={controlClass}
                  value={values[name] === undefined ? '' : String(values[name])}
                  onChange={(event) =>
                    update(name, event.target.value === '' ? '' : event.target.value === 'true')
                  }
                >
                  <option value="">
                    {definition.required && definition.default == null ? 'Required' : 'Use default'}
                  </option>
                  <option value="true">True</option>
                  <option value="false">False</option>
                </select>
              ) : (
                <Input
                  type={
                    definition.type === 'month'
                      ? 'month'
                      : definition.type === 'number'
                        ? 'number'
                        : 'text'
                  }
                  value={values[name] ?? ''}
                  placeholder={
                    definition.default != null
                      ? String(definition.default)
                      : definition.required
                        ? 'Required'
                        : 'Optional'
                  }
                  onChange={(event) =>
                    update(
                      name,
                      definition.type === 'number' && event.target.value !== ''
                        ? Number(event.target.value)
                        : event.target.value
                    )
                  }
                />
              )}
              {definition.default != null && (
                <span className="text-xs font-normal text-muted-foreground">
                  Default: {String(definition.default)}
                </span>
              )}
            </label>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No parameters are defined.</p>
      )}
      {!mode && (
        <JsonEditorDetails
          summary={`Edit ${label.toLowerCase()} as JSON`}
          label={label + ' (JSON)'}
          value={value}
          onChange={onChange}
        />
      )}
    </div>
  );
}

export function ParameterDefinitions({ value, onChange, label = 'Parameter definitions', mode }) {
  let definitions = {};
  try {
    definitions = JSON.parse(value || '{}') || {};
  } catch {
    /* Keep incomplete JSON in the advanced editor. */
  }
  if (Array.isArray(definitions) || typeof definitions !== 'object') definitions = {};
  const commit = (next) => onChange(JSON.stringify(next, null, 2));
  const patch = (name, changes) =>
    commit({ ...definitions, [name]: { ...definitions[name], ...changes } });
  const add = () => {
    let index = 1;
    while (definitions['parameter_' + index]) index += 1;
    commit({ ...definitions, ['parameter_' + index]: { type: 'string', required: false } });
  };
  if (mode === 'json') {
    return (
      <JsonEditor
        label={label + ' (JSON)'}
        value={value}
        onChange={onChange}
        requireObject
        validate={isParameterDefinitions}
      />
    );
  }
  return (
    <div className="space-y-3">
      {Object.keys(definitions).length > 0 && (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead className="bg-muted/60 text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="w-[28%] px-3 py-2 font-medium">
                  Name
                </th>
                <th scope="col" className="w-[20%] px-3 py-2 font-medium">
                  Type
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Default
                </th>
                <th scope="col" className="px-3 py-2 text-center font-medium">
                  Required
                </th>
                <th scope="col" className="px-3 py-2">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(definitions).map(([name, definition]) => (
                <tr key={name} className="border-t border-border">
                  <td className="px-3 py-2">
                    <Input
                      aria-label="Parameter name"
                      defaultValue={name}
                      onBlur={(event) => {
                        const nextName = event.target.value.trim();
                        if (!nextName || nextName === name || definitions[nextName]) {
                          event.target.value = name;
                          return;
                        }
                        const next = Object.fromEntries(
                          Object.entries(definitions).map(([key, entry]) => [
                            key === name ? nextName : key,
                            entry
                          ])
                        );
                        commit(next);
                      }}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <select
                      aria-label="Type"
                      className={controlClass}
                      value={definition.type || 'string'}
                      onChange={(event) =>
                        patch(name, { type: event.target.value, default: undefined })
                      }
                    >
                      {['string', 'month', 'number', 'boolean'].map((type) => (
                        <option key={type}>{type}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    {definition.type === 'boolean' ? (
                      <select
                        aria-label="Default"
                        className={controlClass}
                        value={definition.default === undefined ? '' : String(definition.default)}
                        onChange={(event) =>
                          patch(name, {
                            default:
                              event.target.value === '' ? undefined : event.target.value === 'true'
                          })
                        }
                      >
                        <option value="">Optional</option>
                        <option value="true">True</option>
                        <option value="false">False</option>
                      </select>
                    ) : (
                      <Input
                        aria-label="Default"
                        type={definition.type === 'number' ? 'number' : 'text'}
                        value={definition.default ?? ''}
                        placeholder={
                          definition.type === 'month' ? 'last_calendar_month' : 'Optional'
                        }
                        onChange={(event) => {
                          const text = event.target.value;
                          const next =
                            text === ''
                              ? undefined
                              : definition.type === 'number'
                                ? Number(text)
                                : definition.type === 'boolean'
                                  ? text === 'true'
                                  : text;
                          patch(name, { default: next });
                        }}
                      />
                    )}
                  </td>
                  <td className="px-3 py-2 text-center">
                    <label className="inline-flex items-center">
                      <input
                        type="checkbox"
                        aria-label="Required"
                        checked={!!definition.required}
                        onChange={(event) => patch(name, { required: event.target.checked })}
                      />
                    </label>
                  </td>
                  <td className="px-3 py-2">
                    <Button
                      variant="destructiveOutline"
                      size="icon-sm"
                      aria-label={`Remove parameter ${name}`}
                      title={`Remove parameter ${name}`}
                      onClick={() => {
                        const next = { ...definitions };
                        delete next[name];
                        commit(next);
                      }}
                    >
                      <RiDeleteBinLine aria-hidden="true" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!Object.keys(definitions).length && (
        <p className="text-sm text-muted-foreground">
          Add parameters to make this reusable with different inputs.
        </p>
      )}
      <Button variant="outline" size="sm" onClick={add}>
        <RiAddLine aria-hidden="true" />
        Add parameter
      </Button>
      {!mode && (
        <JsonEditorDetails
          summary={label + ' as JSON'}
          label={label + ' (JSON)'}
          value={value}
          onChange={onChange}
        />
      )}
    </div>
  );
}

export function ResultTable({ result }) {
  if (!result) return null;
  return (
    <div className="overflow-auto rounded-md border border-border">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted/60">
          <tr>
            {result.fields?.map((field) => (
              <th key={field.name} className="whitespace-nowrap px-3 py-2 font-medium">
                {field.name}
                <span className="ml-2 inline-flex align-middle">
                  <FieldTypeBadge type={field.type} />
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {result.rows?.map((row, index) => (
            <tr key={index} className="border-t border-border">
              {row.map((value, i) => (
                <td key={i} className="whitespace-nowrap px-3 py-2 tabular-nums">
                  {String(value ?? 'null')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!result.rows?.length && (
        <p className="p-3 text-sm text-muted-foreground">The query returned no rows.</p>
      )}
    </div>
  );
}
