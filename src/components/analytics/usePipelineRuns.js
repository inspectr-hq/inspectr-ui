import { useEffect, useState } from 'react';

export default function usePipelineRuns({
  client,
  selectedId,
  refresh,
  setError,
  activeRun,
  setActiveRun
}) {
  const [runs, setRuns] = useState([]);
  useEffect(() => {
    if (!selectedId) return undefined;
    let live = true;
    const load = () =>
      client.analytics
        .listRuns(100, 0, undefined, selectedId)
        .then((data) => {
          if (live) setRuns(data);
        })
        .catch((failure) => {
          if (live) setError(failure.message);
        });
    load();
    return () => {
      live = false;
    };
  }, [client, selectedId, refresh]);

  const pendingRunIds = JSON.stringify(
    [
      ...new Set(
        [...runs, ...(activeRun ? [activeRun] : [])]
          .filter((run) => ['queued', 'running'].includes(run.status))
          .map((run) => run.id)
      )
    ].sort()
  );
  useEffect(() => {
    const ids = JSON.parse(pendingRunIds);
    if (!ids.length) return undefined;
    let live = true;
    let timer;
    const poll = async () => {
      const results = await Promise.allSettled(ids.map((id) => client.analytics.getRun(id)));
      if (!live) return;
      for (const result of results) {
        if (result.status === 'rejected') {
          setError(result.reason.message);
          continue;
        }
        const run = result.value;
        setRuns((current) =>
          current.some((item) => item.id === run.id)
            ? current.map((item) => (item.id === run.id ? run : item))
            : [run, ...current]
        );
        setActiveRun((current) => (current?.id === run.id ? run : current));
      }
      timer = setTimeout(poll, 1000);
    };
    timer = setTimeout(poll, 1000);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [client, pendingRunIds]);

  return { runs, setRuns };
}
