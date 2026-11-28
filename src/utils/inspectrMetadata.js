// Captures can encode Inspectr fields as either maps or name/value rows.
export const metadataRows = (input) =>
  Array.isArray(input)
    ? input.filter((row) => row && row.name != null)
    : Object.entries(input || {}).map(([name, value]) => ({ name, value }));

export const inspectrMetadata = (operation) => {
  const data = operation?.meta?.inspectr || {};
  return { guard: metadataRows(data.guard), directives: metadataRows(data.directives) };
};

export const guardLabel = (name) =>
  ({ 'inspectr-auth-token': 'Guard Token', 'inspectr-auth-key': 'Guard Key' })[
    String(name).toLowerCase()
  ];

export const authenticationGuard = (operation) => {
  const { guard } = inspectrMetadata(operation);
  return ['inspectr-auth-token', 'inspectr-auth-key']
    .map((name) => guard.find((row) => String(row.name).toLowerCase() === name && row.value))
    .find(Boolean);
};
