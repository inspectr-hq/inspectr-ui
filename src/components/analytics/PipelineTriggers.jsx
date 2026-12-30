import React, { useEffect, useState } from 'react';
import {
  RiAddLine,
  RiCalendarScheduleLine,
  RiTimeLine,
  RiHistoryLine,
  RiDeleteBinLine,
  RiEditLine,
  RiPauseLine,
  RiPlayLine
} from '@remixicon/react';
import { Button } from '../ui/button.jsx';
import { Input } from '../ui/input.jsx';
import { Card } from '../ui/card.jsx';
import { Badge } from '../ui/badge.jsx';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '../ui/dialog.jsx';
import { ParameterValues } from './AnalyticsWorkspace.jsx';
import { JsonEditorDetails } from './JsonEditor.jsx';
import useScheduleRuns from './useScheduleRuns.js';

const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const timezones = ['UTC', ...(Intl.supportedValuesOf?.('timeZone') || [])];
const statusLabel = (value) => (value ? value[0].toUpperCase() + value.slice(1) : '');
const parameterLabel = (value) => (value === 'last_calendar_month' ? 'Last calendar month' : value);
const defaults = () => ({
  name: '',
  enabled: true,
  frequency: 'monthly',
  time: '06:00',
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  weekday: 1,
  day: 1,
  parameters: {},
  snapshot_name: '',
  keep_latest: 0
});

export function scheduleLabel(item) {
  const cadence =
    item.frequency === 'daily'
      ? 'Daily'
      : item.frequency === 'weekly'
        ? 'Weekly on ' + days[item.weekday]
        : 'Monthly on day ' + item.day;
  return cadence + ' at ' + item.time + ' · ' + item.timezone;
}

function dateLabel(value, timezone) {
  if (!value) return 'None';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date);
}

function requestOf(item) {
  const {
    name,
    enabled,
    frequency,
    time,
    timezone,
    weekday,
    day,
    parameters,
    snapshot_name,
    keep_latest
  } = item;
  return {
    name,
    enabled,
    frequency,
    time,
    timezone,
    weekday,
    day,
    parameters,
    snapshot_name,
    keep_latest
  };
}

