import React, { useId } from 'react';
import { RiArrowDownSLine } from '@remixicon/react';
import { Badge } from '../../ui/badge';
import { formatTraceDuration } from '../traceFormatters.js';
import { cn } from '../../../lib/utils';
import TraceTimelineBar from './TraceTimelineBar.jsx';
import TraceOperationRow from './TraceOperationRow.jsx';

const toId = (value) => (value == null ? null : String(value));

export default function TraceGroupRow({
  group,
  isExpanded,
  onToggle,
  selectedOperationId,
  onOperationSelect,
  baseStart,
  baseDuration,
  selectedOperationRef
}) {
  const contentId = useId();
  const isGroupSelected = group.operations.some((op) => toId(op.id) === selectedOperationId);
  const { startMs, durationMs } = group;

  return (
    <div className={cn('trace-timeline-group', isGroupSelected && 'has-selection')}>
      <button
        type="button"
        onClick={() => onToggle(group.id)}
        className="trace-timeline-group-heading"
        aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${group.label}${group.subtitle ? ` ${group.subtitle}` : ''} ${formatTraceDuration(durationMs)} ${group.operations.length} group`}
        aria-expanded={isExpanded}
        aria-controls={contentId}
      >
        <RiArrowDownSLine aria-hidden="true" />
        <span className="trace-timeline-group-identity">
          <strong>{group.label}</strong>
          {' '}
          {group.subtitle && <span>{group.subtitle}</span>}
        </span>
        {' '}
        <div className="trace-timeline-row-timing">
          <strong>{formatTraceDuration(durationMs)}</strong>
          {' '}
          <TraceTimelineBar
            start={startMs ?? baseStart}
            duration={durationMs}
            total={baseDuration}
            baseStart={baseStart}
            baseDuration={baseDuration}
            variant="brand"
          />
          <Badge variant="secondary">{group.operations.length}</Badge>
        </div>
      </button>
      {isExpanded && (
        <div id={contentId} className="trace-timeline-group-content">
          {group.operations.map((operation, index) => (
            <TraceOperationRow
              key={operation.id}
              operation={operation}
              index={index}
              isSelected={selectedOperationId === toId(operation.id)}
              onSelect={() => onOperationSelect(operation.id)}
              baseStart={baseStart}
              baseDuration={baseDuration}
              selectedOperationRef={selectedOperationRef}
            />
          ))}
        </div>
      )}
    </div>
  );
}
