export const hasTraceFilterValue = (value) =>
  Array.isArray(value)
    ? value.length > 0
    : value !== '' && value !== null && value !== undefined && value !== false;
export const countTraceFilters = (filters = {}) =>
  Object.values(filters).filter(hasTraceFilterValue).length;
export function readTraceFilters(stored) {
  try {
    const value = JSON.parse(stored);
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}
