import { formatDuration } from '../../utils/formatters.js';

// A single UTC clock keeps overview, rows and properties directly comparable.
export function formatTraceTimestamp(value, { timeOnly = false } = {}) {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'N/A';
  const timestamp = date.toISOString();
  return timeOnly
    ? timestamp.slice(11, 23)
    : `${timestamp.slice(0, 10)} ${timestamp.slice(11, 23)} UTC`;
}

export function formatTraceDuration(value) {
  return formatDuration(value).replace(/(\d)(ms|s|m|h)$/, '$1 $2');
}
