// Fixtures store calendar dates separately so day boundaries match displayed local capture times.
export function operationDay(operation) {
  const value = operation?.date;
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}
export function operationDateKey(operation) {
  return (operationDay(operation) || '') + 'T' + operation.time;
}
export function formatOperationDate(operation) {
  const day = operationDay(operation);
  if (!day) return 'Unknown date';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(new Date(day + 'T12:00:00'));
}
