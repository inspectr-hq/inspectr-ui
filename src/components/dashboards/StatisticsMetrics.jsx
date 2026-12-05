import React from 'react';
import '../../styles/statistics.css';

export function formatMetric(value, options = {}) {
  if (value == null || value === '' || !Number.isFinite(Number(value))) return 'N/A';
  return new Intl.NumberFormat('en-US', options).format(Number(value));
}

export default function StatisticsMetrics({ label, items }) {
  return (
    <section className="statistics-metrics" aria-label={label}>
      <dl>
        {items.map(({ name, value, unit }) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>
              {value}
              {unit && value !== 'N/A' && <span>{unit}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
