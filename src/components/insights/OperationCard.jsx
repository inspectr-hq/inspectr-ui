import React from 'react';
import MethodBadge from './MethodBadge.jsx';
import StatusBadge from './StatusBadge.jsx';
import TagPill from '../TagPill.jsx';
import { formatDuration, formatTimestamp } from '../../utils/formatters.js';
export default function OperationCard({ operation }) {
  return (
    <article className="insights-operation">
      <header>
        <MethodBadge method={operation.method} />
        <h2 title={operation.path}>{operation.path}</h2>
        <StatusBadge status={operation.status} />
      </header>
      <div className="insights-operation-meta">
        <span>{formatTimestamp(operation.timestamp)}</span>
        <span>{formatDuration(operation.duration)}</span>
      </div>
      {operation.host && <p className="insights-host">{operation.host}</p>}
      {operation.tags.length > 0 && (
        <div className="insights-operation-tags">
          {operation.tags.slice(0, 6).map((tag) => (
            <TagPill key={tag.token} tag={tag} compact />
          ))}
          {operation.tags.length > 6 && <span>+{operation.tags.length - 6} more</span>}
        </div>
      )}
    </article>
  );
}
