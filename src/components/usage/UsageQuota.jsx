import React from 'react';
import { Progress } from '../ui/progress';
import { Badge } from '../ui/badge';
import { formatCount } from './usageModel';

export default function UsageQuota({ name, quota, noun, label }) {
  const hasFiniteUsage =
    !quota.disabled && !quota.unlimited && quota.limit !== null && quota.used !== null;
  const usedPercent =
    hasFiniteUsage && quota.limit > 0
      ? new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(
          (quota.used / quota.limit) * 100
        )
      : null;
  return (
    <section className="usage-quota" aria-label={`${name} usage`}>
      <div className="usage-quota-summary">
        <span>{label || (name === 'MCP' ? 'Request allowance' : 'Rule definitions')}</span>
        {quota.disabled ? (
          <Badge variant="secondary">Disabled</Badge>
        ) : quota.unlimited ? (
          <Badge variant="success">Unlimited</Badge>
        ) : (
          <strong>
            {quota.limit === null
              ? 'Limit unavailable'
              : `${formatCount(quota.used)} of ${formatCount(quota.limit)} ${noun}`}
          </strong>
        )}
      </div>
      {quota.percent !== null && (
        <Progress
          aria-label={`${name} allowance used`}
          value={quota.percent}
          tone={quota.percent >= 90 ? 'amber' : 'blue'}
        />
      )}
      {hasFiniteUsage && (
        <p className="usage-caption">
          {usedPercent !== null ? `${usedPercent}% used` : 'No allowance available'}
          {' · '}
          {formatCount(Math.max(0, quota.limit - quota.used))} remaining
        </p>
      )}
      {(quota.window || quota.start || quota.end) && (
        <p className="usage-caption">
          {quota.window
            ? `${quota.window.charAt(0).toUpperCase()}${quota.window.slice(1)} window`
            : 'Usage window'}
          {quota.start && ` since ${quota.start}`}
          {quota.end && `, resets ${quota.end}`}
        </p>
      )}
      {quota.percent >= 90 && quota.limit !== null && (
        <p className="usage-caption">
          {quota.used >= quota.limit ? 'Allowance reached.' : 'Approaching the allowance.'}{' '}
          <a href="https://inspectr.dev/pricing" target="_blank" rel="noreferrer noopener">
            Compare plans
          </a>
        </p>
      )}
    </section>
  );
}
