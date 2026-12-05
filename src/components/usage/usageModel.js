export const count = (value) =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;
export const formatCount = (value) =>
  count(value) === null ? 'N/A' : new Intl.NumberFormat('en-US').format(value);
export const sumCounts = (...values) =>
  values.every((value) => count(value) !== null) ? values.reduce((a, b) => a + b, 0) : null;
export const dateText = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};
export function entitlement(feature, usage, used) {
  const unlimited = feature?.unlimited === true;
  const limit = unlimited
    ? null
    : (count(feature?.effective_limit) ?? count(feature?.default_limit));
  const measured = count(used);
  return {
    unlimited,
    limit,
    used: measured,
    percent:
      limit === null || measured === null
        ? null
        : limit === 0
          ? measured > 0
            ? 100
            : 0
          : Math.max(0, Math.min(100, (measured / limit) * 100)),
    window: usage?.window || feature?.window,
    start: dateText(usage?.period_start || feature?.period_start),
    end: dateText(usage?.period_end || feature?.period_end),
    disabled: feature?.effective_enabled === false
  };
}
