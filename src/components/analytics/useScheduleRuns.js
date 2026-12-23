import { useEffect, useState } from 'react';

export default function useScheduleRuns(analytics, schedules, refresh = 0) {
  const [runs, setRuns] = useState({});
  const ids = JSON.stringify(
    [...new Set((schedules || []).map((item) => item.last_run_id).filter(Boolean))].sort()
  );
  useEffect(() => {
    let live = true;
    let timer;
    const load = async () => {
      const runIds = JSON.parse(ids);
      const results = await Promise.allSettled(runIds.map((id) => analytics.getRun(id)));
      if (!live) return;
      const loaded = Object.fromEntries(
        results.flatMap((result, index) =>
          result.status === 'fulfilled' && result.value ? [[runIds[index], result.value]] : []
        )
      );
      setRuns(loaded);
      if (Object.values(loaded).some((run) => ['queued', 'running'].includes(run.status))) {
        timer = setTimeout(load, 2000);
      }
    };
    if (analytics?.getRun && ids !== '[]') load();
    else setRuns({});
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [analytics, ids, refresh]);
  return runs;
}
