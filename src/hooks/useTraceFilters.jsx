import { useEffect, useState } from 'react';
import useInspectrStorage from './useInspectrStorage.jsx';
import { countTraceFilters, readTraceFilters } from '../utils/traceFilters.js';

export default function useTraceFilters() {
  const [persistRaw, setPersistRaw] = useInspectrStorage('traceTimelinePersistFilters', 'false');
  const [storedFilters, setStoredFilters] = useInspectrStorage('traceTimelineFilters', '');
  const persistFilters = persistRaw === 'true';
  // Hydrate once. Restoring whenever filters become empty would undo Reset all.
  const [filters, setFilters] = useState(() =>
    persistFilters ? readTraceFilters(storedFilters) : {}
  );
  useEffect(() => {
    setStoredFilters(
      persistFilters && countTraceFilters(filters) > 0 ? JSON.stringify(filters) : null
    );
  }, [filters, persistFilters, setStoredFilters]);
  return {
    filters,
    setFilters,
    persistFilters,
    setPersistFilters: (value) => setPersistRaw(value ? 'true' : 'false')
  };
}
