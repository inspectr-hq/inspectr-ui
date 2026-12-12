import React from 'react';
import { Card } from '../ui/card.jsx';
import '../../styles/statistics.css';

export function formatMetric(value, options = {}) {
  if (value == null || value === '' || !Number.isFinite(Number(value))) return 'N/A';
  return new Intl.NumberFormat('en-US', options).format(Number(value));
}

export default function StatisticsMetrics({ label, items }) {
  // Cards remain definition groups with direct term/value children for accessible metric pairs.
  return (
    <section className="statistics-metrics" aria-label={label}>
      <dl>
        {items.map(({ name, value, unit }) => (
          <Card key={name} className="statistics-metric-card">
            <dt>{name}</dt>
            <dd>
              {value}
              {unit && value !== 'N/A' && <span>{unit}</span>}
            </dd>
          </Card>
        ))}
      </dl>
    </section>
  );
}
