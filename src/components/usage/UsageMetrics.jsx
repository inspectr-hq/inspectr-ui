import React from 'react';
import { ProtocolIcon } from '../ui/operation-labels';
import { formatCount } from './usageModel';

export default function UsageMetrics({ items, label }) {
  return (
    <dl className="usage-metrics" aria-label={label}>
      {items.map(({ name, value, tone }) => (
        <div key={name}>
          <dt>
            {tone && <ProtocolIcon kind={tone} className={`usage-icon-${tone}`} />}
            {name}
          </dt>
          <dd>{formatCount(value)}</dd>
        </div>
      ))}
    </dl>
  );
}
