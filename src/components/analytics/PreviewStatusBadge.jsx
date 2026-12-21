import React from 'react';

export default function PreviewStatusBadge({
  status = 'idle',
  stale = false,
  staleLabel = 'Previous run'
}) {
  const label = stale
    ? staleLabel
    : {
        idle: 'Not run',
        running: 'Running',
        succeeded: 'Succeeded',
        failed: 'Failed',
        cancelled: 'Cancelled'
      }[status] || status;
  return (
    <span
      role="status"
      className={
        'rounded-full border px-3 py-1 text-xs font-medium ' +
        (status === 'failed' && !stale
          ? 'border-destructive/30 bg-destructive/10 text-destructive'
          : status === 'succeeded' && !stale
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
            : 'border-border bg-muted text-muted-foreground')
      }
    >
      {label}
    </span>
  );
}
