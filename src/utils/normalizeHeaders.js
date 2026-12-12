// Keep repeated headers and captured values intact, including zero and null.
export const normalizeHeaders = (input) => {
  if (!input || typeof input !== 'object') return [];
  const normalize = (row) => ({ name: row.name ?? row.key ?? '', value: row.value });
  if (Array.isArray(input)) {
    return input
      .filter((row) => row && typeof row === 'object' && !Array.isArray(row))
      .map(normalize);
  }
  if ('name' in input && 'value' in input) return [normalize(input)];
  return Object.entries(input).map(([name, value]) => ({ name, value }));
};
