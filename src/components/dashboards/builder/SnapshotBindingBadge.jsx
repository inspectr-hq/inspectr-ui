import React from 'react';
import { RiLockLine } from '@remixicon/react';
import { Badge } from '../../ui/badge.jsx';

const monthFormat = new Intl.DateTimeFormat('en', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC'
});
const dateFormat = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC'
});

function midnight(date) {
  return (
    date.getUTCHours() === 0 &&
    date.getUTCMinutes() === 0 &&
    date.getUTCSeconds() === 0 &&
    date.getUTCMilliseconds() === 0
  );
}

export function snapshotPeriod(window) {
  if (!window?.from || !window?.to) return '';
  const from = new Date(window.from);
  const to = new Date(window.to);
  if (!Number.isFinite(from.getTime()) || !Number.isFinite(to.getTime()) || to <= from) return '';
  const nextMonth = Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + 1, 1);
  if (from.getUTCDate() === 1 && midnight(from) && to.getTime() === nextMonth)
    return monthFormat.format(from);
  const last = midnight(to) ? new Date(to.getTime() - 1) : to;
  const start = dateFormat.format(from);
  const end = dateFormat.format(last);
  return start === end ? start : `${start} to ${end}`;
}

export default function SnapshotBindingBadge({ source, snapshots, explain = false }) {
  if (source?.type !== 'snapshot') return null;
  const snapshot = snapshots?.[source.parameters?.snapshot_id];
  const table = snapshot?.tables?.[source.parameters?.output];
  const period = snapshotPeriod(table?.window);
  const label = period || 'Snapshot';
  const explanation = 'Dashboard time filters do not change this snapshot.';
  return (
    <div className="dashboard-snapshot-binding">
      <Badge
        variant="outline"
        size="xs"
        className="dashboard-snapshot-badge"
        title={explanation}
        aria-label={`Snapshot locked: ${label}`}
      >
        <RiLockLine aria-hidden="true" />
        <span className="dashboard-snapshot-binding-label">
          {period && <span>Locked to snapshot: </span>}
          <span>{label}</span>
        </span>
      </Badge>
      {explain && (
        <small>
          {explanation}
          {period && ' Period shown in UTC.'}
        </small>
      )}
    </div>
  );
}
