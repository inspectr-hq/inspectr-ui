import React from 'react';
import { formatCount } from './usageModel';

const shareFormat = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 });

export default function UsageSourceBar({ name, proxy, ingress }) {
  const complete = [proxy, ingress].every(
    (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0
  );
  const total = complete ? proxy + ingress : 0;
  const percent = total > 0 ? (proxy / total) * 100 : 0;
  const state = !complete ? 'unavailable' : total === 0 ? 'empty' : 'measured';
  const description = `${name} by source: Proxy ${formatCount(proxy)}, Ingress ${formatCount(ingress)}.${!complete ? ' Source proportions unavailable.' : total === 0 ? ' No operations recorded.' : ''}`;
  const sources = [
    { key: 'proxy', label: 'Proxy', value: proxy, percent },
    { key: 'ingress', label: 'Ingress', value: ingress, percent: total > 0 ? 100 - percent : 0 }
  ];

  return (
    <div className="usage-source-breakdown" role="img" aria-label={description} data-state={state}>
      {sources.map((source) => (
        <div className="usage-source-row" data-channel={source.key} key={source.key}>
          <div className="usage-source-label">
            <span>
              <i aria-hidden="true" />
              {source.label}
            </span>
            <span className="usage-source-value">
              {formatCount(source.value)}
              <span className="usage-source-percent">
                {complete ? shareFormat.format(source.percent / 100) : 'N/A'}
              </span>
            </span>
          </div>
          <div className="usage-source-track" aria-hidden="true">
            <span data-source={source.key} style={{ width: `${source.percent}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
