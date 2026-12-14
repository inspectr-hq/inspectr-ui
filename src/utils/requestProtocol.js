const REST_API_PROTOCOLS = new Set(['api', 'rest', 'rest-api', 'rest_api']);

export const isRestApiOperation = (operation = {}) => {
  const protocols = [
    operation?.protocol,
    operation?.meta?.protocol,
    operation?.raw?.meta?.protocol
  ];

  return protocols.some((protocol) =>
    REST_API_PROTOCOLS.has(
      String(protocol || '')
        .trim()
        .toLowerCase()
    )
  );
};
