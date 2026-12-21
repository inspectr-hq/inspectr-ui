import { useEffect, useMemo, useState } from 'react';

// Load metadata only for snapshots referenced by this dashboard.
export function useDashboardSnapshots(client, definition) {
  const idsKey = JSON.stringify(
    [
      ...new Set(
        Object.values(definition?.datasets || {})
          .map((dataset) => dataset.source)
          .filter((source) => source?.type === 'snapshot')
          .map((source) => source.parameters?.snapshot_id)
          .filter(Boolean)
      )
    ].sort()
  );
  const ids = useMemo(() => JSON.parse(idsKey), [idsKey]);
  const [snapshots, setSnapshots] = useState({});
  useEffect(() => {
    const controller = new AbortController();
    setSnapshots({});
    if (client?.analytics?.getSnapshot) {
      for (const id of ids) {
        client.analytics.getSnapshot(id, { signal: controller.signal }).then(
          (snapshot) => {
            if (!controller.signal.aborted)
              setSnapshots((current) => ({ ...current, [id]: snapshot }));
          },
          () => {
            // The generic lock indicator remains available if metadata cannot be loaded.
          }
        );
      }
    }
    return () => controller.abort();
  }, [client, ids]);
  return snapshots;
}