function ScheduleCard({ item, run, busy, onEdit, onToggle, onDelete, onOpenRun }) {
  const outcome = run?.status || item.last_outcome;
  const failed = outcome === 'failed';
  const reason = run?.error || (failed && run?.steps?.find((step) => step.error)?.error);
  return (
    <Card className="overflow-hidden p-0">
      <div className="flex flex-wrap items-start justify-between gap-3 p-4">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            <RiCalendarScheduleLine className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 space-y-1">
            <h3 className="font-semibold">{item.name}</h3>
            <p className="text-sm text-muted-foreground">{scheduleLabel(item)}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={item.enabled && !item.paused_by_plan ? 'success' : 'secondary'}>
            {item.paused_by_plan ? 'Paused by plan' : item.enabled ? 'Enabled' : 'Paused'}
          </Badge>
          <Button variant="outline" size="sm" disabled={busy} onClick={onEdit}>
            <RiEditLine aria-hidden="true" /> Edit
          </Button>
          <Button variant="outline" size="sm" disabled={busy} onClick={onToggle}>
            {item.enabled ? <RiPauseLine aria-hidden="true" /> : <RiPlayLine aria-hidden="true" />}
            {item.enabled ? 'Pause' : 'Resume'}
          </Button>
          <Button
            variant="destructiveOutline"
            size="icon-sm"
            aria-label={'Delete schedule ' + item.name}
            disabled={busy}
            onClick={onDelete}
          >
            <RiDeleteBinLine aria-hidden="true" />
          </Button>
        </div>
      </div>
      <div className="grid gap-4 border-t border-border bg-muted/30 p-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-2">
          <p className="flex items-center gap-2 text-sm font-medium">
            <RiTimeLine className="size-4 text-muted-foreground" aria-hidden="true" /> Upcoming runs
          </p>
          {item.enabled && !item.paused_by_plan ? (
            <div className="grid gap-2 sm:grid-cols-3">
              {(item.upcoming?.length ? item.upcoming : item.next_at ? [item.next_at] : [])
                .slice(0, 3)
                .map((at, index) => (
                  <div
                    key={at}
                    className={
                      (index > 0 ? 'hidden sm:block ' : '') +
                      (index === 0
                        ? 'rounded-md border border-primary/25 bg-primary/5 px-3 py-2'
                        : 'rounded-md border border-border bg-card px-3 py-2')
                    }
                  >
                    <p
                      className={
                        index === 0
                          ? 'text-xs font-medium text-primary'
                          : 'text-xs text-muted-foreground'
                      }
                    >
                      {index === 0 ? 'Next run' : 'Following'}
                    </p>
                    <p className="text-sm font-medium tabular-nums">
                      {dateLabel(at, item.timezone)}
                    </p>
                  </div>
                ))}
              {!item.next_at && !item.upcoming?.length && (
                <span className="text-sm text-muted-foreground">No upcoming run</span>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {item.paused_by_plan
                ? 'Scheduling is paused by your plan. Upgrade to Pro to resume.'
                : 'Resume the schedule to run again.'}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <p className="flex items-center gap-2 text-sm font-medium">
            <RiHistoryLine className="size-4 text-muted-foreground" aria-hidden="true" /> Last run
          </p>
          {item.last_at ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm tabular-nums">{dateLabel(item.last_at, item.timezone)}</span>
              {outcome && (
                <Badge
                  variant={
                    failed ? 'destructive' : outcome === 'succeeded' ? 'success' : 'secondary'
                  }
                >
                  {statusLabel(outcome)}
                </Badge>
              )}
              {item.last_run_id && (
                <Button variant="outline" size="sm" onClick={onOpenRun}>
                  View run
                </Button>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No scheduled runs yet.</p>
          )}
        </div>
      </div>
      {(reason || item.validation_error || item.last_message) && (
        <div className="space-y-1 border-t border-border px-4 py-3 text-sm">
          {reason && (
            <p role="status" className="text-destructive">
              {reason}
            </p>
          )}
          {item.validation_error && (
            <p role="alert" className="text-destructive">
              This schedule needs attention after a pipeline change. {item.validation_error}
            </p>
          )}
          {item.last_message && <p className="text-muted-foreground">{item.last_message}</p>}
        </div>
      )}
    </Card>
  );
}

function ScheduleParameters({ definitions = {}, value, onChange }) {
  let values = {};
  try {
    values = JSON.parse(value || '{}') || {};
  } catch {
    /* Keep incomplete JSON editable. */
  }
  const months = Object.entries(definitions).filter(
    ([, definition]) => definition.type === 'month'
  );
  const other = Object.fromEntries(
    Object.entries(definitions).filter(([, definition]) => definition.type !== 'month')
  );
  const update = (name, next) => {
    const updated = { ...values };
    if (next === '') delete updated[name];
    else updated[name] = next;
    onChange(JSON.stringify(updated, null, 2));
  };
  return (
    <>
      {months.map(([name, definition]) => {
        const current = values[name];
        const mode =
          current == null ? 'default' : current === 'last_calendar_month' ? 'relative' : 'fixed';
        return (
          <div key={name} className="grid gap-2 sm:grid-cols-2">
            <label className="grid gap-1 text-sm">
              {name}
              {definition.required ? ' *' : ''}
              <select
                className="rounded-md border border-input bg-background p-2"
                value={mode}
                onChange={(event) =>
                  update(
                    name,
                    event.target.value === 'default'
                      ? ''
                      : event.target.value === 'relative'
                        ? 'last_calendar_month'
                        : new Date().toISOString().slice(0, 7)
                  )
                }
              >
                <option value="default">
                  Use default
                  {definition.default != null
                    ? ' (' + parameterLabel(definition.default) + ')'
                    : ''}
                </option>
                <option value="relative">Last calendar month</option>
                <option value="fixed">Fixed month</option>
              </select>
            </label>
            {mode === 'fixed' && (
              <label className="grid gap-1 text-sm">
                Fixed month
                <Input
                  type="month"
                  value={current}
                  onChange={(event) => update(name, event.target.value)}
                />
              </label>
            )}
          </div>
        );
      })}
      {Object.keys(other).length > 0 && (
        <ParameterValues definitions={other} value={value} onChange={onChange} mode="form" />
      )}
      {!Object.keys(definitions).length && (
        <p className="text-sm text-muted-foreground">No parameters are defined.</p>
      )}
      <JsonEditorDetails
        summary="Edit schedule parameters as JSON"
        label="Schedule parameters (JSON)"
        value={value}
        onChange={onChange}
      />
    </>
  );
}

export default function PipelineTriggers({
  analytics,
  pipelineId,
  definitions,
  items,
  onChange,
  onOpenRun,
  scheduleRuns
}) {
  const [editing, setEditing] = useState(null);
  const [parameterText, setParameterText] = useState('{}');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [upcoming, setUpcoming] = useState([]);
  const [previewError, setPreviewError] = useState('');
  const localRuns = useScheduleRuns(analytics, scheduleRuns ? [] : items);
  const runs = scheduleRuns || localRuns;
  const frequency = editing?.frequency;
  const time = editing?.time;
  const timezone = editing?.timezone;
  const weekday = editing?.weekday;
  const day = editing?.day;

  useEffect(() => {
    let active = true;
    setLoaded(false);
    if (!analytics?.listPipelineTriggers) {
      setError('Scheduled triggers are unavailable with this client.');
      return undefined;
    }
    analytics
      .listPipelineTriggers(pipelineId)
      .then((data) => {
        if (active) {
          onChange(data || []);
          setLoaded(true);
          setError('');
        }
      })
      .catch((failure) => {
        if (active) {
          setError(failure.message);
          setLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, [analytics, pipelineId, onChange]);

  useEffect(() => {
    setUpcoming([]);
    setPreviewError('');
    if (!frequency || !analytics?.previewPipelineTrigger) return undefined;
    let active = true;
    const timer = setTimeout(() => {
      analytics
        .previewPipelineTrigger(pipelineId, {
          name: 'Schedule preview',
          enabled: true,
          frequency,
          time,
          timezone,
          weekday,
          day,
          parameters: {}
        })
        .then((times) => {
          if (active) setUpcoming(times || []);
        })
        .catch((failure) => {
          if (active) setPreviewError(failure.message);
        });
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [analytics, pipelineId, frequency, time, timezone, weekday, day]);

  const open = (item) => {
    const next = item ? { ...item } : defaults();
    setEditing(next);
    setParameterText(JSON.stringify(next.parameters || {}, null, 2));
    setDialogError('');
  };
  const patch = (change) => setEditing((current) => ({ ...current, ...change }));
  const reload = async () => onChange((await analytics.listPipelineTriggers(pipelineId)) || []);
  const save = async () => {
    setBusy(true);
    setDialogError('');
    try {
      const parameters = JSON.parse(parameterText || '{}');
      if (!parameters || typeof parameters !== 'object' || Array.isArray(parameters)) {
        throw new Error('Parameters must be a JSON object.');
      }
      const request = { ...requestOf(editing), parameters };
      if (editing.id)
        await analytics.updatePipelineTrigger(pipelineId, editing.id, editing.revision, request);
      else await analytics.createPipelineTrigger(pipelineId, request);
      await reload();
      setEditing(null);
    } catch (failure) {
      setDialogError(failure.message);
    } finally {
      setBusy(false);
    }
  };
  const action = async (item, remove) => {
    if (remove && !window.confirm('Delete this schedule?')) return;
    setBusy(true);
    setError('');
    try {
      if (remove) await analytics.deletePipelineTrigger(pipelineId, item.id, item.revision);
      else
        await analytics.updatePipelineTrigger(pipelineId, item.id, item.revision, {
          ...requestOf(item),
          enabled: !item.enabled
        });
      await reload();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="space-y-4" aria-label="Scheduled triggers">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Schedules</h2>
          <p className="text-sm text-muted-foreground">
            Run the latest saved pipeline on a calendar schedule.
          </p>
        </div>
        <Button onClick={() => open(null)} disabled={!loaded || busy}>
          <RiAddLine aria-hidden="true" /> Add schedule
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {!loaded && !error && (
        <p role="status" className="text-sm text-muted-foreground">
          Loading schedules...
        </p>
      )}
      {loaded && !items.length && !error && (
        <Card className="flex flex-col items-center gap-3 px-6 py-10 text-center">
          <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <RiCalendarScheduleLine className="size-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h3 className="font-semibold">No schedules yet</h3>
            <p className="max-w-md text-sm text-muted-foreground">
              Run this pipeline automatically on a daily, weekly or monthly schedule. Manual and MCP
              runs remain available.
            </p>
          </div>
          <Button variant="outline" onClick={() => open(null)} disabled={busy}>
            <RiAddLine aria-hidden="true" /> Add your first schedule
          </Button>
        </Card>
      )}
      {items.map((item) => (
        <ScheduleCard
          key={item.id}
          item={item}
          run={runs[item.last_run_id]}
          busy={busy}
          onEdit={() => open(item)}
          onToggle={() => action(item, false)}
          onDelete={() => action(item, true)}
          onOpenRun={() => onOpenRun(item.last_run_id)}
        />
      ))}
      <Dialog
        open={!!editing}
        onOpenChange={(open) => {
          if (!open && !busy) setEditing(null);
        }}
      >
        <DialogContent data-size="medium">
          {editing && (
            <>
              <div className="configuration-dialog-header">
                <div className="min-w-0 pr-10">
                  <DialogTitle>{editing.id ? 'Edit schedule' : 'Add schedule'}</DialogTitle>
                  <DialogDescription>
                    Schedule the latest saved pipeline revision.
                  </DialogDescription>
                </div>
              </div>
              <div className="configuration-dialog-content space-y-4">
                <label className="grid gap-1 text-sm">
                  Schedule name
                  <Input
                    required
                    maxLength={160}
                    value={editing.name}
                    onChange={(e) => patch({ name: e.target.value })}
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1 text-sm">
                    Frequency
                    <select
                      className="rounded-md border border-input bg-background p-2"
                      value={editing.frequency}
                      onChange={(e) => patch({ frequency: e.target.value })}
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm">
                    Time
                    <Input
                      type="time"
                      value={editing.time}
                      onChange={(e) => patch({ time: e.target.value })}
                    />
                  </label>
                  {editing.frequency === 'weekly' && (
                    <label className="grid gap-1 text-sm">
                      Weekday
                      <select
                        className="rounded-md border border-input bg-background p-2"
                        value={editing.weekday}
                        onChange={(e) => patch({ weekday: Number(e.target.value) })}
                      >
                        {days.map((day, index) => (
                          <option key={day} value={index}>
                            {day}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {editing.frequency === 'monthly' && (
                    <label className="grid gap-1 text-sm">
                      Day of month
                      <Input
                        type="number"
                        min="1"
                        max="31"
                        value={editing.day}
                        onChange={(e) => patch({ day: Number(e.target.value) })}
                      />
                    </label>
                  )}
                  <label className="grid gap-1 text-sm">
                    Timezone
                    <select
                      className="rounded-md border border-input bg-background p-2"
                      value={editing.timezone}
                      onChange={(e) => patch({ timezone: e.target.value })}
                    >
                      {[...new Set([editing.timezone, ...timezones])]
                        .filter(Boolean)
                        .map((zone) => (
                          <option key={zone} value={zone}>
                            {zone.replaceAll('_', ' ')}
                          </option>
                        ))}
                    </select>
                  </label>
                </div>
                {editing.frequency === 'monthly' && editing.day > 28 && (
                  <p className="text-xs text-muted-foreground">
                    Months without this day are skipped.
                  </p>
                )}
                {!!upcoming.length && (
                  <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
                    <p className="font-medium">Next three runs</p>
                    <ol className="mt-1 list-inside list-decimal text-muted-foreground">
                      {upcoming.map((at) => (
                        <li key={at}>{dateLabel(at, timezone)}</li>
                      ))}
                    </ol>
                  </div>
                )}
                {previewError && (
                  <p role="status" className="text-sm text-destructive">
                    {previewError}
                  </p>
                )}
                <label className="grid gap-1 text-sm">
                  Number of recent snapshots to keep
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    value={editing.keep_latest ?? 0}
                    onChange={(e) =>
                      patch({ keep_latest: Math.max(0, Math.floor(Number(e.target.value) || 0)) })
                    }
                  />
                </label>
                <p className="text-xs text-muted-foreground">
                  Use 0 for manual retention. Pinned snapshots and dashboard references are
                  protected.
                </p>
                <label className="grid gap-1 text-sm">
                  Snapshot name template (optional)
                  <Input
                    value={editing.snapshot_name || ''}
                    placeholder="Monthly usage {month}"
                    onChange={(e) => patch({ snapshot_name: e.target.value })}
                  />
                </label>
                <p className="text-xs text-muted-foreground">
                  Use {'{month}'} for the reporting month, {'{date}'} for the local run date or{' '}
                  {'{datetime}'} for the local date and time with offset.
                </p>
                <div className="space-y-2 border-t border-border pt-3">
                  <h3 className="text-sm font-semibold">Parameters</h3>
                  <ScheduleParameters
                    definitions={definitions}
                    value={parameterText}
                    onChange={setParameterText}
                  />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={editing.enabled}
                    onChange={(e) => patch({ enabled: e.target.checked })}
                  />{' '}
                  Enabled
                </label>
                {dialogError && (
                  <p role="alert" className="text-sm text-destructive">
                    {dialogError}
                  </p>
                )}
              </div>
              <div className="configuration-dialog-footer">
                <Button variant="outline" disabled={busy} onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button disabled={busy || !editing.name.trim()} onClick={save}>
                  Save schedule
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
