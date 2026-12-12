import { formatDuration } from '../../utils/formatters.js';

// A single UTC clock keeps overview, rows and properties directly comparable.
export function formatTraceTimestamp(value, { timeOnly = false, item = false } = {}) {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'N/A';
  const timestamp = date.toISOString();
  if (timeOnly) return timestamp.slice(11, 23);
  const dateAndTime = `${timestamp.slice(0, 10)} at ${timestamp.slice(11, 23)}`;
  return item ? dateAndTime : `${timestamp.slice(0, 10)} ${timestamp.slice(11, 23)} UTC`;
}

export function formatTraceDuration(value) {
  return formatDuration(value).replace(/(\d)(ms|s|m|h)$/, '$1 $2');
}
