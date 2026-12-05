import React from 'react';
import { getMcpMetadata } from '../../../utils/mcp.js';
import StatusBadge from '../../insights/StatusBadge.jsx';
import MethodBadge from '../../insights/MethodBadge.jsx';
import McpBadge from '../../mcp/McpBadge.jsx';
import { formatDuration, formatTimestamp } from '../../../utils/formatters.js';
import { getDotColorClass, getOperationTiming } from '../traceUtils.js';
import { cn } from '../../../lib/utils';
import TraceTimelineBar from './TraceTimelineBar.jsx';

export default function TraceOperationRow({
  operation,
  index,
  isSelected,
  onSelect,
  baseStart,
  baseDuration,
  selectedOperationRef
}) {
  const { start, duration } = getOperationTiming(operation, index);
  const mcpMeta = getMcpMetadata(operation);
  const mcpLabel = mcpMeta?.name || mcpMeta?.method || null;
  const timestampLabel = formatTimestamp(operation.timestamp, { includeMilliseconds: true });
  const timeLabel = timestampLabel.split(' at ').pop();

  return (
    <button
      ref={isSelected ? selectedOperationRef : null}
      type="button"
      onClick={onSelect}
      className={cn('trace-timeline-operation', isSelected && 'is-selected')}
      aria-pressed={isSelected}
      aria-label={`${operation.method} ${operation.path}${mcpLabel ? ` ${mcpLabel}` : ''} ${timestampLabel} ${formatDuration(operation.duration)} ${operation.status ?? 'Unavailable'}`}
      title={`${operation.method} ${operation.path} · ${timestampLabel}`}
    >
      <span
        className={cn('trace-timeline-status-dot', getDotColorClass(operation.status ?? null))}
        aria-hidden="true"
      />
      <span className="trace-timeline-row-identity">
        <span className="trace-timeline-row-path">
          <MethodBadge method={operation.method} />
          <span>{operation.path}</span>
        </span>
        <span className="trace-timeline-row-meta">
          <time dateTime={operation.timestamp || undefined} title={timestampLabel}>
            {timeLabel}
          </time>
          {mcpLabel && <McpBadge method={mcpMeta?.method || ''}>{mcpLabel}</McpBadge>}
        </span>
      </span>
      <div className="trace-timeline-row-timing">
        <strong>{formatDuration(operation.duration)}</strong>
        <TraceTimelineBar
          start={start}
          duration={duration}
          status={operation.status}
          total={baseDuration}
          baseStart={baseStart}
          baseDuration={baseDuration}
        />
        <StatusBadge status={operation.status} />
      </div>
    </button>
  );
}
